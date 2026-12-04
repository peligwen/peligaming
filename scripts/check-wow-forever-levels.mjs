#!/usr/bin/env node
// Checks the World Map's levelling overlay: the colour rule in the page's
// <script id="levelling-model"> block, and the levels.json it reads.
//
// The rule is checked against the game's own: the grey level by bracket at
// the levels where it steps, the colours at their edges, every colour's band
// agreeing with the colour of every level in it, and a level histogram
// split by colour adding up. The data is checked for shape (every zone and
// subzone on the map has a level or is a sanctuary, spreads in order, a
// known source for each, histograms well formed) and against places whose
// levels anyone who played knows: Northshire and the Valley of Trials are
// the first levels, the Crossroads are the low teens, Camp Taurajo twenty,
// Duskwood's Raven Hill is not level 50 (its "Unseen" are invisible and left
// out), the capitals and Moonglade are sanctuaries, Elwynn's quests are the
// Alliance's and Durotar's the Horde's, and Forever's Riverglades carries
// its own levels from the client.
//
// The quest givers in quests.json are checked the same way: the rule for
// when a quest can be taken and which colour its "!" takes, the shape of the
// data (every giver in a hub, every hub in a zone or dungeon on the map,
// every quest handed out by someone, every quest a chain names known), and
// the places everyone starts: Deputy Willem's "A Threat Within" in
// Northshire, Kaltunk in the Valley of Trials, the Hogger poster at
// Westbrook Garrison, the Crossroads as a Horde hub, Gryan Stoutmantle's
// chain ending in the Deadmines, Thrall in Orgrimmar, the Undercity's
// givers under the Ruins of Lordaeron, Blackrock Depths' quests at
// Kargath and Morgan's Vigil, and no world-event quests.
//
//   node scripts/check-wow-forever-levels.mjs      (npm run check:levels)

import { readFileSync } from "node:fs";

const PAGE = "public/tools/wow-forever/world-map.html";
const MAP = "public/tools/wow-forever/data/world-map/world-map.json";
const LEVELS = "public/tools/wow-forever/data/world-map/levels.json";
const QUESTS = "public/tools/wow-forever/data/world-map/quests.json";

const html = readFileSync(PAGE, "utf8");
const block = html.match(/<script id="levelling-model">([\s\S]*?)<\/script>/);
if (!block) throw new Error(`${PAGE} has no <script id="levelling-model"> block`);
const M = new Function(`${block[1]}\nreturn LEVELLING;`)();
const D = JSON.parse(readFileSync(MAP, "utf8"));
const L = JSON.parse(readFileSync(LEVELS, "utf8"));
const Q = JSON.parse(readFileSync(QUESTS, "utf8"));

let failures = 0, checks = 0;
function check(name, ok, detail = "") {
  checks++;
  if (!ok) failures++;
  console.log(`${ok ? "  ✓" : "  ✗"} ${name}${detail ? ": " + detail : ""}`);
}

