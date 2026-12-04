#!/usr/bin/env node
// Builds the levels behind the WoW Forever World Map's levelling overlay:
// how high the mobs are in every subzone, how high the quests are in every
// zone (for each faction), how high the mobs are inside each dungeon, and
// where every quest is picked up: each quest giver's place, the level of
// its quests and the level each can be taken from.
//
//   * CMaNGOS classic-db (GPLv3) — the vanilla 1.12 world: every creature
//     spawn with its level, every quest with its level, its zone and the
//     races that can take it, and who hands each quest out and where they
//     stand
//   * wago.tools — the Forever client's own AreaTable (the level the game
//     gives each subzone, which is all there is for the zones Forever adds),
//     FactionTemplate (who a creature is friendly to), SpellEffect (which
//     of the auras a creature wears make it invisible), and Faction and
//     SkillLine (the names of the reputations and professions a quest asks
//     for)
//
// It reads the map's own world-map.json for the zones, their subzone shapes
// and the frame they are drawn in, so run it after `npm run data:wow-forever`
// (it takes the build number from there). Downloads share the map build's
// cache in .wow-forever-cache/. Output:
//
//   public/tools/wow-forever/data/world-map/levels.json
//   public/tools/wow-forever/data/world-map/quests.json
//
// Usage: node scripts/fetch-wow-forever-levels.mjs   (npm run data:wow-forever-levels)

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { Wago } from "./lib/wago.mjs";
import { readInsertRows, tableColumns } from "./lib/mysql-dump.mjs";

const CACHE = ".wow-forever-cache";
const OUT = "public/tools/wow-forever/data/world-map";
const CLASSICDB_URL = "https://raw.githubusercontent.com/cmangos/classic-db/master/Full_DB/ClassicDB_1_12_1_z2815.sql.gz";
const MIN_SPAWNS = 8;            // fewer mobs than this in a subzone and the client's own level for it is the better guide
const MIN_ZONE_SPAWNS = 40;      // and in a whole zone, its subzones' levels are
const log = (...a) => console.log(...a);

const D = JSON.parse(fs.readFileSync(path.join(OUT, "world-map.json"), "utf8"));
const BUILD = D.build;
const wago = new Wago(BUILD, CACHE);
log(`build ${BUILD} (from world-map.json)`);

// ---------------------------------------------------------------------------
// 1. Client tables
// ---------------------------------------------------------------------------
const areaTable = await wago.table("AreaTable");
const areaById = new Map(areaTable.map((a) => [Number(a.ID), a]));
const factionTemplates = new Map((await wago.table("FactionTemplate")).map((f) => [Number(f.ID), f]));
// spells whose aura is invisibility (aura 18): a creature that wears one is not there for a player to fight
const INVISIBILITY = 18;
const invisibility = new Set((await wago.table("SpellEffect")).filter((e) => Number(e.EffectAura) === INVISIBILITY).map((e) => Number(e.SpellID)));
log(`  AreaTable: ${areaTable.length} rows, FactionTemplate: ${factionTemplates.size} rows, ${invisibility.size} invisibility spells`);
// friendly to the Alliance (group 2) or the Horde (group 4): a town's people, not something to level on
function friendlyToAPlayer(templateId) {
  const f = factionTemplates.get(templateId);
  if (!f) return false;
  const friend = Number(f.FriendGroup) | Number(f.FactionGroup);
  return (friend & 6) !== 0;
}