// ------------------------------------------------------------------ the rule
console.log("the colour rule");
{
  const grey = [[1, 0], [5, 0], [6, 1], [9, 4], [10, 4], [20, 13], [30, 22], [39, 31], [40, 31], [45, 35], [50, 39], [59, 47], [60, 51]];
  const wrong = grey.filter(([lvl, g]) => M.greyLevel(lvl) !== g);
  check("grey level by bracket", !wrong.length, wrong.map(([lvl, g]) => `${lvl}: ${M.greyLevel(lvl)} not ${g}`).join(", "));
  const at20 = [[30, "red"], [25, "red"], [24, "orange"], [23, "orange"], [22, "yellow"], [20, "yellow"], [18, "yellow"], [17, "green"], [14, "green"], [13, "grey"], [1, "grey"]];
  const off = at20.filter(([lvl, c]) => M.colour(lvl, 20) !== c);
  check("colours at their edges for a level 20", !off.length, off.map(([lvl, c]) => `${lvl} is ${M.colour(lvl, 20)} not ${c}`).join(", "));
  check("nothing is grey to a level 5, and a level 60's grey starts at 51", M.colour(1, 5) === "green" && M.colour(51, 60) === "grey" && M.colour(52, 60) === "green");
  check("a level 1 has no green", M.bands(1).green === null && M.bands(1).grey === null && M.colour(1, 1) === "yellow");
  let mismatch = null;
  for (let pl = 1; pl <= M.MAX && !mismatch; pl++) {
    const b = M.bands(pl);
    for (let lvl = 1; lvl <= 70; lvl++) {
      const c = M.colour(lvl, pl);
      const band = b[c];
      if (!band || lvl < band[0] || (band[1] != null && lvl > band[1])) { mismatch = `level ${lvl} at ${pl} is ${c} but outside that band`; break; }
      const inOthers = M.COLOURS.filter((k) => k !== c && b[k] && lvl >= b[k][0] && (b[k][1] == null || lvl <= b[k][1]));
      if (inOthers.length) { mismatch = `level ${lvl} at ${pl} is in ${c} and ${inOthers.join(", ")}`; break; }
    }
  }
  check("the bands are the colours, one each, at every player level", !mismatch, mismatch || "");
  const s = M.split([18, 1, 2, 0, 4, 5, 1, 1, 3], 20);
  check("a histogram splits by colour and adds up", s.total === 17 && s.green === 0 && s.yellow === 12 && s.orange === 2 && s.red === 3 && M.split(null, 20).total === 0, JSON.stringify(s));
  check("yellow quests count for more than green or orange", M.worth({ yellow: 1, green: 0, orange: 0 }) > M.worth({ yellow: 0, green: 3, orange: 0 }) && M.worth({ yellow: 0, green: 0, orange: 1 }) > M.worth({ yellow: 0, green: 1, orange: 0 }));
  check("a quest can be taken from its minimum level, not before", M.canTake(1, 1) && M.canTake(0, 1) && M.canTake(10, 10) && !M.canTake(10, 9));
  check("a quest is later, then its own colour", M.questState(12, 10, 9) === "later" && M.questState(11, 5, 6) === "red" && M.questState(5, 1, 12) === "grey" && M.questState(12, 8, 12) === "yellow",
    [M.questState(12, 10, 9), M.questState(11, 5, 6), M.questState(5, 1, 12), M.questState(12, 8, 12)].join(", "));
  check("a giver's ! is its best quest: yellow, orange, green, red, then grey", M.best(["green", "yellow", "red"]) === "yellow" && M.best(["red", "green"]) === "green" && M.best(["red", "orange"]) === "orange" && M.best(["grey"]) === "grey" && M.best([]) === null);
  const bits = M.CLASSES.map((c) => c[1]);
  check("nine classes, a bit each", M.CLASSES.length === 9 && new Set(bits).size === 9 && bits.every((b) => b && (b & (b - 1)) === 0));
}

// ------------------------------------------------------------------ the data
console.log("levels.json");
const zones = D.maps.filter((m) => m.kind === "zone" || m.kind === "city");
const byName = (n) => zones.find((m) => m.name === n);
const sub = (zoneName, subName) => { const m = byName(zoneName); const s = m.subzones.find((s) => s.name === subName); return L.zones[m.id].subzones[s.area]; };
const histOk = (h) => h == null || (Array.isArray(h) && h.length >= 2 && Number.isInteger(h[0]) && h[0] >= 1 && h.slice(1).every((n) => Number.isInteger(n) && n >= 0) && h[1] > 0 && h[h.length - 1] > 0);
{
  check("the build matches the map's", L.build === D.build, `${L.build} / ${D.build}`);
  const missing = zones.filter((m) => !L.zones[m.id]).map((m) => m.name);
  check("every zone and capital has an entry", !missing.length, missing.join(", "));
  const bad = [], unlevelled = [], badHist = [];
  const SOURCES = new Set(["mobs", "client", "near", "band"]);
  const ordered = (e) => e.lv && e.lv[0] <= e.med && e.med <= e.lv[1] && e.lv[0] >= 1 && e.lv[1] <= 63;
  for (const m of zones) {
    const z = L.zones[m.id];
    if (!z || z.sanctuary) continue;
    if (!ordered(z)) bad.push(`${m.name} ${JSON.stringify([z.lv, z.med])}`);
    if (!histOk(z.mobs) || (z.quests && (!histOk(z.quests.A) || !histOk(z.quests.H)))) badHist.push(m.name);
    for (const s of m.subzones || []) {
      const e = z.subzones[s.area];
      if (!e) { unlevelled.push(`${m.name}: ${s.name}`); continue; }
      if (e.sanctuary) continue;
      if (!ordered(e) || !SOURCES.has(e.src)) bad.push(`${m.name}: ${s.name} ${JSON.stringify(e)}`);
    }
  }
  check("every subzone of a zone has a level or is a capital", !unlevelled.length, unlevelled.slice(0, 6).join(", "));
  check("spreads in order, the typical level inside, a known source", !bad.length, bad.slice(0, 6).join("; "));
  check("histograms well formed", !badHist.length, badHist.join(", "));
  const ids = new Set(D.instances.map((i) => i.id));
  const strays = Object.keys(L.instances).filter((k) => !ids.has(Number(k)));
  check("every dungeon entry is a dungeon on the map", !strays.length && Object.keys(L.instances).length >= 20, strays.join(", "));
}
console.log("places everyone knows");
{
  const e = (z, s) => sub(z, s);
  check("Northshire Valley is the first levels", e("Elwynn Forest", "Northshire Valley").med <= 5, JSON.stringify(e("Elwynn Forest", "Northshire Valley")));
  check("the Valley of Trials is the first levels", e("Durotar", "Valley of Trials").med <= 5);
  const xr = e("The Barrens", "The Crossroads");
  check("the Crossroads are the low teens", xr.med >= 11 && xr.med <= 16, JSON.stringify(xr));
  const ct = e("The Barrens", "Camp Taurajo");
  check("Camp Taurajo is around twenty", ct.med >= 18 && ct.med <= 23, JSON.stringify(ct));
  const rh = e("Duskwood", "Raven Hill");
  check("Raven Hill's invisible level-50s are left out", rh.med < 35, JSON.stringify(rh));
  check("Stormwind inside Elwynn is a capital", e("Elwynn Forest", "Stormwind City").sanctuary === true);
  check("the capitals and Moonglade are sanctuaries", D.maps.filter((m) => m.kind === "city").every((m) => L.zones[m.id].sanctuary) && L.zones[byName("Moonglade").id].sanctuary === true);
  const elwynn = L.zones[byName("Elwynn Forest").id].quests, durotar = L.zones[byName("Durotar").id].quests;
  check("Elwynn's quests are the Alliance's, Durotar's the Horde's", elwynn.A && !elwynn.H && durotar.H && !durotar.A);
  const rg = e("Riverglades", "Twilight's Shroud");
  check("Forever's Riverglades has its own levels from the client", rg.src === "client" && rg.med === 44, JSON.stringify(rg));
  const sc = L.zones[byName("Silithus").id];
  check("Silithus is endgame", sc.med >= 55, JSON.stringify([sc.lv, sc.med]));
  const dm = L.instances[D.instances.find((i) => i.name === "Deadmines").id];
  check("the Deadmines are high teens inside", dm.med >= 16 && dm.med <= 22, JSON.stringify(dm.lv));
  check("at 23, Redridge's quests are mostly yellow or better", (() => { const s = M.split(L.zones[byName("Redridge Mountains").id].quests.A, 23); return s.yellow >= s.red; })());
}