// ---------------------------------------------------------------------------
// 2. The map's zones and subzones, and the frame
// ---------------------------------------------------------------------------
const zones = D.maps.filter((m) => m.kind === "zone" || m.kind === "city");
const cityAreas = new Set(D.maps.filter((m) => m.kind === "city").map((m) => m.area));
// a capital, or a zone the game marks for every level (Moonglade): nothing to level on there
const sanctuary = (m) => m.kind === "city" || (m.levels && m.levels[0] <= 1 && m.levels[1] >= 60);
function frameOf(mapId, x, y) {
  const c = D.continents[mapId];
  if (!c || c.inset) return null;
  return [c.ox + (c.maxY - y) * c.s, c.oy + (c.maxX - x) * c.s];
}
function pointInRing(ring, x, y) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function ringArea(ring) {
  let a = 0;
  for (let i = 0, n = ring.length; i < n; i++) { const [x1, y1] = ring[i], [x2, y2] = ring[(i + 1) % n]; a += x1 * y2 - x2 * y1; }
  return Math.abs(a / 2);
}
const inShape = (rings, x, y) => rings && rings.some((r) => pointInRing(r, x, y));
for (const m of zones) for (const s of m.subzones || []) s.size = s.poly ? s.poly.reduce((t, r) => t + ringArea(r), 0) : Infinity;
// Neighbouring zones' outlines overlap a little along their borders, so a
// spawn there can be inside two. It goes to the one whose level band it
// fits (a Duskwood wolf on the Elwynn border is Duskwood's), and inside a
// zone to the smallest subzone that holds it, the most particular one.
function placeOf(x, y, level) {
  const holders = zones.filter((m) => x >= m.rect[0] && x <= m.rect[2] && y >= m.rect[1] && y <= m.rect[3] && inShape(m.outline, x, y));
  if (!holders.length) return null;
  const fit = (m) => (!m.levels ? 99 : level < m.levels[0] ? m.levels[0] - level : level > m.levels[1] ? level - m.levels[1] : 0);
  const zone = holders.sort((a, b) => (a.kind === "city") - (b.kind === "city") || fit(a) - fit(b))[0];
  const subs = (zone.subzones || []).filter((s) => s.poly && inShape(s.poly, x, y)).sort((a, b) => a.size - b.size);
  return { zone, sub: subs[0] || null };
}

// ---------------------------------------------------------------------------
// 3. Mobs: every creature spawn a player could level on
//
// Left out: anything friendly to either faction (townsfolk and guards, a
// Horde guard is not levelling content for the Alliance), anything with a
// service to offer, critters, totems and pets, what cannot be targeted or
// is never seen (by flag, or wearing an invisibility aura: the "Unseen" of
// Raven Hill), guards by flag, what gives no experience, raid and world
// bosses, and spawns that only appear during a world event. A creature with
// a level range counts at the middle of it.
// ---------------------------------------------------------------------------
const gz = path.join(CACHE, "classicdb.sql.gz");
if (!fs.existsSync(gz)) { log("  downloading classic-db"); fs.writeFileSync(gz, await wago.fetchWithRetry(CLASSICDB_URL)); }
const sql = zlib.gunzipSync(fs.readFileSync(gz)).toString("latin1");
const col = (table) => { const c = tableColumns(sql, table); return (r, k) => r[c.indexOf(k)]; };

const EXTRA = { NO_AGGRO: 0x2, NO_XP: 0x40, INVISIBLE: 0x80, GUARD: 0x400 };
const UNIT = { NON_ATTACKABLE: 0x2, NOT_SELECTABLE: 0x2000000 };
const CRITTER = 8, TOTEM = 11, PET = 12, BOSS = 3;
const invisibleAuras = (auras) => String(auras || "").split(/\s+/).some((a) => invisibility.has(Number(a)));
const unseenEntries = new Set(), unseenSpawns = new Set();
for (const r of readInsertRows(sql, "creature_template_addon")) if (invisibleAuras(r[r.length - 1])) unseenEntries.add(r[0]);
for (const r of readInsertRows(sql, "creature_addon")) if (invisibleAuras(r[r.length - 1])) unseenSpawns.add(r[0]);
const mobLevel = new Map(); // creature entry -> level, for those that count
{
  const C = col("creature_template");
  const why = {};
  const skip = (k) => { why[k] = (why[k] || 0) + 1; };
  for (const r of readInsertRows(sql, "creature_template")) {
    const type = C(r, "CreatureType"), extra = C(r, "ExtraFlags"), unit = C(r, "UnitFlags");
    if (C(r, "NpcFlags")) { skip("offers a service"); continue; }
    if (friendlyToAPlayer(C(r, "Faction"))) { skip("friendly to a faction"); continue; }
    if (type === CRITTER || type === TOTEM || type === PET) { skip("critter, totem or pet"); continue; }
    if (unit & (UNIT.NON_ATTACKABLE | UNIT.NOT_SELECTABLE)) { skip("cannot be attacked"); continue; }
    if (extra & (EXTRA.NO_AGGRO | EXTRA.NO_XP | EXTRA.INVISIBLE | EXTRA.GUARD) || unseenEntries.has(C(r, "Entry"))) { skip("guard, unseen or no experience"); continue; }
    if (C(r, "Rank") === BOSS) { skip("boss"); continue; }
    if (/trigger|dummy|\(/i.test(C(r, "Name"))) { skip("trigger"); continue; }
    mobLevel.set(C(r, "Entry"), Math.round((C(r, "MinLevel") + C(r, "MaxLevel")) / 2));
  }
  log(`  creature templates: ${mobLevel.size} count as mobs; left out ${Object.entries(why).map(([k, n]) => `${n} ${k}`).join(", ")}`);
}
const eventOnly = new Set();
for (const r of readInsertRows(sql, "game_event_creature")) if (r[1] > 0) eventOnly.add(r[0]);
const spawnEntry = new Map(); // spawns that pick their creature from a list: the first stands for them
for (const r of readInsertRows(sql, "creature_spawn_entry")) if (!spawnEntry.has(r[0])) spawnEntry.set(r[0], r[1]);

const zoneMobs = new Map(), subMobs = new Map(), instMobs = new Map();
const add = (map, key, level) => { if (!map.has(key)) map.set(key, []); map.get(key).push(level); };
const instanceIds = new Set(D.instances.map((i) => i.id));
{
  const C = col("creature");
  let counted = 0, outside = 0, events = 0;
  for (const r of readInsertRows(sql, "creature")) {
    const guid = C(r, "guid");
    const level = mobLevel.get(C(r, "id") || spawnEntry.get(guid));
    if (level == null) continue;
    if (eventOnly.has(guid)) { events++; continue; }
    if (unseenSpawns.has(guid)) continue;
    const map = C(r, "map");
    if (instanceIds.has(map)) { add(instMobs, map, level); counted++; continue; }
    const at = frameOf(map, C(r, "position_x"), C(r, "position_y"));
    if (!at) continue;
    const place = placeOf(at[0], at[1], level);
    if (!place) { outside++; continue; }
    add(zoneMobs, place.zone.id, level);
    if (place.sub) add(subMobs, `${place.zone.id}:${place.sub.area}`, level);
    counted++;
  }
  log(`  creature spawns: ${counted} mobs counted, ${outside} outside every zone shape, ${events} only during world events`);
}

// ---------------------------------------------------------------------------
// 4. Quests: the level of every quest the game files under a zone
//
// A quest's zone is the header the quest log puts it under (a subzone's
// quests, Northshire's say, belong to its zone; a dungeon's to the dungeon).
// Left out: class, profession and holiday quests (filed under a sort, not a
// zone), raid and PvP quests, world-event quests, repeatable turn-ins,
// quests no one hands out, and the database's unused ones.
// ---------------------------------------------------------------------------
const ALLIANCE_RACES = 1 | 4 | 8 | 64, HORDE_RACES = 2 | 16 | 32 | 128;
const QTYPE = { RAID: 62, PVP: 41, EVENT: 82 };
const REPEATABLE = 1;
const zoneByArea = new Map(zones.map((m) => [m.area, m]));
const instByMap = new Map(D.instances.map((i) => [i.id, i]));
function questHome(areaId) {
  // walk up the area tree to a zone on the map, or a dungeon
  for (let a = areaById.get(areaId), guard = 0; a && guard < 6; a = areaById.get(Number(a.ParentAreaID)), guard++) {
    const id = Number(a.ID);
    if (zoneByArea.has(id)) return { zone: zoneByArea.get(id) };
    if (instByMap.has(Number(a.ContinentID))) return { inst: instByMap.get(Number(a.ContinentID)) };
    if (Number(a.ParentAreaID) === 0) break;
  }
  return null;
}
const BATTLEGROUND_AREAS = new Set([2597, 3277, 3358]); // Alterac Valley, Warsong Gulch, Arathi Basin: their quests are PvP
const questInfo = new Map(); // entry -> what the quest givers need to know of every quest that counts
const questChain = new Map(); // entry -> [PrevQuestId, NextQuestId, ExclusiveGroup], for every quest
const zoneQuests = new Map(), instQuests = new Map();
{
  const starters = new Set();
  for (const r of readInsertRows(sql, "creature_questrelation")) starters.add(r[1]);
  for (const r of readInsertRows(sql, "gameobject_questrelation")) starters.add(r[1]);
  const I = col("item_template");
  for (const r of readInsertRows(sql, "item_template")) if (I(r, "startquest")) starters.add(I(r, "startquest"));
  const Q = col("quest_template");
  let kept = 0, homeless = 0;
  for (const r of readInsertRows(sql, "quest_template")) {
    const zone = Q(r, "ZoneOrSort"), level = Q(r, "QuestLevel"), type = Q(r, "Type");
    questChain.set(Q(r, "entry"), { prev: Q(r, "PrevQuestId"), next: Q(r, "NextQuestId"), group: Q(r, "ExclusiveGroup"), title: Q(r, "Title").replace(/\s+/g, " ").trim() });
    if (zone <= 0 || level <= 0) continue;
    if (type === QTYPE.RAID || type === QTYPE.PVP || type === QTYPE.EVENT) continue;
    if (Q(r, "SpecialFlags") & REPEATABLE) continue;
    if (!starters.has(Q(r, "entry"))) continue;
    if (/<|\[|UNUSED|NYI|\bTEST\b|ZZOLD|DEPRECATED/i.test(Q(r, "Title") || "")) continue;
    const home = questHome(zone);
    const races = Q(r, "RequiredRaces");
    const forA = !races || (races & ALLIANCE_RACES) !== 0, forH = !races || (races & HORDE_RACES) !== 0;
    // every quest that counts is kept for the quest givers too, wherever it is filed (Blackrock Depths' are
    // filed under an area the map does not show, but are handed out at Thorium Point and Kargath)
    if (!BATTLEGROUND_AREAS.has(zone)) questInfo.set(Q(r, "entry"), {
      id: Q(r, "entry"), title: Q(r, "Title").replace(/\s+/g, " ").trim(), level, min: Math.max(1, Q(r, "MinLevel")), type, zone, home,
      side: forA && forH ? null : forA ? "A" : forH ? "H" : "none",
      classes: Q(r, "RequiredClasses"), skill: Q(r, "RequiredSkill"),
      rep: Q(r, "RequiredMinRepFaction") ? [Q(r, "RequiredMinRepFaction"), Q(r, "RequiredMinRepValue")] : null,
    });
    if (!home) { homeless++; continue; }
    const key = home.zone ? home.zone.id : home.inst.id, into = home.zone ? zoneQuests : instQuests;
    if (!into.has(key)) into.set(key, { A: [], H: [] });
    if (forA) into.get(key).A.push(level);
    if (forH) into.get(key).H.push(level);
    kept++;
  }
  log(`  quests: ${kept} filed under a zone or dungeon on the map (${homeless} under places the map does not show)`);
}

// ---------------------------------------------------------------------------
// 5. Summaries
// ---------------------------------------------------------------------------
const sorted = (a) => [...a].sort((x, y) => x - y);
const quantile = (s, p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
// a level histogram, compact: [first level, count, count, ...]
function histogram(levels) {
  if (!levels.length) return null;
  const s = sorted(levels), lo = s[0], hi = s[s.length - 1];
  const h = new Array(hi - lo + 1).fill(0);
  for (const l of s) h[l - lo]++;
  return [lo, ...h];
}
// the spread a player meets: the middle 80%, so a lone rare or a stray from next door does not stretch it
const spread = (levels) => { const s = sorted(levels); return { lv: [quantile(s, 0.1), quantile(s, 0.9)], med: quantile(s, 0.5), n: s.length }; };

const out = { build: BUILD, generated: new Date().toISOString().slice(0, 10), zones: {}, instances: {} };
let fromMobs = 0, fromClient = 0, fromNeighbour = 0, fromBand = 0;
for (const m of zones) {
  const z = { };
  if (sanctuary(m)) z.sanctuary = true;
  const mobs = zoneMobs.get(m.id) || [];
  // a zone's own spread from its mobs, where it has enough to go on (Forever's zones have a stray or none)
  if (mobs.length >= MIN_ZONE_SPAWNS && !z.sanctuary) { Object.assign(z, spread(mobs)); z.mobs = histogram(mobs); }
  const q = zoneQuests.get(m.id);
  if (q && !z.sanctuary) z.quests = { A: histogram(q.A), H: histogram(q.H) };
  if (!z.sanctuary) {
    z.subzones = {};
    const known = [];
    for (const s of m.subzones || []) {
      if (z.subzones[s.area]) continue; // one subzone can be drawn by several overlays
      if (cityAreas.has(s.area)) { z.subzones[s.area] = { sanctuary: true }; continue; }
      const l = subMobs.get(`${m.id}:${s.area}`) || [];
      const expl = Number(areaById.get(s.area)?.ExplorationLevel) || 0;
      let e;
      if (l.length >= MIN_SPAWNS || (l.length && !expl)) { e = { ...spread(l), src: "mobs" }; fromMobs++; }
      else if (expl > 0) { e = { lv: [expl, expl], med: expl, n: l.length, src: "client" }; fromClient++; }
      if (e) { known.push({ s, e }); z.subzones[s.area] = e; }
    }
    // a subzone with neither: the level of the nearest one that has one, else the zone's band
    for (const s of m.subzones || []) {
      if (z.subzones[s.area]) continue;
      let best = null, bd = Infinity;
      for (const k of known) { const d = Math.hypot(k.s.at[0] - s.at[0], k.s.at[1] - s.at[1]); if (d < bd) { bd = d; best = k; } }
      if (best) { z.subzones[s.area] = { lv: [...best.e.lv], med: best.e.med, n: 0, src: "near", near: best.s.name }; fromNeighbour++; }
      else if (m.levels) { z.subzones[s.area] = { lv: [...m.levels], med: Math.round((m.levels[0] + m.levels[1]) / 2), n: 0, src: "band" }; fromBand++; }
    }
    if (!z.lv && m.levels) {
      // no spawns at all (a zone Forever adds): the zone's own spread is its subzones'
      const meds = Object.values(z.subzones).filter((e) => e.med).map((e) => e.med);
      const s = meds.length ? sorted(meds) : [...m.levels];
      z.lv = [s[0], s[s.length - 1]]; z.med = quantile(s, 0.5); z.n = 0;
    }
  }
  out.zones[m.id] = z;
}
for (const d of D.instances) {
  const mobs = instMobs.get(d.id) || [];
  const q = instQuests.get(d.id);
  if (!mobs.length && !q) continue;
  const e = mobs.length ? spread(mobs) : {};
  if (q) e.quests = { A: histogram(q.A), H: histogram(q.H) };
  out.instances[d.id] = e;
}
log(`  subzone levels: ${fromMobs} from their mobs, ${fromClient} from the client's area table, ${fromNeighbour} from the nearest subzone, ${fromBand} from the zone's band`);
log(`  ${Object.keys(out.instances).length} dungeons and raids with levels`);

fs.writeFileSync(path.join(OUT, "levels.json"), JSON.stringify(out));
log(`wrote ${OUT}/levels.json (${Math.round(fs.statSync(path.join(OUT, "levels.json")).size / 1024)} KB)`);

// ---------------------------------------------------------------------------
// 6. Quest givers: where every quest above is picked up
//
// Each quest an NPC or an object hands out (a wanted poster, a book), at
// each of the giver's spawns: on a continent, placed like the mobs, and in a
// capital when it stands in one; inside a dungeon, at the dungeon's
// entrance. Spawns seen only during a world event are left out, and so are
// givers with more than a dozen spawns (the chickens of "CLUCK!"), and quests
// handed out only during a world event. Givers close together are gathered
// into a hub (Goldshire, the Crossroads), named after the place most of them
// stand in.
//
// For each quest: its level, the level it can be taken from, the side that
// can take it (by the races it allows, and by whether its giver is hostile
// to one faction), the quests it follows in a chain, and what else it asks:
// a class, a profession, a standing with a faction, a dungeon or a group.
// Quests an item starts (a drop) have no place to stand and are left out.
// ---------------------------------------------------------------------------
const MAX_GIVER_SPAWNS = 12, SAME_SPOT_YARDS = 25, HUB_YARDS = 75;
const QTYPE_GROUP = 1, QTYPE_DUNGEON = 81;
const r2 = (v) => Math.round(v * 100) / 100;
// [Alliance, Horde]: -1 hostile, 1 friendly, 0 neutral, as the map reads its service NPCs
function reactionOf(templateId) {
  const f = factionTemplates.get(templateId);
  if (!f) return [0, 0];
  const friend = Number(f.FriendGroup) | Number(f.FactionGroup), enemy = Number(f.EnemyGroup);
  const to = (mask) => (enemy & mask ? -1 : friend & mask ? 1 : 0);
  return [to(2), to(4)];
}
const factionName = new Map((await wago.table("Faction")).map((f) => [Number(f.ID), f.Name_lang]));
const skillName = new Map((await wago.table("SkillLine")).map((s) => [Number(s.ID), s.DisplayName_lang]));
const standing = (v) => (v >= 42000 ? "Exalted" : v >= 21000 ? "Revered" : v >= 9000 ? "Honored" : v >= 3000 ? "Friendly" : v >= 0 ? "Neutral" : "Unfriendly");
const cityByArea = new Map(D.maps.filter((m) => m.kind === "city").map((m) => [m.area, m]));
const subzonedCities = new Set(zones.flatMap((m) => (m.subzones || []).map((s) => s.area)).filter((a) => cityByArea.has(a)));
const inRect = (r, x, y) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
// where a giver stands: the dungeon it is inside, or the zone, capital and subzone
function giverPlace(map, x, y, z, level) {
  if (instByMap.has(map)) { const d = instByMap.get(map); return { at: d.at, inst: d, s: D.continents[0].s }; }
  const at = frameOf(map, x, y);
  if (!at) return null;
  let place = placeOf(at[0], at[1], level);
  if (!place) {
    // outside every zone's outline (Orgrimmar and Ironforge reach past theirs, and a ship lies off a coast):
    // the capital whose bounds hold it, else the smallest zone whose bounds do
    const size = (m) => (m.rect[2] - m.rect[0]) * (m.rect[3] - m.rect[1]);
    const holder = zones.filter((m) => inRect(m.rect, at[0], at[1])).sort((a, b) => (b.kind === "city") - (a.kind === "city") || size(a) - size(b))[0];
    if (!holder) return null;
    place = { zone: holder, sub: null };
  }
  // a capital is a subzone of the zone around it (Stormwind City in Elwynn); Undercity, which none
  // holds, lies under the Ruins of Lordaeron, so it is the givers below ground inside its bounds
  let city = place.sub ? cityByArea.get(place.sub.area) : null;
  if (!city) city = [...cityByArea.values()].find((c) => !subzonedCities.has(c.area) && inRect(c.rect, at[0], at[1]) && z < 0) || null;
  return { at, zone: city || place.zone, sub: city ? null : place.sub, s: D.continents[map].s };
}

const eventQuests = new Set();
for (const r of readInsertRows(sql, "game_event_quest")) eventQuests.add(r[0]);
const eventObjects = new Set();
for (const r of readInsertRows(sql, "game_event_gameobject")) if (r[1] > 0) eventObjects.add(r[0]);
const startsBy = { npc: new Map(), obj: new Map() };
const addStart = (m, giver, quest) => { if (!questInfo.has(quest) || eventQuests.has(quest)) return; if (!m.has(giver)) m.set(giver, []); m.get(giver).push(quest); };
for (const r of readInsertRows(sql, "creature_questrelation")) addStart(startsBy.npc, r[0], r[1]);
for (const r of readInsertRows(sql, "gameobject_questrelation")) addStart(startsBy.obj, r[0], r[1]);
const giverInfo = new Map(); // "npc:entry" / "obj:entry" -> name, reaction
{
  const C = col("creature_template");
  for (const r of readInsertRows(sql, "creature_template")) if (startsBy.npc.has(C(r, "Entry"))) giverInfo.set(`npc:${C(r, "Entry")}`, { name: C(r, "Name"), react: reactionOf(C(r, "Faction")) });
  const G = col("gameobject_template");
  for (const r of readInsertRows(sql, "gameobject_template")) if (startsBy.obj.has(G(r, "entry"))) giverInfo.set(`obj:${G(r, "entry")}`, { name: G(r, "name"), react: reactionOf(G(r, "faction")) });
}
const spawnsOf = new Map(); // "npc:entry" -> [[map, x, y, z], ...]
const addSpawn = (key, row) => { if (!spawnsOf.has(key)) spawnsOf.set(key, []); spawnsOf.get(key).push(row); };
{
  const C = col("creature");
  for (const r of readInsertRows(sql, "creature")) {
    const guid = C(r, "guid"), entry = C(r, "id") || spawnEntry.get(guid);
    if (!startsBy.npc.has(entry) || eventOnly.has(guid)) continue;
    addSpawn(`npc:${entry}`, [C(r, "map"), C(r, "position_x"), C(r, "position_y"), C(r, "position_z")]);
  }
  const G = col("gameobject");
  for (const r of readInsertRows(sql, "gameobject")) {
    if (!startsBy.obj.has(G(r, "id")) || eventObjects.has(G(r, "guid"))) continue;
    addSpawn(`obj:${G(r, "id")}`, [G(r, "map"), G(r, "position_x"), G(r, "position_y"), G(r, "position_z")]);
  }
}
const spots = []; // one per place a giver stands
{
  let crowds = 0, nowhere = 0, unplaced = 0;
  for (const [kind, starts] of Object.entries(startsBy)) for (const [entry, quests] of starts) {
    const key = `${kind}:${entry}`, info = giverInfo.get(key), spawns = spawnsOf.get(key) || [];
    if (!info) continue;
    if (!spawns.length) { nowhere++; continue; }
    if (spawns.length > MAX_GIVER_SPAWNS) { crowds++; continue; }
    const level = sorted(quests.map((q) => questInfo.get(q).level))[quests.length >> 1];
    const mine = [];
    for (const [map, x, y, z] of spawns) {
      const p = giverPlace(map, x, y, z, level);
      if (!p) { unplaced++; if (process.env.DEBUG) log(`    off the map: ${info.name} on map ${map} at ${Math.round(x)}, ${Math.round(y)}`); continue; }
      // a giver that wanders between a few spawn points stands in one place
      if (mine.some((o) => o.inst === p.inst && Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]) < SAME_SPOT_YARDS * p.s)) continue;
      mine.push(p);
    }
    const [a, h] = info.react;
    for (const p of mine) spots.push({ ...p, name: info.name, obj: kind === "obj", side: a === -1 && h !== -1 ? "H" : h === -1 && a !== -1 ? "A" : null, quests });
  }
  log(`  quest givers: ${spots.length} places to pick quests up; left out ${nowhere} givers with no spawn, ${crowds} with crowds of spawns, ${unplaced} spawns off the map`);
}
// hubs: givers in the same zone (or dungeon) within HUB_YARDS of one another, chained
const hubs = [];
{
  const groups = new Map();
  for (const p of spots) { const k = p.inst ? `i${p.inst.id}` : `z${p.zone.id}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
  for (const list of groups.values()) {
    const parent = list.map((_, i) => i);
    const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      if (Math.hypot(list[i].at[0] - list[j].at[0], list[i].at[1] - list[j].at[1]) <= HUB_YARDS * list[i].s) parent[find(i)] = find(j);
    }
    const members = new Map();
    list.forEach((p, i) => { const k = find(i); if (!members.has(k)) members.set(k, []); members.get(k).push(p); });
    for (const ps of members.values()) {
      const at = [ps.reduce((t, p) => t + p.at[0], 0) / ps.length, ps.reduce((t, p) => t + p.at[1], 0) / ps.length];
      const votes = new Map();
      for (const p of ps) if (p.sub) votes.set(p.sub.name, (votes.get(p.sub.name) || 0) + 1);
      const top = [...votes].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
      const p0 = ps[0];
      const name = p0.inst ? p0.inst.name : top ? top[0] : p0.zone.name;
      hubs.push({ name, zone: p0.zone || null, inst: p0.inst || null, at, spots: ps });
    }
  }
  hubs.sort((a, b) => (a.zone ? a.zone.id : 1e9 + a.inst.id) - (b.zone ? b.zone.id : 1e9 + b.inst.id) || a.at[0] - b.at[0] || a.at[1] - b.at[1]);
  log(`  ${hubs.length} quest hubs (${hubs.filter((h) => h.spots.length >= 5).length} with five givers or more)`);
}
// the quests: every one a placed giver hands out, with what it asks besides a level
const prereqs = new Map(); // quest -> { ids, any }: the quests it follows
{
  const add = (q, p, any) => { if (p === q || !questChain.has(p)) return; if (!prereqs.has(q)) prereqs.set(q, { ids: [], any: false }); const e = prereqs.get(q); if (!e.ids.includes(p)) e.ids.push(p); if (any) e.any = true; };
  for (const [id, c] of questChain) {
    if (c.prev) add(id, Math.abs(c.prev), false);
    // a quest whose NextQuestId names another opens it; several in one positive exclusive group open it with any one of them
    if (c.next > 0) add(c.next, id, c.group > 0);
  }
}
const qout = {}, extra = {};
{
  const used = new Set(spots.flatMap((p) => p.quests));
  for (const id of [...used].sort((a, b) => a - b)) {
    const q = questInfo.get(id);
    const e = { t: q.title, l: q.level, m: q.min };
    if (q.side === "A" || q.side === "H") e.s = q.side;
    if (q.classes) e.c = q.classes;
    if (q.skill) e.p = skillName.get(q.skill) || `skill ${q.skill}`;
    if (q.rep) e.r = [factionName.get(q.rep[0]) || `faction ${q.rep[0]}`, standing(q.rep[1])];
    if (q.type === QTYPE_DUNGEON) e.d = q.home && q.home.inst ? q.home.inst.name : areaById.get(q.zone)?.AreaName_lang || "a dungeon";
    else if (q.type === QTYPE_GROUP) e.g = 1;
    const pre = prereqs.get(id);
    if (pre) {
      e.pre = pre.ids;
      if (pre.any && pre.ids.length > 1) e.any = 1;
      for (const p of pre.ids) if (!used.has(p)) extra[p] = questChain.get(p).title;
    }
    qout[id] = e;
  }
}
const qfile = {
  build: BUILD, generated: out.generated,
  hubs: hubs.map((h) => ({ n: h.name, ...(h.zone ? { z: h.zone.id } : {}), ...(h.inst ? { i: h.inst.id } : {}), at: h.at.map(r2) })),
  givers: hubs.flatMap((h, hi) => h.spots
    .sort((a, b) => a.name.localeCompare(b.name) || a.at[0] - b.at[0])
    .map((p) => ({ n: p.name, ...(p.obj ? { o: 1 } : {}), ...(p.side ? { f: p.side } : {}), at: p.at.map(r2), h: hi, q: [...p.quests].sort((a, b) => qout[a].l - qout[b].l || a - b) }))),
  quests: qout,
  extra,
};
log(`  ${Object.keys(qout).length} quests at ${qfile.givers.length} givers; ${Object.values(qout).filter((q) => q.pre).length} follow on from another`);
fs.writeFileSync(path.join(OUT, "quests.json"), JSON.stringify(qfile));
log(`wrote ${OUT}/quests.json (${Math.round(fs.statSync(path.join(OUT, "quests.json")).size / 1024)} KB)`);