console.log("quests.json");
const hubZone = (h) => (h.z != null ? D.maps.find((m) => m.id === h.z) : null);
const giversOf = (name) => Q.givers.filter((g) => g.n === name);
const questsAt = (g) => g.q.map((id) => Q.quests[id]);
{
  check("the build matches the map's", Q.build === D.build, `${Q.build} / ${D.build}`);
  const zoneIds = new Set(zones.map((m) => m.id)), instIds = new Set(D.instances.map((i) => i.id));
  const badHubs = Q.hubs.filter((h) => !(zoneIds.has(h.z) || instIds.has(h.i)) || !h.n);
  check("every hub is in a zone, capital or dungeon on the map", !badHubs.length && Q.hubs.length > 300, `${badHubs.length} of ${Q.hubs.length}`);
  const used = new Set(Q.givers.map((g) => g.h));
  check("every hub has givers, every giver a hub", Q.givers.every((g) => Q.hubs[g.h]) && Q.hubs.every((_, i) => used.has(i)));
  const far = Q.givers.filter((g) => Math.hypot(g.at[0] - Q.hubs[g.h].at[0], g.at[1] - Q.hubs[g.h].at[1]) > 12);
  check("a hub's givers stand near it", !far.length, far.slice(0, 4).map((g) => `${g.n} (${Q.hubs[g.h].n})`).join(", "));
  const offFrame = Q.givers.filter((g) => !(g.at[0] >= 0 && g.at[0] <= D.frame.width && g.at[1] >= 0 && g.at[1] <= D.frame.height));
  check("every giver stands on the map", !offFrame.length, offFrame.slice(0, 4).map((g) => g.n).join(", "));
  const handed = new Set(Q.givers.flatMap((g) => g.q));
  const missing = Q.givers.flatMap((g) => g.q).filter((id) => !Q.quests[id]);
  const orphans = Object.keys(Q.quests).filter((id) => !handed.has(Number(id)));
  check("every giver's quests are known, every quest has a giver", !missing.length && !orphans.length && handed.size > 2000, `${missing.length} unknown, ${orphans.length} without a giver, ${handed.size} quests`);
  const badQ = Object.entries(Q.quests).filter(([, q]) => !q.t || !(q.l >= 1 && q.l <= 63) || !(q.m >= 1 && q.m <= 60) || (q.s && q.s !== "A" && q.s !== "H"));
  check("every quest has a title, a level, a level to take it from and a side", !badQ.length, badQ.slice(0, 4).map(([id, q]) => `${id} ${JSON.stringify(q)}`).join("; "));
  const unknownPre = Object.values(Q.quests).flatMap((q) => q.pre || []).filter((id) => !Q.quests[id] && !Q.extra[id]);
  check("every quest a chain follows is named", !unknownPre.length, unknownPre.slice(0, 6).join(", "));
}
console.log("quest givers everyone knows");
{
  const willem = giversOf("Deputy Willem")[0];
  const threat = willem && questsAt(willem).find((q) => q.t === "A Threat Within");
  check("Deputy Willem in Northshire hands out A Threat Within, level 1, to the Alliance", !!threat && threat.l === 1 && threat.m === 1 && threat.s === "A" && Q.hubs[willem.h].n === "Northshire Valley", JSON.stringify(threat));
  const kaltunk = giversOf("Kaltunk")[0];
  check("Kaltunk in the Valley of Trials sets the Horde off", !!kaltunk && Q.hubs[kaltunk.h].n === "Valley of Trials" && questsAt(kaltunk).some((q) => q.t === "Your Place In The World" && q.s === "H"));
  const hogger = Q.givers.filter((g) => g.o && questsAt(g).some((q) => /Hogger/.test(q.t)));
  check("the Hogger poster is an object in Elwynn, a group quest for the Alliance from level 5", hogger.length >= 1 && hogger.every((g) => hubZone(Q.hubs[g.h])?.name === "Elwynn Forest") && questsAt(hogger[0]).some((q) => /Hogger/.test(q.t) && q.l === 11 && q.m >= 5 && q.s === "A" && q.g),
    hogger.map((g) => Q.hubs[g.h].n).join(", "));
  const xr = Q.hubs.map((h, i) => ({ h, i })).filter(({ h }) => h.n === "The Crossroads");
  const xrGivers = Q.givers.filter((g) => xr.some(({ i }) => i === g.h)), xrQuests = xrGivers.flatMap(questsAt);
  // a neutral druid of the Cenarion Circle stands there too, with an Alliance druid's quest
  check("the Crossroads is a big Horde hub in the Barrens", xr.length && hubZone(xr[0].h)?.name === "The Barrens" && xrQuests.length >= 20 && xrQuests.filter((q) => q.s === "A").length <= 2 && xrGivers.filter((g) => g.f === "H").length >= xrGivers.length - 2, `${xrGivers.length} givers, ${xrQuests.length} quests`);
  const gryan = giversOf("Gryan Stoutmantle")[0];
  const defias = gryan ? questsAt(gryan).filter((q) => q.t === "The Defias Brotherhood") : [];
  check("Gryan Stoutmantle's Defias Brotherhood is a chain at Sentinel Hill that ends in the Deadmines", gryan && Q.hubs[gryan.h].n === "Sentinel Hill" && defias.length >= 3 && defias.some((q) => q.d === "Deadmines") && defias.filter((q) => q.pre).length >= 2);
  const thrall = giversOf("Thrall")[0];
  check("Thrall's quests are picked up in Orgrimmar", !!thrall && hubZone(Q.hubs[thrall.h])?.name === "Orgrimmar");
  const uc = D.maps.find((m) => m.name === "Undercity");
  check("the Undercity has its own givers, under the Ruins of Lordaeron", Q.givers.filter((g) => Q.hubs[g.h].z === uc.id).length >= 10);
  const brd = Q.givers.filter((g) => questsAt(g).some((q) => q.d === "Blackrock Depths"));
  check("Blackrock Depths' quests are handed out outside it, at Kargath and Morgan's Vigil", brd.some((g) => Q.hubs[g.h].n === "Kargath" && g.f === "H") && brd.some((g) => Q.hubs[g.h].n === "Morgan's Vigil" && g.f === "A"), brd.map((g) => `${g.n} (${Q.hubs[g.h].n})`).slice(0, 5).join(", "));
  check("no world-event quest givers", !Q.givers.some((g) => /Lunar Festival|Festival Flamekeeper|Kwee Q\. Peddlefeet/.test(g.n)));
  const anthion = giversOf("Anthion Harmon")[0];
  const parting = anthion ? questsAt(anthion).filter((q) => q.t === "Anthion's Parting Words") : [];
  check("a quest in a version per class carries each version's class", parting.length >= 9 && parting.every((q) => q.c && (q.c & (q.c - 1)) === 0) && M.CLASSES.every(([, bit]) => parting.some((q) => q.c === bit)), `${parting.length} versions`);
  const at1 = Q.givers.filter((g) => questsAt(g).some((q) => M.canTake(q.m, 1) && q.s !== "H" && M.colour(q.l, 1) !== "grey"));
  check("a level 1 of the Alliance has quests to pick up, in the starting valleys", at1.length >= 4 && at1.some((g) => Q.hubs[g.h].n === "Northshire Valley"), `${at1.length} givers`);
}

console.log(`\n${checks - failures}/${checks} checks passed`);
if (failures) process.exit(1);
