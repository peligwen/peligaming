# peligaming

**Self-hosted companion tools for the games I play** — a zero-build static
site: an index page plus a folder of standalone single-file HTML tools,
deployed as a Cloudflare Worker with static assets.

Live at **[peligaming.com](https://peligaming.com)** · part of the
[peliglot](https://peliglot.com) family.

## 🗺️ World Map (WoW Forever)

The first tool for **World of Warcraft: Forever**, Blizzard's permanent
Classic-plus: Azeroth from the whole world down to a city street, drawn from
the game's own map art, with the layers the game does not draw for you.

**Try it: [peligaming.com/tools/wow-forever/world-map](https://peligaming.com/tools/wow-forever/world-map)**

- **One map at every scale.** The world map, the two continents, every zone
  (Forever's Riverglades, Mount Hyjal and Shen'dralas included, and Zephras
  Isle as an inset, since it floats in Skywall rather than on Azeroth) and
  the six capitals, each placed by the client's own coordinate assignments
  so they stitch into one continuous map: zoom from the Maelstrom to a
  Stormwind canal and the art switches under you. Zone shapes come from the
  game's "explored subzone" overlays, so every zone and every subzone is a
  real outline you can hover, and the in-game coordinates read out as you
  move.
- **Biomes.** Forever's zone-bound item effects ("Restores an additional 6
  Mana per 5 sec in Forest and Grassland areas") are gated on eight area
  groups in the client — Forest & Grassland, Swamp, Wasteland, Snowy,
  Mountainous, Haunted, Cavernous & Underground, Desert — and a zone can be
  in several (Dun Morogh is Forest, Snowy and Mountainous at once). The map
  shows no biome until you pick one; then only that biome's zones light up,
  with the subzone exceptions marked (Booty Bay counts as Forest & Grassland
  inside a Stranglethorn that does not), and the panel lists every effect
  and item that keys off it: the Darkspear Raiders' seals, the Runes of
  Perfection and Duty, the Royal Seal of Eldre'Thalas variants, and the
  rest. An "all biomes, striped" view paints every zone by all its groups.
- **Flight masters and flight paths.** Every taxi node with its faction,
  every route with its fare and its flight time (the path's length at 30
  yards a second, which matches recorded Classic flights within a few
  seconds), and a planner that strings hops together the way the game does,
  by time, for the faction you pick.
- **Boats, zeppelins and skyships.** Every transport path in the client —
  the vanilla boats and zeppelins plus Forever's new Stormwind Harbor to
  Auberdine ship, the Riverglades to Tanaris ship, the Menethil boat that now
  calls at Southshore, and the two Zephras Isle skyships — named by their
  docks (Ratchet ⇄ Booty Bay, with the vessel as a detail and each dock's
  zone and continent spelled out), with sailing time per leg, the wait at
  each dock, and the full loop. The stretches a vessel really sails are
  drawn solid along its real path; the instant crossings between continents
  are dashed, and bundled into shared cables that fan out to their docks, so
  a dozen crossings read as a few lanes rather than a web across the
  Maelstrom.
- **Banks and auction houses.** Every banker and auctioneer, coloured by who
  can use them, from zone zoom in.
- **Levelling.** Turn it on and slide or type your level, and every zone and
  subzone takes the colour the game would give its level: red five or more
  above you, orange three or four, yellow within two, green down to the
  grey level, and grey below that, where the gap widens with level the way
  the game's does (grey is 13 and under at 20, 51 and under at 60). Each
  subzone is coloured by the level most of its own mobs are, so the
  Barrens shows grey around the Crossroads and yellow at Camp Taurajo for
  the same player; hover one for the spread of its mobs. The panel lists
  the zones with the most quests for you (the yellow ones, then orange and
  green), counted for your faction when you pick one, and the dungeons at
  your level, whose markers take their colour too; a zone's own panel
  shows its mobs and quests as bars of colour and its places from low to
  high. The level rides in share links, and `[` `]` step it.
- **Quest givers.** With levelling on, every quest giver with a quest you
  can pick up gets the game's **!**, in the colour of its best quest for
  you (yellow before orange, green, then red). A quest counts from the
  level it can be taken at, so a giver whose quests are all still out of
  reach has none; the grey ones, worth little experience, stay hidden as
  they do in the game unless you ask for them with *Grey quests*, and then
  their givers get a grey **!**. Zoomed out, a town's givers share one
  **!** with a count, and they come apart as you zoom in. Hover one for its
  quests, click it for the list: each quest with its level, the quest it
  follows in a chain (click to go to that one's giver), and anything else
  it asks for (a dungeon, a group, a profession, a standing with a
  faction, a class), with a link to the quest on Wowhead. Pick a faction
  and a class to see only what you can take; one quest in a version per
  class or side counts once. The panel ranks the towns and camps with the
  most quests for you (Darkshire, the Crossroads), a zone's panel ranks its
  own, capitals included, and the search finds every quest and giver by
  name.
- Search across zones, subzones, towns, dungeons, flight masters, ships,
  NPCs, quests and quest givers; a faction filter; share links that
  reproduce the view and layers.

![World Map, levelling at 23](docs/world-map-levelling.jpg)

![World Map, quest givers around Darkshire at 22](docs/world-map-quests.jpg)

### How it's built

- `scripts/fetch-wow-forever-map.mjs` (`npm run data:wow-forever`) builds
  everything from the Forever beta client's own data as datamined by
  [wago.tools](https://wago.tools): the UiMap tables that place each map in
  world coordinates, the map art tiles (BLP textures, decoded by
  `scripts/lib/blp.mjs` and stitched into one JPEG per map, with every
  "explored area" overlay composited on top, since the tiles alone are the
  washed-out unexplored art), the same overlays traced into zone and subzone
  polygons by `scripts/lib/contour.mjs`, the taxi nodes and paths, the
  transport paths, points of interest, the area groups behind each biome and
  the spells and items that require them. Downloads are cached in
  `.wow-forever-cache/`; pass a build number to target a newer beta.
- NPC positions come from two places, neither of them a website: the
  vanilla 1.12 spawn table of the
  [CMaNGOS classic database](https://github.com/cmangos/classic-db) (GPLv3)
  for every banker, auctioneer and flight master that already existed, with
  its faction template read against the client's FactionTemplate table for
  who it is hostile to; and `scripts/data/wow-forever/npcs-observed.json`
  for what Forever adds or moves, noted in the game itself (below).
- Sailing times are modelled from each route's spline with the vessels'
  speed and acceleration from the vanilla gameobject data (continent
  crossings and the loop's closing leg are jumps); against the vanilla
  timetables the model runs within about 5%. The crossings are bundled by
  `scripts/lib/bundle.mjs`, a force-directed edge bundling (Holten & van
  Wijk) that pulls crossings running the same way onto shared cables and
  spreads the members of a cable into lanes.
- The levelling overlay's levels come from
  `scripts/fetch-wow-forever-levels.mjs` (`npm run data:wow-forever-levels`,
  run after the map build, whose zones and subzone shapes it reads), into
  `levels.json`. Mob levels are the CMaNGOS classic-db spawn table: every
  creature a player could fight (not townsfolk or guards friendly to either
  faction, not critters, bosses, creatures that give no experience,
  world-event spawns, or creatures that wear an invisibility aura, which
  the client's SpellEffect table names), each placed in the smallest
  subzone shape that holds it. A subzone's level is the middle 80% of its
  mobs and the level most of them are; with fewer than eight mobs it takes
  the level the Forever client's own AreaTable gives it, which is also all
  there is for Forever's new zones (Riverglades, Zephras Isle), and Mount
  Hyjal and Shen'dralas, with neither, take their band. Quest levels are
  the quest log's own zones, for the races that can take them, leaving out
  class, profession, raid, PvP, world-event, repeatable and unobtainable
  quests. Where Forever moves a camp or retunes a mob, the map follows
  vanilla until the data does. `npm run check:levels` checks the colour
  rule against the game's and the data against places whose levels anyone
  who played knows.
- The same script writes `quests.json`, where every quest is picked up:
  each of those quests that an NPC or an object (a wanted poster) hands
  out, at each of the giver's classic-db spawns, placed in its zone or
  capital like the mobs (Undercity's givers are the ones below ground in
  its bounds), or at a dungeon's entrance when it stands inside; with the
  quest's level, the level it can be taken from, the side that can take it
  (its races, and whether its giver is hostile to one faction), the quests
  it follows (its PrevQuestId, and the quests whose NextQuestId opens it),
  and its class, profession (named from the client's SkillLine), standing
  with a faction (named from the client's Faction), dungeon or group.
  Quests started by an item, world-event quests and spawns, and battleground
  quests are left out. Givers within 75 yards of one another in a zone are
  chained into a hub named after the subzone most of them stand in.
  `npm run check:levels` checks it too: Deputy Willem's first quest in
  Northshire, Kaltunk in the Valley of Trials, the Hogger poster, Gryan
  Stoutmantle's Defias chain into the Deadmines, Thrall in Orgrimmar, the
  Blackrock Depths quests at Kargath and Morgan's Vigil.
- The app (`public/tools/wow-forever/world-map.html`) is vanilla JS on a
  canvas: the art is drawn coarse to fine as you zoom, each zone clipped to
  its own outline so neighbours never fight, and every layer is vector on
  top.

### Adding an NPC

Forever's new service NPCs, and any the beta moves, are not in the vanilla
spawn table. Stand next to one in the game, target it, and run this macro:

```
/run local m=C_Map.GetBestMapForUnit("player") local p=C_Map.GetPlayerMapPosition(m,"player") print(format("%s · map %d · %.2f, %.2f",UnitName("target") or "no target",m,p.x*100,p.y*100))
```

It prints the NPC's name, the zone map's id and your position on that map,
which is within a step or two of the NPC's. Add an entry to
`scripts/data/wow-forever/npcs-observed.json`:

```json
{ "name": "Auctioneer Wabang", "roles": ["auctioneer"], "react": [-1, 1], "uiMap": 1411, "x": 52.3, "y": 45.1 }
```

`roles` is any of `banker`, `auctioneer`, `flightmaster`; `react` is
`[Alliance, Horde]` with `1` friendly, `0` neutral, `-1` hostile. An entry
whose name matches a vanilla NPC replaces that NPC's position; anything
else is added. Rebuild with `npm run data:wow-forever`.

### Sources and their terms

- **wago.tools** sets its rules for automated clients in its
  [robots.txt](https://wago.tools/robots.txt) and
  [llms.txt](https://wago.tools/llms.txt): take data from the structured
  routes (a table's CSV export, the API) and never from its web pages, pin
  an exact version, reuse a download rather than ask again, and record the
  product and version with the results. The build scripts use only those
  routes (`/db2/{table}/csv` and `/api/casc/{fdid}`, with a full build
  number), and beyond the rules behave like a considerate client: they
  identify themselves (`peligaming-map-build/1.0`, with a link here), fetch
  one file at a time with a gap between requests, back off on rate
  limiting, and cache every download so a rebuild of the same build touches
  the network only for what is missing.
- **CMaNGOS classic-db** is GPLv3; the spawn coordinates and the mob and
  quest levels this map derives from it are credited in the map's own panel
  and here.
- **Wowhead** is not used. Its terms bar reaching the site with anything
  but an ordinary browser and bar derivative works of its content, so the
  earlier Wowhead-sourced NPC positions were dropped and replaced by the
  sources above.
- Blizzard's fan-content terms allow non-commercial fan maps that carry the
  proper notices, which the map and `LICENSE` do.

## 📜 Profession Catalogue (WoW Forever)

A levelling companion for Forever's professions, worked out from the game's
own data: tell it your skill and where you are going, and it lays out what
to make over which stretch of skill, how many crafts that should take, what
to buy for the whole way, which tools to make and what to learn from which
trainer. Underneath is the catalogue it is worked out
from: every recipe with the skill at which it turns orange, yellow, green
and grey and the estimated chance of a point, with the Working Overtime
legacy talent counted in or left out.

**Try it: [peligaming.com/tools/wow-forever/profession-catalogue](https://peligaming.com/tools/wow-forever/profession-catalogue)**

![Profession Catalogue](docs/profession-catalogue.jpg)

- **A route from your skill.** At every skill on the way it makes whatever
  gives the next point for the least in materials, out of the recipes you
  have by then: rough sharpening stones to 36, rough grinding stones to 76,
  copper chain belts, runed copper bracers that use up the grinding stones,
  and so on up. Each step says what a craft takes, how many crafts to
  expect and how many are enough nine times out of ten, how the chance
  falls across the step, what to buy for it, and what to make first where
  one of your own recipes supplies a reagent for less than it costs to buy.
  A ladder draws the whole way as a
  block a step, with the rank ceilings marked. Ask for **Quickest** instead
  and it keeps the time at the anvil low rather than the cost: this build's
  crafts run from three seconds for a sharpening stone to a minute for a
  breastplate, and the cheapest way to 300 can be six hours of casting.
- **Reagents made while they still give points.** A bolt of cloth takes
  the same cloth whenever it is made, but made while bolts are orange it
  brings a point with it, and made when a later step calls for it, long
  after bolts have gone grey, it brings nothing. So where a step needs
  something one of your recipes makes, the route makes it as soon as that
  recipe can be cast and for as long as a craft can still give a point,
  marks the step *made ahead*, names the steps it is for, and says what the
  route saves by it. That goes for a reagent the route would otherwise buy,
  too: a bolt of wool is 4s from a vendor and 4s 5c in cloth, and made
  while it still gives points it is the cheapest point going. A tailor
  going from 50 to 150 at vendor prices makes wool bolts from 55 to 85 and
  silk bolts from 100, and the way comes to 14g 69s and 26 minutes at the
  loom where it was 16g 84s and 31.
- **Made or bought, whichever is cheaper.** Past the points it brings, a
  reagent your own recipes can make is made where that comes to less than
  buying it, and bought where it does not, decided at each link of the
  chain. A leatherworker makes Light Leather from three Ruined Leather
  Scraps, Medium from four Light, Heavy from five Medium and Thick from six
  Heavy, so a Thick Leather is 360 scraps. Made all the way down every time,
  the trainer's way from 1 to 300 at vendor prices came to some 5,500 gold
  and over a hundred thousand crafts of leather on the side, 235 hours of
  them. Now it makes Light Leather from scraps while that gives points, a
  Heavy and a few Thick for theirs, and buys the rest: 880 gold and three
  hours. Price scraps at 5c and the route goes back to making Light, Medium
  and Heavy from them, and still buys the Thick and the Rugged; that is
  21,000 scraps and seventeen hours on the side to save 13 gold, which is
  what the cheapest route weighs and Quickest does not. Each step says which
  of what it buys you could have made.
- **Tools.** Where a recipe is made with a tool, the first step that needs
  one gets it, and its materials are on the shopping list: an enchanter's
  rod is made, a blacksmith's hammer bought. Made while its own recipe is
  still orange a rod is a step of its own, one craft and a point with it
  (an enchanter going from 100 to 200 makes the Runed Silver Rod at 125);
  later than that it is made on the side before the step that needs it. A
  better tool does the work of a lesser one, as in the game, so only the
  rods the route cannot do without are made. A row of ticks says which
  tools you already have.
- **At the trainer.** What a trainer charges is counted, for the recipes the
  route uses and no others, and for each rank on the way, and listed by the
  skill each is wanted at with the kind of trainer that teaches it: a
  Journeyman Tailor's list stops long before an Artisan's. The tailor's way
  from 50 to 150 is eight recipes and the Journeyman rank, 37s 35c on top
  of 14g 75s of materials, and its last two recipes need an Artisan Tailor. If
  the cheapest route is wanted, a recipe is only learned where the route
  comes to less for it: one taken up for a point or two that saves less
  than its fee is left out, and so is a rod that costs more to make than
  the enchantments it opens save. Say *know it* for what you have already
  learned and it costs nothing. Fees, levels and who teaches what are
  vanilla's, and marked so.
- **At the anvil.** The first step is the one to be making now. A button on
  it, or the + key, takes a point when you get one, and the route, the
  shopping list and the catalogue all move with you.
- **A shopping list.** Everything the route buys, added up, with what you
  make along the way taken off. It can be for the average run or to be safe.
  The only price in the game's data is what a vendor charges, which is right
  for flux and thread and only a stand-in for ore and bars, so every price
  is a box to type your realm's into (or 0 for what you already have); the
  route is worked out again at your prices, and they are remembered. A
  material the route does not use can be priced as well, since it may be
  only the vendor's figure that keeps it out: wool at three times the price
  of linen is a different route from wool at seven times. So can one you
  can make, since its price is what decides whether it is made or bought:
  cheap Heavy Leather on your realm and the route buys it. It ends with what
  you will be left holding and what a vendor pays for it.
- **The recipes you have.** Out of the box the route uses what a trainer
  teaches and what you start with. Tick a plan, pattern or formula in the
  catalogue once you own it, or untick a recipe you cannot get, and the
  route follows. **Plans worth finding** tries each recipe the best possible
  route would use against yours, one at a time, and says what it would save
  or how many more points it would cover. In Blacksmithing the trainer's
  recipes run dry at 285 and are ruinous long before that: at vendor prices
  the way from 1 to 285 comes to some 2,750 gold, and the best route with
  every recipe reaches 300 for about 200. "Every recipe" shows that
  best route outright, with the plans it takes.
- **Fourteen professions, 2,236 recipes.** Alchemy, Blacksmithing,
  Enchanting, Engineering, Leatherworking and Tailoring; Mining's smelting;
  the camping recipes Forever gives Herbalism, Skinning and Fishing;
  Cooking and First Aid; and the two class skills, the Rogue's Poisons and
  the Mage's Comprehension. They are grouped the way the game's own
  trade-skill window groups them (Recovery Potions, Plate Helmets, Bracer
  Enchants, Fisherman's Delights), with Disenchant and scroll reading
  alongside, since they colour up like recipes.
- **The four levels.** Each row carries the skill at which the recipe turns
  orange, yellow, green and grey, in those colours, and a bar of the same
  four on a scale of 1 to 300 with a line at your skill, so a category reads
  as a ladder: what is worth making now, and what takes over next.
- **Chance and cost now.** Every row shows the estimated chance of a point
  from one craft at your skill, and what the materials for a point come to.
  Order the list by cheapest point or best chance, or keep only what can
  give a point right now.
- **Working Overtime.** The legacy talent's five ranks are a row of buttons;
  the client's talent data sets them at +4% each, +20% at five. The tooltip
  does not say how the bonus is applied, so both readings are offered: ×
  multiplies the chance (50% becomes 60%), + adds to it (50% becomes 70%).
  The route and every row count it in.
- **A recipe opened.** What it makes and how many, what it takes and costs,
  the tools (and what else will do for each) and the forge or anvil, the
  cooldown, how it is learned and, where a trainer teaches it, which of
  vanilla's trainers did and for how much, the chance drawn against skill
  with and without the talent, and the crafts it should take to ride the
  recipe from your skill to grey.
- **Search** runs across every profession at once: a recipe, what it makes,
  a reagent ("linen cloth" finds everything in four professions that eats
  it), a tool, or a trainer ("artisan tailor" lists what that trainer is the
  first to teach). The address carries the profession, skill, goal and talent, so a view
  can be shared; your ticks and prices stay in your browser.

### How it's built

- `scripts/fetch-wow-forever-professions.mjs`
  (`npm run data:wow-forever-professions`) builds
  `public/tools/wow-forever/data/professions/professions.json` from the
  Forever client's own tables as datamined by
  [wago.tools](https://wago.tools). `SkillLineAbility` gives each recipe its
  yellow and grey levels (green is their midpoint), its trade-skill category
  and whether it is known from the start; the spell tables give the product,
  the reagents, the tools, the forge or anvil and the cooldown; the items
  that teach a recipe give the skill needed to learn it; and the trait
  tables give Working Overtime, whose real value per rank is a curve the
  talent points at (the spell's own "10" is a placeholder). For the route
  it also carries what a vendor charges for each reagent and pays for each
  product, and the profession's ranks: each rank spell sets the skill's
  ceiling to 75 times its step, which gives Apprentice 75, Journeyman 150,
  Expert 225 and Artisan 300. Pass a build number to target a newer build;
  downloads are cached in `.wow-forever-cache/`.
- **Tools.** A recipe asks either for an item outright (Flint and Tinder)
  or for a kind of tool, a totem category, and then any item whose own
  category is of the same type and covers the wanted bits will do: the
  Runed Golden Rod's category carries the bits of the copper and the silver
  rod, so it serves for both. The script lists, for each tool a recipe asks
  for, the items that serve as it, the plainest first. Whether a tool is
  bought or has to be made is not in the client; vanilla's vendor tables
  (the same CMaNGOS database as below) say a blacksmith's hammer and flint
  and tinder were sold and no rod was.
- **Learn levels.** For 1,708 of the 2,236 the level is exact: an item
  teaches the recipe and states the skill it asks for, or the game hands the
  recipe out by itself. What a *trainer* asks is decided on the server and
  is in no client, so for those the script reads the vanilla 1.12 trainer
  tables of the [CMaNGOS classic database](https://github.com/cmangos/classic-db)
  (GPLv3). Forever has retuned well over a third of the old recipes, most of
  them by 25 points, so the script also reads the vanilla yellow level from
  a Classic Era client: where Forever left a recipe alone the vanilla
  trainer level stands (215 recipes, marked †), and where it moved the
  yellow level the trainer level is moved by the same amount and marked as
  an estimate (208, marked ≈). That rule is tested on every run against the
  recipe items, whose level is known in both games: 723 of 745 moved exactly
  in step with their recipe. The 105 recipes that no item teaches and no
  vanilla trainer taught are marked ? and left unknown. The client's own
  `MinSkillLineRank` is not used for this: outside the recipes the game
  hands out, it is a relic that matches neither vanilla's trainers nor
  Forever's levels.
- **Fees and trainers.** The same vanilla tables say what a trainer charged
  for each recipe and each rank and what character level was asked, and,
  read with the title each trainer placed in the world carries, which kinds
  of trainer taught it. 422 recipes carry a fee and their trainers; the
  ranks cost about 5 silver, 50 silver and 5 gold; where vanilla taught a
  rank from a book (the Expert Cookbook) the client still has the book and
  its price. This is vanilla's, like the levels, and the page marks it †.
  One thing it was checked against: a player found that Forever's Silk
  Headband needs an Artisan tailor, and that is what vanilla's tables say
  (Artisan and Master tailors only), though Forever has moved the recipe's
  levels by 35 points.
- **What is left out.** Recipes Forever retired (the client flags them),
  abilities whose spell is gone, and the gathering skills' own rank spells.
  The client still carries 286 recipes filed under a category named "SEASON
  OF DISCOVERY"; they are in the data, flagged, and hidden until asked for.
- **The route.** At each skill it takes the recipe with the lowest expected
  cost of the next point (materials for a craft, over the chance), or the
  lowest expected time (the craft's own and that of whatever has to be made
  on the side for it). Three things keep that from being a recipe a point.
  It stays on a recipe while that is within a twentieth of the best. It
  leaves one whose chance has dropped under a mark you set (one in four by
  default) when something better is to hand: nobody grinds a recipe at one
  point in twenty because the stones are cheap. And it finishes a batch
  before spending it: while it is on a recipe, what that recipe makes is not
  yet stock in hand for the others, or blasting powder and the shot made
  from it take turns a point at a time (Engineering came out at 73 steps
  that way, and 33 without). What has been made is used before anything is
  bought. A reagent one of your recipes makes is then made or bought,
  whichever costs less at the prices given, link by link: the making is
  costed through the chain below it (at most three links), what it takes
  from stock counts for nothing, and making wins a tie. The
  crafts that are enough nine times in ten are not an approximation: the
  odds of standing at each skill are carried forward craft by craft.
- **Making ahead.** That pass makes a reagent on the side at the moment a
  step wants it, which is often long after its own recipe has gone grey. So
  the route is gone over again with those crafts made ahead instead: from
  the first skill at which the recipe can be cast, for as long as a craft
  can still give a point, and each point they give is one the route does
  not have to find elsewhere. How much to make is whatever the route then
  goes on to use, which is found by going round a few times, since a route
  with thirty points fewer to find needs fewer shirts and so fewer bolts.
  What is made ahead is kept for the steps that wanted it, not offered to
  every recipe as stock for the taking, or a recipe that eats three bolts
  would be chosen over one that eats one because the bolts were lying
  about. Where the plain route takes the recipe up for its own sake a
  little later, the crafts go on the front of that step and do not split
  an earlier one. And the result is kept only if it is better than the
  plain route: of the 56 routes the checks run, 15 make something ahead,
  and none is the worse for it. It is gone over twice, once with what the
  route bought of a reagent counted in with what it made, since a reagent a
  little cheaper bought can be cheaper still made for its points; the
  better of the two is kept.
- **Tools and fees.** A tool plays no part in choosing the next craft: the
  first step to want one gets it, as a step of its own if making it is
  certain to give a point and before the step otherwise. Fees are added up
  for the recipes the route ends up using. Then, for the cheapest route,
  each of those is tried without: every tool, and every recipe whose fee is
  more than its points would have cost extra from the next best thing at
  the time. Whatever leaves the whole cheaper, fees counted, with no point
  lost, is left out, and the rest gone over again; the route that comes out
  is kept only if it comes to less. Only a recipe nothing else is made from
  is tried: one whose product is cheaper bought is never learned by the
  route in the first place, and trying the others as well came out dearer
  about as often as cheaper. Of the 28 cheapest routes the checks run from
  1 to 300, 11 leave something out.
- The page (`public/tools/wow-forever/profession-catalogue.html`) is one
  file of vanilla JS. Its `<script id="catalogue-model">` block is the
  arithmetic and nothing else, and `npm run check:professions` runs it in
  Node: the colour bands and the chance at their edges, the talent's two
  readings, expected and nine-in-ten crafts against sums worked by hand,
  money read and written, the route against hand calculations on small
  made-up recipe books (which recipe wins, where the switch comes, stock used
  before anything is bought, what a later step needs made ahead and kept for
  it, a tool bought or made once by the first step to need it, a fee paid
  once, and a recipe or a tool not worth its cost left out), then every
  recipe at every skill from 1 to 300, 56 routes over the real professions
  checked for being unbroken, for no craft made without its tool, for bills
  that add up and for being no worse for what they make ahead or leave out,
  and the data file's own shape: 93 checks.

### What the percentages are

Two things about skill-ups are certain: an orange recipe gives a point every
time and a grey one never does. Blizzard has not published the odds in
between; the [Warcraft Wiki](https://warcraft.wiki.gg/wiki/Skillup) records
them only as "often" and "seldom". The page uses the straight line players
have long used for Classic — (grey − skill) ÷ (grey − yellow), certain on
the first yellow point, a half as the recipe turns green, nothing at grey —
and says on the page that it is an estimate. Whether Forever uses that
curve, and whether Working Overtime multiplies the chance or adds to it, are
both decided on the server; the first is assumed and the second is left as a
switch.

The route inherits all of that and adds two estimates of its own. Its
prices are the vendor's until you type yours, so out of the box it ranks
materials by tier rather than by what your auction house charges. And "my
recipes" means what vanilla's trainers taught and no item in Forever's
client teaches; whether Forever's trainers still teach each of them is not
in the data. The route is worked out on the page from the client's numbers;
no guide or calculator was read to build it.

### Sources and their terms

- **wago.tools**: as for the map above — only the CSV exports and the API
  (`/db2/{table}/csv` and `/api/builds`), an exact build, every download
  cached, and the product and build recorded in the data file and shown on
  the page (`wowf` 1.60.1.70888 for Forever, `wow_classic_era` 1.15.9.70576
  for the vanilla yellow levels). The build identifies itself as
  `peligaming-professions-build/1.0`, with a link here.
- **CMaNGOS classic-db** is GPLv3. The trainer levels derived from it, for
  recipes and for the ranks, are marked in the data and on the page,
  credited there and here, and listed in `LICENSE`.
- **Wowhead** and the other recipe sites are not read: their databases are
  theirs, and Wowhead's terms bar both automated access and derivative
  works. Nothing on the page is copied from a guide or a calculator.
- The recipe, item and talent names and numbers are Blizzard's, used
  non-commercially as fan content with the trademark notice on the page.

## ⚓ Naval Pathfinder

A route planner for Old School RuneScape's **Sailing** skill — pick two
points on the world map and it charts the best passage between ports,
shipwrecks, shoals and charting-task spots.

**Try it: [peligaming.com/tools/runescape/naval-pathfinder](https://peligaming.com/tools/runescape/naval-pathfinder)**

![Naval Pathfinder](docs/naval-pathfinder.jpg)

- Full sea-level world map with every named sea, port, wreck field, halibut
  shoal, port service and charting task from the wiki.
- Hazard-aware A\* routing: stormy, fetid, crystal, kelp-strewn and icy
  waters are only crossed when your ship is fitted for them; cursed,
  scalding, profane, sunbaked and cold seas are avoided outright; reefs are
  routed around unless they genuinely pay off.
- A ship's sheet: a side view of your boat where you click the hull, keel,
  helm, mast & sails, cargo hold and deck fittings to pick their tier, with
  the wiki's numbers for each — speed, hull hitpoints, armour (one point of
  damage shaved off every hit per 100), defence, and which hazard waters
  the loadout opens. Type your RuneScape name to pull Sailing and
  Construction off the hiscores and it fits the biggest boat and strongest
  parts those levels can build; slide the levels by hand otherwise.
- Route tuning from *fewest turns* to *fastest passage*, with hull-speed
  aware time estimates and a turn-by-turn sailing log.
- Right-click (or long-press) anywhere for a sail menu; tap anything to
  examine it. Type a game tile as `x, y` into From or To to sail from where
  a RuneLite location overlay says you are. Share links reproduce your exact
  view, endpoints, loadout and damage tolerance.
- Sea monsters weighed by what they can do to *your* ship: every attacker's
  max hit, attack speed and accuracy against your keel's flat armour and
  hull's defence become expected hull damage per hour in its waters, and a
  slider names the hull damage per hour you will put up with — water that
  would bleed you faster is avoided outright, slower bleeds still cost
  detours in proportion. At the default (a 1-point hit every 36 seconds)
  creatures that get one point through your armour pass, anything hitting
  for two or more reads as water to skirt, and a dragon-keel sloop sails
  straight through what can no longer scratch it (hollow studs on the
  chart). The ship's sheet lists every attacker's bite and bleed rate for
  your ship; the log says how much hull to expect to lose, at what rate,
  and to whom.
- **Courier runs** — silk roads for port tasks. Every notice board's courier
  task pool from the wiki (level, xp, cargo port, destination, crates), priced
  in coin from the port coin-bag tiers. The planner sails the same grid to
  time every port pair, then weighs every loop of up to five ports for the
  one that keeps your task slots and cargo hold earning: which tasks to
  accept, load and deliver at each call, gp/h and xp/h, the loop drawn on
  the chart. A board only ever shows eight notices — one bounty always up,
  the odd pinned courier task, the rest a random draw from its pool — so a
  lap is priced on what you can expect to find there, with the odds of each
  task and the next-best pick at every call, not on the whole pool at once.
  Set a start port to see its board's best single tasks too; tick off tasks
  your board didn't roll and it plans around them until the boards reset.

Everything runs client-side in one HTML file — no backend, no build step.

### How it's built

- `scripts/fetch-naval-data.mjs` builds the committed data from the
  [OSRS Wiki](https://oldschool.runescape.wiki): it stitches the wiki's
  rendered map tiles into `map.jpg`, learns per-sea water colours from the
  wiki's sea polygons and the Sailing hazards page, classifies every game
  tile into a navigation class, and scrapes ports, wrecks, shoals, services
  and charting tasks into `naval.json`, (via
  `scripts/lib/courier-tasks.mjs`) every notice board's courier and bounty
  task pools with the task-slot, coin-bag and cargo-hold tables the planner
  prices with, and (via `scripts/lib/ship-parts.mjs`) the boat types, the tier
  tables of every core boat part and cargo hold, and each sea monster's
  attack against a boat from the Boat combat page.
  `scripts/fetch-courier-tasks.mjs` and `scripts/fetch-ship-data.mjs`
  refresh just those blocks.
- `navcells.png` is the navigation grid — one pixel per 4×4-tile cell, the
  red channel indexing thirteen water classes (open, stormy, reefs, fetid,
  crystal, kelp, icy, plus impassable "wall" seas).
- `scripts/audit-naval-grid.py` audits the grid after a refresh (class
  histogram, connectivity, port snaps) and with `--repair` mends seas the
  colour classifier missed, absorbs landlocked pockets, and normalises
  cave-plane coordinates.
- The app itself (`public/tools/runescape/naval-pathfinder.html`) loads the
  three data files and does snapping, A\* with per-class costs and gear
  gating, rendering and UI in vanilla JS on a canvas.

To refresh the data after a game update:

```sh
node scripts/fetch-naval-data.mjs        # rebuild map.jpg / navcells.png / naval.json
python3 scripts/audit-naval-grid.py --repair   # deps: pip install pillow numpy
node scripts/fetch-courier-tasks.mjs     # or just the courier task pools (npm run data:courier)
node scripts/fetch-ship-data.mjs         # or just ship parts & monster attacks (npm run data:ship)
```

The damage model, for the curious: a boat's keel grants one flat armour per
100 armour, subtracted from every hit that lands, so a creature whose max hit
is at or below it can never dent the hull; hits roll uniformly up to the max,
and accuracy follows the standard roll of the creature's attack level against
the hull's defence level (the boats' defence bonuses are unpublished and taken
as zero). Each attacker's spawn points are rasterised into a reach scaled by
its level, summed into "how many are on you" per cell, and multiplied by its
expected damage per tick for the ship at hand, which read as hull lost per
hour of sailing that cell. The captain's tolerance turns that into a cost:
time spent in water bleeding at the tolerance counts double, at a tenth of it
a tenth more, and water bleeding faster than the tolerance climbs steeply
enough to be a wall in all but the last resort — so a raft detours around
everything, a mid ship brushes the fringe of a field where few of its hunters
reach, and a stout sloop sails straight through what can only nick it.
Harmless quarry (birds, rays, orcas) never bends a course.

The courier planner's model, for the curious: a loop is a closed walk over
ports that trade with each other; each task is pinned to the loop (accepted
at its board, loaded at its cargo port, delivered at its destination) and
holds a task slot for the legs in between, so packing tasks into slots and
hold is a small interval-packing problem solved greedily by value and by
value per slot-hour. Time is sea time between ports (a Dijkstra per port on
the navigation grid, then the real A\* per leg once a loop is chosen) plus
a tunable dockside allowance per call and per crate. Coin is the expected
coin bag (four completions in five) for the task's XP tier; the reward bag
of supplies on the fifth is left out. The wiki lists each board's full pool
(about nineteen courier and seven bounty tasks) but a board shows eight
notices: its guaranteed bounty task, any courier task the community has
found pinned to it, and a random draw from the rest — locked tasks included,
as the roll pays your level no heed — so a given task is up on roughly a
quarter of rolls. A lap's worth is therefore an expectation: every loop gets
a cheap ceiling (the whole pool at once, and every candidate task weighted by
its odds, whichever is lower), then, in ceiling order, the boards are rolled
a few dozen times for each loop and what came up is packed, until no
remaining ceiling could beat the eighth best expectation. The plan shows the
pack with every task up as what to look for, each task's odds, and the
next-best pick at each call when those aren't there.

## ⚔️ Sand Table

A bossing and raiding rehearsal tool for Old School RuneScape: every fight's
**briefing**, its **kit**, and the fight itself rebuilt tile by tile as a 3D
sand table you scrub through and then drill.

**Try it: [peligaming.com/tools/runescape/sand-table](https://peligaming.com/tools/runescape/sand-table)**

![Sand Table](docs/sand-table.jpg)

The wiki tells you what a boss does. What it can't do is show you *when*,
*where*, and *what you do about it* at the same time — so this puts each
mechanic in space and time, then turns the table around and grades you.

- **The board**: sixty-odd encounters — the three raids, the group bosses,
  every solo boss from Scurrius to the Doom of Mokhaiotl, the Slayer bosses,
  the Wilderness bosses, the Fight Caves, Inferno, Colosseum, Gauntlet,
  Barrows and Moons, and the skilling bosses — each with a portrait, a
  difficulty in skulls, the team size, and, once you type your RuneScape
  name, your kill count off the hiscores and a ready/locked pip.
- **The briefing**: requirements ticked against your hiscores levels (quests
  are a click-to-tick checklist kept in your browser), a comfortable
  first-kill bar, the boss's real numbers from the wiki's infobox (combat,
  hitpoints, max hits by style, attack speed in ticks, defensive bonuses,
  elemental weakness, immunities), the phases or rooms, and every mechanic as
  *what you see → what you do*, with a ▶ that jumps the sand table to the
  moment it happens.
- **The kit**: two or three setups per fight (one a mid-level player could
  own, one strong) laid out as the worn-equipment panel and the 4×7
  inventory with the wiki's icons; hover any item for the *why*.
- **The sand table**: the arena at tile scale in low-poly 3D — the boss and
  its adds, pillars and pools, the player and the team — with a tick clock
  (0.6 s) you play, step and scrub. Attacks fly as projectiles coloured by
  style, danger tiles glow before they land, hitsplats pop, the boss talks
  overhead, phases banner, and a coach's note narrates what is happening
  and what to do. Every scene is a scripted reenactment of one representative
  rotation, not a combat simulation.
- **Drill**: flip the mode and the guide's hands come off. Read the cue in
  the chat, hit `1`/`2`/`3` for the protection prayer before the hit lands,
  click a tile to step off the floor, `E` to eat from your kit's food, and it
  grades every attack and every floor mechanic — then lists your mistakes,
  each one a click away from watching the guide play that moment.

### How it's built

- `public/tools/runescape/sand-table.html` is the app: vanilla JS and
  three.js, no build step.
- Each encounter is one file under
  `public/tools/runescape/data/sand-table/encounters/` calling
  `SAND_TABLE.register({...})` — requirements, expectations, kit, route,
  loot, and one or more scenes (an arena, actors, and a script of events in
  game ticks). `docs/sand-table/AUTHORING.md` is the schema and the rules;
  `npm run check:sand-table` validates every file against it (tiles inside
  the arena, sorted scripts, the guide's own movement dodging every floor
  mechanic, and so on). `data/sand-table/index.js` is the roster.
- `npm run data:bosses` (`scripts/fetch-boss-data.mjs`) pulls the wiki's
  monster infoboxes for every monster the encounters name, an inventory
  icon for every item, and a portrait per encounter into `wiki.json` and
  `portraits/`, cached in `.sand-table-cache/`. Run it after adding or
  editing encounters.

## ⚔️ Sand Table

A bossing and raiding rehearsal tool for Old School RuneScape. The wiki tells
you what a boss does; the Sand Table puts the mechanic in **space and time**:
every fight is rebuilt as a tile-scale 3D diorama with a tick clock you
scrub, then turned around into a drill that grades your prayer switches and
your footwork.

**Try it: [peligaming.com/tools/runescape/sand-table](https://peligaming.com/tools/runescape/sand-table)**

![Sand Table](docs/sand-table.jpg)

- **The board.** Raids, group bosses, solo bosses, Slayer bosses, wilderness
  bosses, challenges and skilling bosses, each with a portrait, a difficulty
  in skulls, a team size and a region. Type your RuneScape name and the
  hiscores fill in your levels and your kill count at every boss; cards you
  cannot enter yet fade.
- **The briefing.** Requirements as a checklist ticked against your levels
  (quests are a click-to-tick list kept in your browser), a comfortable
  first-kill bar, the boss's own numbers from the wiki's infobox (combat,
  hitpoints, max hits by style, attack speed in ticks, size, elemental
  weakness, immunities, every defensive bonus), the phases or the raid's
  rooms, and every mechanic as **cue → response** with a ▶ that jumps the
  table to the moment it happens.
- **The kit.** Two or three setups per fight — one a mid-level player can
  own, one strong — laid out as the worn-equipment panel and the 4×7
  inventory with the wiki's own icons; hover any item for the *why*.
- **The sand table.** The arena tile by tile, the boss and its adds as
  low-poly figures, your own figure with the overhead prayer, projectiles,
  hitsplats, danger tiles and safe tiles, boss text and the chatbox, and a
  coach's note narrating each beat. A timeline of every attack, floor
  mechanic and phase; play, pause, step a tick, scrub, half or double speed.
  Click an actor to examine it.
- **The drill.** Flip the table and the guide's hands come off: read the cue
  in the chat, press <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> for the overhead,
  click a tile to step off the floor, <kbd>E</kbd> to eat from the setup's
  own food. Every attack is graded at the tick it lands; at the end a card
  says what you prayed, what you dodged, what you took, and lets you click
  any mistake to watch the guide play that moment.

Every scene is a **scripted reenactment of one representative rotation**,
not a combat simulation: the boss does what the script says, damage rolls
are illustrative, and the real fight will surprise you. That is the honest
limit of the design and it is stated on every scene.

### How it's built

- Each encounter is one file under
  `public/tools/runescape/data/sand-table/encounters/<id>.js` — the
  briefing, the kit, the loot and route, and the scenes — written to the
  schema in [`docs/sand-table/AUTHORING.md`](docs/sand-table/AUTHORING.md)
  from the wiki's strategy pages, in original prose. The roster is
  `data/sand-table/index.js`.
- `npm run check:sand-table` validates every file: tiles inside the arena,
  events in order, inventories of at most 28, and that the guide's own
  player never stands on a floor mechanic when it lands.
- `npm run data:bosses` (`scripts/fetch-boss-data.mjs`) pulls what the files
  reference from the OSRS Wiki's API into `data/sand-table/wiki.json` — every
  monster's infobox stats, an inventory icon for every item named — and a
  portrait per encounter into `data/sand-table/portraits/`. Downloads are
  cached in `.sand-table-cache/`.
- The app (`public/tools/runescape/sand-table.html`) is vanilla JS and
  three.js: a deterministic tick engine (events fire at their tick, hits
  resolve at theirs, scrubbing replays from zero), an OSRS-flavoured HUD,
  and a low-poly shape library that builds each actor from primitives.
  Hiscores lookups go through the site's existing `/api/osrs/hiscores`
  proxy.

## 🔎 Minimap Loupe

A **RuneLite plugin** rather than a web tool: put the cursor on the minimap
and a small circle of it comes up magnified under the pointer, the way a
loupe sits on a chart. Dot clusters become countable without leaning into the
screen.

**Get it: [peligaming.com/tools/runescape/minimap-loupe](https://peligaming.com/tools/runescape/minimap-loupe)**

![Minimap Loupe](docs/minimap-loupe.png)

*The lens on the download page's stand-in map — that page's live demo, not a
screenshot of the game.*

- Magnification 110%–800% in a circle 16–200 px across, smoothed or as hard
  pixel blocks.
- The lens can sit **on the cursor** like a glass laid on the map, or be
  **parked beside the minimap** so the map is never covered by the thing
  reading it.
- A rim you can colour or turn off, an optional crosshair on the exact point
  under the pointer, and an optional hold-to-show key.
- Works in every interface layout (fixed, both resizable ones, mobile-style)
  and under both the software and GPU renderers.

The honest limit: the client rasterises the minimap once, at one scale, so
there is no sharper copy to enlarge. The lens magnifies pixels that are
already on screen — it makes them readable, it does not reveal anything the
client had not already drawn. One upside of reading the finished frame is
that whatever other plugins draw on the minimap comes up magnified with it.

### How it's built

- `runelite/minimap-loupe/` is a standalone Gradle project, laid out like
  RuneLite's own [example plugin](https://github.com/runelite/example-plugin)
  so it can be split out to its own repository unchanged.
- The overlay sits on RuneLite's `ALWAYS_ON_TOP` layer — the one drawn from
  the client's final frame callback — so by the time it runs, the whole
  interface is in the frame buffer. It reads that buffer back through
  `Client#getBufferProvider()`, copies the patch of map under the cursor
  (masking anything outside the map disc), and redraws it scaled about the
  point the cursor is on.
- `Loupe` and `Disc` hold that arithmetic with no client in sight, so
  `gradle test` can check it headlessly — including a full render of the
  overlay against a stand-in client whose frame buffer is a real image, which
  pins the magnified pixels to where they belong and proves the shared
  `Graphics2D` is handed back as it was found.
- `npm run build:plugin` runs those tests, builds the jar, and copies it into
  `public/plugins/minimap-loupe/` with a `release.json` (version, size, build
  date, SHA-256) that the download page reads, so the page states what it is
  actually serving.

Distribution is sideloading: the jar goes in `~/.runelite/sideloaded-plugins/`
and the client is started with `--developer-mode`. RuneLite's Plugin Hub —
one-click installs, no developer mode — builds a plugin from the root of a
git repository it clones, so the directory is mirrored to
[peligwen/minimap-loupe](https://github.com/peligwen/minimap-loupe), where it
*is* the root, by `git subtree split -P runelite/minimap-loupe -b
minimap-loupe`. It is laid out to the hub's requirements (root-level
`runelite-plugin.properties`, `LICENSE` and `icon.png`, `build=standard`,
Java 11 bytecode, no deprecated API), and the packager's own build has been
run against it. Edits belong here, not on the mirror: the next split would
drop them.

## 🔭 Sky Pointer

Not a game at all: hold your phone up to the night sky and it shows what
the phone is pointing at — the stars, the constellation figures and the
pictures they stand for, the planets, the Moon with its phase, the Messier
objects, and the satellites passing over right now. No sensors, or no dark sky where you are? Set a place and a
time and pan and zoom the same sky by hand.

**Try it: [peligaming.com/tools/irl/sky-pointer](https://peligaming.com/tools/irl/sky-pointer)**

<img src="docs/sky-pointer.jpg" alt="Sky Pointer" width="400">

- **Point with the phone.** The orientation sensors give the direction the
  back of the phone faces; the screen becomes a window on the sky in that
  direction, with a reticle and a readout of the azimuth and altitude and
  the nearest named thing. It follows the phone's roll too, so the view is
  right however you hold it. The compass reads magnetic north, so the
  heading is corrected by the local magnetic declination (NOAA's WMM2025,
  evaluated in the page for your position and today's date); phone
  compasses still drift by a few degrees, so a sideways drag nudges the
  alignment until a star you recognise sits under its dot. On a phone the
  page asks for both up front: one tap grants the location and the motion
  sensors (iOS only allows motion access from a tap), because without a
  location the sky would be drawn for Greenwich, which is probably not where
  you are; it says so if you point without one.
- **Or by hand.** Drag to pan, pinch or scroll to zoom from a 130° fisheye
  to a 15° window, arrow keys and +/− on a keyboard. Your location comes
  from the device or a typed latitude and longitude; the time is now, or
  any date and time you set, with ±10 min / 1 h / 1 d nudges.
- **What it draws.** 5,000 stars to magnitude 6 in their real colours
  (from B−V), sized by brightness, with proper names and Bayer letters as
  you zoom in; the 88 constellations as figures with names; the Sun; the
  Moon with its phase and the bright limb turned the right way; the seven
  planets with their magnitudes and distances; the 110 Messier objects and
  the brightest clusters and nebulae beyond them, each with its own symbol;
  a horizon with the ground shaded and the cardinal points; an optional
  altitude grid. The sky brightens through twilight into day, so a planet
  you are hunting at dusk is drawn against the sky it is really in.
- **Constellation pictures.** Behind the stars, faintly, the 88
  constellations as drawings: Orion with his club and lion skin, the bull,
  the twins, the whole ship Argo spread across Carina, Puppis and Vela, the
  serpent coiled round Ophiuchus. Each is pinned to the sky by three of its
  own stars, so the drawing stays on the stars it is made of at any zoom and
  through the curve of a wide view. The constellation in the middle of the
  screen glows brighter and warmer and is named in the readout ("in
  Orion"), worked out from the official IAU boundaries rather than the
  nearest label, so a faint patch between figures goes to the right one; the
  boundaries can be drawn too, dashed, with that constellation outlined. Tap
  empty sky to ask which constellation it belongs to; the pictures'
  brightness is a slider in Settings.
- **Satellites.** CelesTrak's "visual" list (the hundred-odd brightest) and
  the space stations, propagated with SGP4 from the latest two-line
  elements, each with a short track ahead of it. Bright markers are sunlit
  satellites in a dark sky — the ones you can actually see; dim ones are in
  the Earth's shadow or up in daylight. Tap one for its range, height and
  period.
- **Find things.** Search any star, planet, constellation, Messier object
  or satellite; the result says whether it is up. Pick it and a ring marks
  it on screen, or an arrow at the edge says which way to turn and by how
  many degrees. Tap anything for a card of what it is: magnitude, colour,
  designation, phase, distance, coordinates. A night mode turns the whole
  page red for dark-adapted eyes, and share links reproduce the place, the
  time, the view and the thing being found.

### How it's built

- `public/tools/irl/sky-pointer.html` is the app: vanilla JS on a canvas,
  no build step. Its `<script id="sky-engine">` block is pure astronomy —
  sidereal time, precession from J2000 to the date, the Sun, Moon and
  planets from Paul Schlyter's low-precision elements (an arcminute or so,
  with the Moon's parallax applied for your place), the near-earth SGP4 of
  Spacetrack Report #3 for satellites, the World Magnetic Model for
  declination, and a stereographic camera that turns DeviceOrientation
  angles or an azimuth and altitude into a projection where every circle on
  the sky stays a circle on the screen (which is how the horizon is drawn:
  as the one circle it projects to, filled on the ground side). It also
  places the constellation pictures — as Stellarium does, each is taken as
  a flat drawing of the sky, a tangent plane, so a pixel's direction is a
  linear map of its coordinates that three pixel-and-star pairs fix — and
  finds which constellation a direction is in by Roman's (1987) walk: carry
  it back to the 1875 equator the IAU boundaries were drawn on, go north to
  the first boundary along a parallel, and the constellation is the one on
  its south side.
- The pictures are drawn with WebGL, on a layer under the sky canvas: each
  is a mesh of cells about 3° across whose directions are fixed when it
  loads, sent through the same stereographic camera in a vertex shader (a
  2-D canvas can only stretch an image evenly, and these span tens of
  degrees of a curved projection), and added onto the sky's colour as light
  is. The sky canvas above is then transparent and the browser stacks the
  two, so no frame is copied back off the GPU. Pictures load as they come
  into view.
- `npm run check:sky` (`scripts/check-sky.mjs`) runs that block under Node
  against reference values: SGP4 against the Spacetrack test case (within
  10 m), the magnetic model against NOAA's WMM2025 test table, precession
  against Meeus's worked example, and the Sun, Moon and planets against JPL
  Horizons, fetched live (all within 2.5′; `--offline` skips that part). For
  the pictures it checks that every anchor star lands on its pixel, and that
  the stick figures' stars land on the drawn figure (most do; read with the
  rows upside down, most would not). For the boundaries it checks both sides
  of every one of the 781 edges, and the constellation of every catalogued
  Bayer and Flamsteed star: 99% agree, and the rest are the Flamsteed
  numbers older than the boundaries that ended up across one (10 Ursae
  Majoris is in Lynx; ρ Aquilae drifted into Delphinus in 1992).
- `npm run data:sky` (`scripts/fetch-sky-data.mjs`) builds
  `public/tools/irl/data/sky-pointer/sky.json` from
  [d3-celestial](https://github.com/ofrohn/d3-celestial)'s data files (the
  Hipparcos-based star list to magnitude 6, star names, constellation
  figures and names, the Messier list and the bright deep-sky objects),
  [Stellarium](https://github.com/Stellarium/stellarium)'s "modern" sky
  culture (the constellation pictures, copied into
  `public/tools/irl/data/sky-pointer/art/` by IAU abbreviation, with the
  three stars each is pinned by, and the IAU boundaries as 781 edges on the
  B1875 equator) and NOAA's WMM2025 coefficient file, cached in
  `.sky-cache/`.
- `src/worker.mjs` proxies CelesTrak's element sets under `/api/sky/tle`
  with a six-hour shared edge cache, so the whole site fetches each set a
  few times a day however many phones are pointed at the sky. Elements are
  also kept in the browser for six hours, so a second look costs nothing.

The honest limits: no atmospheric refraction, so anything right on the
horizon really sits about half a degree higher than drawn; the planet
positions are good to an arcminute or two, which is far finer than a phone
can point; and the satellite list is the bright hundred, not the thousands
of Starlinks. Phone orientation is only as good as the phone's compass —
expect a few degrees, and use the alignment nudge. An iPhone's compass
heading and Safari's orientation angles only line up while the phone is
within 60° of flat, face up (raised, the heading stops tracking the top
edge, and what it does past vertical is undocumented), so the page samples
the fix while the phone is flat and holds it for as long as the phone is
raised; point the phone at the ground for a moment now and then and it
re-calibrates. The constellation pictures are placed as Stellarium places
them: exactly on the three stars that pin each one and closely, not exactly,
on the rest; and they need WebGL, without which the page draws the sky
without them and says so.

## 🧶 Cat Sweater Pattern

Not a game either: a sewing pattern drafted to your cat. Three measurements
in — neck, chest, back length — and out comes a two-piece sweater or a
step-in vest harness as printable pattern pieces at true size, with the
garment tried on a 3D cat in the fabric print and colours you choose, and
the sewing steps for it.

**Try it: [peligaming.com/tools/irl/cat-sweater](https://peligaming.com/tools/irl/cat-sweater)**

- **Measure the cat.** Neck girth, chest girth and back length are
  required; the front-leg girth, collar-to-leg distance, chest width between
  the legs, belly length, waist and head girth are estimated from them in
  the proportions of an ordinary cat until you measure them. Hover a
  measurement and a tape is drawn on the 3D cat where it goes. Presets from
  kitten to Maine Coon, centimetres or inches, and a sanity check that the
  neck and chest are not swapped.
- **The sweater.** A back piece and a belly piece, cut on the fold, joined
  at side seams with the leg holes notched out of both; the belly piece
  stops before the belly so the cat can pee. A pull-over, or a back that
  opens along the spine with velcro for a cat who will not have things put
  over its head. A ribbed collar band, a turned hem or a bound edge at the
  neck; ribbed leg cuffs and a ribbed hem band to taste. Stretch knit, rib
  knit or woven, each with its own ease (a knit is cut smaller than the cat
  and hugs; a woven is cut bigger) and seam allowance, both overridable.
  A fit check says whether a pull-over's neck will pass the head, with the
  band's stretch counted.
- **The harness.** A lined step-in vest: lay it open on the floor, the cat
  steps in, close the velcro along the spine. A D-ring tab is marked on the
  upper back half; the shopping list has the webbing, ring and hook-and-loop
  lengths. Woven by default, since a harness should not give.
- **The pattern.** Every piece with its cutting line and stitch line, fold
  and grainline, notches at the leg holes and the ends of the seams, labels,
  and the few sizes worth checking against the cat. Pan and zoom on screen;
  print tiled over A4 or Letter pages with a lettered frame, a cover page
  with a 5 cm and a 2 in test square, the tile map, the cat's measurements
  and the cutting list; or download the lot as one SVG in millimetres.
- **On the cat.** The cat is built from the same girth profile the pattern
  is drafted on, so the garment is the pattern's own pieces wrapped round
  it, leg holes and hems and all. Pick a print — stripes, Fair Isle,
  argyle, plaid, hearts, fish, paw prints and more — and three colours; a
  knit texture; the cat's coat (orange or brown or grey tabby, black, white,
  tuxedo, calico, tortie, Siamese, cream) and eyes. Orbit, or pick a view,
  including from below to see the belly piece.
- **Sew it.** The pieces and what to cut, fabric to buy, notions, the fit
  notes, numbered sewing steps for the garment as configured, and the
  measuring guide. Share links reproduce everything.

### How it's built

- `public/tools/irl/cat-sweater.html` is the app, vanilla JS and SVG with
  three.js (r128, from cdnjs) for the cat. Its `<script id="sweater-engine">`
  block is the drafting, pure geometry: the cat is a tube whose cross-sections
  are ellipses a little deeper than wide, the girth blending from the neck
  through the chest (just behind the front legs) to the waist; the garment is
  that tube with the ease applied. The pieces are regions of its surface in
  (station along the body, fraction round the ring) coordinates — the
  neckline is the collar ring, which sits at an angle because the neck rises
  from the body, the leg holes are discs centred on the side seam, and the
  seam is placed so the belly piece between the holes is the chest width.
  Each region is flattened by triangulation development, the sheet-metal
  method: a grid of rays and rings is laid out flat triangle by triangle
  with the true 3D lengths of its edges, the fold kept straight, so every
  width is right and the side seam — one curve on the body — comes out the
  same length on both pieces. Corners are rounded, the seam allowance is
  offset (round at convex corners, mitred at concave ones, any fold-back
  at a tight notch cut out), notches and marks placed.
- The 3D garment is the same (station, fraction) outlines clipped onto a
  grid of the body surface cell by cell, so its edges are the pattern's own
  curves; the fabric print, the ribbing and the coat are canvas textures
  drawn in the page.
- `npm run check:cat-sweater` (`scripts/check-cat-sweater.mjs`) runs the
  engine under Node over every preset, garment, closure and fabric and
  checks what a pattern has to have: simple polygons, the side seam equal on
  both pieces, the leg-hole notches meeting and going round the leg with its
  ease, the neck opening the length of the collar line on the body, the fold
  the back length, every flattened edge within a few per cent of its length
  on the body, and the fit check catching a neck that cannot pass the head.

The honest limits: a cat is not a tube, so the pattern is as good as the
ease and the stretch of the fabric make it — the chest front is doubly
curved and a few millimetres of that are eased into the belly piece's leg
notches. The 3D cat is a cartoon in the right proportions, not your cat.
And a determined cat can back out of any harness: it is for supervised
walks, with the two-finger fit checked each time.

## 🚁 Gyro Courier

A flight simulator, and a courier game: a single-seat open-frame
gyrocopter — the engine behind the seat pushing, a free-wheeling two-blade
rotor overhead doing the lifting — over Chattanooga, Tennessee, around Lovell
Field (KCHA), with deliveries from the city's businesses to other businesses
and to its houses. There is no street traffic, so the streets are where you
land.

**Try it: [peligaming.com/tools/irl/gyro-courier](https://peligaming.com/tools/irl/gyro-courier)**

- **The machine.** A Bensen-class single-seater scaled toward today's 7-metre
  rotors: 258 kg with the pilot, a 7.2 m teetering rotor on a tall mast, a
  65 hp two-stroke high on its bed behind the seat swinging a 1.65 m
  fixed-pitch pusher prop (the thrust line sits 0.36 m above the CG, as on
  today's machines, and the stabilizer carries enough negative incidence in
  the propwash to balance it, so power does not pitch the nose), a stabilizer
  and a rudder in the propwash, tricycle gear with a steerable nosewheel on
  fat tyres and long legs (the streets are its runway), a tail wheel, a
  prerotator and a rotor brake. There is no collective: the blades are
  fixed-pitch, and tilting the head with the stick is the only rotor control
  there is. The airframe is drawn as what it is: a keel and a mast of welded
  tube, a boom that rises from the keel's end behind the engine to the tail
  (so the tail clears the ground in a flare — the tail wheel under the
  boom's end touches at 17° nose-up, the propeller's arc would at 28°), with
  the braces, the engine bed, the seat frame, the nose fork and the sprung
  main-gear bars all meeting at their joints. It cruises at 50–60 kt on
  about 30 kW, climbs at 600 ft/min at full power, glides engine-off at
  1,200 ft/min (an L/D of about 4), takes off in under 200 m from a 200 rpm
  prerotation, and descends vertically at 2,100 ft/min with no airspeed at
  all, the rotor still at 380 rpm — which is what the real ones do.
- **The flight model.** The rotor is not a lift coefficient. Both blades of
  the teetering rotor are followed around the azimuth in the time domain,
  each sliced into blade elements whose lift and drag come from the local
  inflow angle (an airfoil model valid at every angle, forward and reversed
  flow alike, with stall), so autorotation — the inboard sections driving,
  the outboard dragging, the rotor speed settling where the torques balance —
  is emergent, as are blowback, retreating-blade stall, the rotor speeding up
  under g and slowing when unloaded, and the vertical descent. The teeter
  angle obeys the flap equation with its centrifugal stiffness and the
  gyroscopic term from the airframe's rates, so the disc follows the head with
  the real lag and the real damping and the cross-coupling that goes with it;
  the induced flow comes from momentum theory with Leishman's vortex-ring fit
  and a first-order lag, cut near the ground by the wake's image
  (Cheeseman–Bennett ground effect, by the hub's height, which the forward
  speed sweeps away — so the cushion is there in a vertical flare and gone in
  the cruise); the teeter stops are modelled, and a rotor flapped onto them
  in flight puts the blades into the tail and the propeller. The airframe is
  a six-degree-of-freedom rigid body with the propeller as a thrust-and-torque
  map against advance ratio, the engine as a torque curve with an idle
  governor and a starter, the tail surfaces as finite plates in the
  slipstream, tyres as bristles that hold still until they slide, and a
  surface-layer wind with gusts. Everything integrates at 360 Hz. A **flight
  assist** (on by default; off in the settings) damps the head and holds
  attitude while the stick is centred, because a phone's self-centring stick
  cannot be a hand on a real gyro's; the aerodynamics are the same either
  way, and the bare machine departs hands-off in ten to twenty seconds, as
  it should.
- **What breaks.** There is no cut to a crash screen: the physics carries
  on, and what touches too hard breaks. The wheels, the bottom of the
  propeller's arc, the rim of the rotor disc and a dozen hard points on the
  frame (the keel, the boom, the nose, the mast, the head, the engine, the
  seat, the tyres' sides, the tail surfaces) are all contacts against the
  ground, the forest canopy (soft, and it catches), the river (soft, and a
  gyro sinks) and the buildings (their footprints and roofs — you can land on
  a roof), so a wreck tumbles, slides and comes to rest on whatever it ends
  up on. A leg that takes more than 3 m/s folds and puts the frame on the
  street; the propeller's arc touching anything with the engine turning
  shatters it and the engine is done; a turning blade in the ground is
  stopped by the ground (the torque wrenches the airframe round) and bends
  back beyond the break, lifting nothing; a tail that hits breaks the boom at
  its root and takes the stabilizer and rudder with it; the rotor head coming
  down on something folds the mast; an engine on its back or under water
  quits. Each failure changes the machine from then on, in the model and in
  the drawing — legs fold up under the frame, the tail droops, the mast leans
  over with the bent blades hanging off it, the prop is stubs — and the
  crash card waits for the wreck to stop before it tells the whole story in
  order.
- **The controls.** Two touch sticks in a static panel: the right one the
  cyclic (self-centring, with an expo curve), the left one throttle up and
  down (it stays where you leave it) and rudder sideways (it centres). Between
  them a row of bat-handle toggle switches, up for on, each with its lamp:
  ENGINE, PREROT (it drops out by itself at liftoff), BRAKE (set whenever you
  start on the ground; Space holds the brakes from the keyboard) and ROTOR
  BRAKE (it only engages on the ground); three trim wheels, ribbed drums
  beside the axis each trims — pitch down the side of the cyclic (roll it
  down for nose up), roll under it, rudder under the throttle — rolled by
  dragging or scrolling, clicked a notch by tapping an end, zeroed by a
  double-tap; and buttons for trim (the stick's current position becomes its
  new centre, in one go), the view, the map and a reset. Everything has a
  key.
- **Looking around.** Drag the view, or let the phone's orientation sensors
  turn your head: hold the phone up and turn, and the cockpit view turns with
  it, relative to the aircraft (a tap recentres). Scroll or pinch to zoom:
  the cockpit narrows its field of view (and the drag gets finer with it),
  the chase camera comes closer; `-`, `=` and `0` do the same from the
  keyboard. The aircraft's shadow is the sun's: a shadow map framed tightly
  on the machine and following it, so the frame, the blades and the wheels
  fall on the street, the grass and the buildings as the sun has them (and
  sweep over the pilot); the low detail setting keeps a soft blob instead.
  The cockpit view looks out over a small nose fairing with a real
  instrument panel in it — airspeed, altimeter, rotor and engine tachometers
  and a slip ball, needles driven by the model — so the view is anchored to
  the machine; the chase view orbits it.
- **The world.** 29 × 23 km around the airport — downtown, the river's bends,
  Lookout and Signal Mountains, the suburbs out to Collegedale and Hixson —
  on USGS terrain, dressed in USDA's aerial photography (NAIP, public
  domain: the whole box at 7 m a pixel, downtown to the airport at 3 m) with
  OpenStreetMap's 38,000 streets as draped ribbons on top (centre lines on
  the bigger ones, bridges on their decks), 84,000 buildings extruded to
  their tagged or typical heights, forests and parks and farmland planted
  with trees from the land cover, the river with a glint on it, and KCHA
  with both runways marked and numbered, its taxiways, aprons and a
  windsock. The forest canopy and the buildings are solid; the river is wet.
  The photography is a 7 MB download, so the low detail setting (and a
  "Ground" setting) falls back to the land cover painted in flat colours.
- **Deliveries.** The job board offers runs from 2,300 named businesses to
  other businesses or to 7,400 houses, each with the street point nearest its
  door; land within 80 m of it, stop, wait three seconds, and fly on. Pay by
  distance with a bonus for pace; a log of deliveries, earnings, crashes and
  flight time kept in your browser.
- **Instruments.** Airspeed, ground speed, vertical speed, altitude above
  ground and sea level, a heading tape with the delivery's bearing, the rotor
  gauge with its green arc (300–430 rpm), engine rpm, throttle, g, slip ball,
  wind, warnings (low rotor, unloaded, overspeed, sink rate), a minimap, and
  the map with the offers drawn on it.

### How it's built

- `public/tools/irl/gyro-courier.html` is the app: vanilla JS and three.js
  (vendored at `public/tools/irl/lib/`), no build step. Its
  `<script id="gyro-engine">` block is the flight model, pure maths with no
  DOM, which is why `npm run check:gyro` (`scripts/check-gyro.mjs`) can fly
  it under Node: a test pilot prerotates, takes off, trims level flight at
  four speeds, glides engine-off, descends vertically, pushes over, lets go
  of the stick with and without the assist, and lands, and forty-odd checks
  hold the numbers to the published ranges for machines of this class; then
  it wrecks the machine five ways (a drop, an over-flare, a banked
  touchdown, a ditching, a wall) and checks what breaks, what does not, and
  that the wreck comes to rest.
- The terrain is a geometry clipmap: seven nested rings of one fixed grid
  around the camera, their heights read in the vertex shader from a float
  texture of the same 14 m grid the physics stands on, the land cover read in
  the fragment shader from a class texture and blended at the cell edges,
  the aircraft's shadow sampled from the sun's shadow map (the terrain and
  the street ribbons do it in their own shaders, the lit materials through
  three.js), and the aerial imagery from two mipmapped, anisotropically
  filtered textures (the city layer blended in over a margin inside its
  edge), with
  a little of the fine procedural grain kept on top so the ground is not
  flat right under the wheels. The procedural noise and the road markings
  are drawn with their screen-space footprint in hand (`fwidth`), so each
  octave fades out and the dashes dissolve into a half-tone before they
  could shimmer; the renderer multisamples at medium and high detail.
  Streets and buildings are built into 2 km tiles as the aircraft moves, the
  trees are two instanced meshes re-scattered from the land cover around the
  camera.
- `npm run data:gyro` (`scripts/fetch-gyro-courier.mjs`) builds
  `public/tools/irl/data/gyro-courier/` from the AWS Terrain Tiles (Mapzen
  Terrarium PNGs; in the US, USGS 3DEP) at zoom 14 averaged onto the 14 m
  grid, and from OpenStreetMap through the Overpass API (the French mirror
  first): the heights as Paeth-predicted residual planes, gzipped
  (`height.bin`); the land cover rasterised from the landuse, natural,
  leisure, water, aeroway and parking polygons with every road, railway and
  apron painted in (`cover.bin`); the streets and footprints as per-polyline
  deltas in half metres (`world.bin`), footprints simplified with
  Douglas–Peucker; and `world.json` with the index, the airport, the
  bridges with their deck heights, and every business and sampled house with
  the nearest landable street point. The aerial imagery (`imagery-*.jpg`)
  comes from the USGS National Map's NAIP image service, asked for in plain
  latitude/longitude with pixels square in degrees so it lands on the game's
  grid exactly (the service widens any box that is not, which the script
  checks against the extent it reports back), in eight chunks the page
  composites; `npm run data:gyro -- --imagery` refreshes just those.
  Downloads are cached in `.gyro-cache/`. © OpenStreetMap contributors,
  ODbL; terrain and imagery US government work, public domain.

The honest limits: a single rigid teetering rotor with ten blade elements
and uniform-plus-linear inflow, no blade lag or torsion, a ground effect
from the classic hover formula rather than the wake itself, no rotor wake on
the tail; the damage is a handful of switches (a leg is whole or folded, a
boom whole or broken) rather than a crumpling structure, and nothing comes
off the airframe; the buildings are boxes at typical heights where
OSM has none, and their collision is their footprint and flat roof; the trees are placed by hash, not by survey; the land cover
is 7 m cells, so a narrow street through a forest is a narrow landing; and
the aerial photography is 3 m a pixel at best, flown on another day than
OSM was surveyed (and in two seasons across one seam), so up close it is a
soft, lit-from-elsewhere ground under the sharp streets and buildings.

## 🧟 Save Editor (Azeroth Survivors)

[Azeroth Survivors](https://wow.aethus.pl) is a fan-made survivors-style
roguelike set in vanilla Azeroth, played in the browser (it needs WebGPU) or
as a desktop build: pick a class, a race and a zone, and stay alive while
your spells fire on their own. All of its progress is one save the game can
export and import, and this is an unofficial editor for that save.

**Try it: [peligaming.com/tools/azeroth-survivors/save-editor](https://peligaming.com/tools/azeroth-survivors/save-editor)**

- **Open a save.** Export it from the game (Options → Saves → Export Save),
  then open or drop the `.sav` on the page, or paste its text. The page
  unseals it, checks its signature, and says whether the file has been
  touched since the game wrote it. A desktop build's hourly `Backup ….sav`
  files and already-decrypted text open the same way. Nothing leaves the
  browser.
- **Heroes & Talents.** Per class: talent experience (set the XP, or the
  number of talent points it buys, up to all 51) and the current build; the
  furthest zone open, which zones are beaten and the highest heroic tier
  beaten in each; marks, weapon glow, race and appearance; and the
  last-picked hero's name and difficulty.
- **Gear & Stars.** The class's armory as a grid of slot by rarity, every
  piece named as the game names it (Lightforge Breastplate, Helm of Wrath,
  Sulfuras, Hand of Ragnaros), ticked into the collection and starred 0–5;
  collect-all and star-all for the class.
- **Perks & Account.** Companion perks by rank, perk resets, which
  companions follow you, the lifetime statistics the count achievements
  are earned from, and a summary.
- **Achievements.** Every achievement the editor knows, with its
  description and its point value where that could be recovered, ticked on
  or off; earned timestamps are written for you, and a key the editor does
  not know can be added by hand.
- **Raw.** The decrypted save as the game's own `key|field|field` lines,
  editable; the other tabs re-read it. Lines the editor does not model are
  carried through untouched.
- **Save.** Download a sealed `.sav` named the way the game names its
  exports, copy the sealed text, or download the decrypted text. Import in
  the game: Options → Saves → Import Save. An import replaces the game's
  progress, so keep the original export.

### How it's built

- `public/tools/azeroth-survivors/save-editor.html` is one page of vanilla
  JS. Its `<script id="save-engine">` block is everything that is not UI:
  the sealing, the game's data tables and the save model.
- **The seal.** A `.sav` is `RSE1:` followed by base64 of a 16-byte nonce,
  the ciphertext and a 20-byte tag. The plaintext is XORed with a keystream
  of 20-byte blocks, block *i* being HMAC-SHA1(key, `"ks"` ‖ nonce ‖ *i* as
  a little-endian u64), and the tag is HMAC-SHA1(key, `"tag"` ‖ nonce ‖
  ciphertext); the key is a 42-byte constant recovered from the game's
  build. SHA-1 and HMAC are implemented in the page, about sixty lines, so
  the sealing is synchronous and the page works opened from a local file as
  well as over https. The nonce is random per export, so two exports of the
  same progress differ and decode alike.
- **The save** is line based, `key|field|field…`, class-keyed where it
  applies (WoW's class ids). The model keeps the lines in the order the game
  writes them and inserts a new line where the game would, so a save that
  passes through untouched comes back byte for byte and lines the editor
  does not know survive an edit. Item ids decode as 100000 + class·1000 +
  slot·100 + tier·10, which is how the gear grid names every piece from a
  class's set names and its armor type's nouns.
- `npm run check:save-editor` runs the engine block in Node: SHA-1 and
  HMAC-SHA1 against the FIPS 180-1 and RFC 2202 test vectors, seal and
  unseal round trips with tampering caught by the tag, the talent XP table,
  the item id codec, the model's edits (canonical line order, byte-for-byte
  round trip of an untouched save, each accessor's invariants) and the data
  tables for duplicate keys.

## Other tools

| Game | Tool | What it does |
| --- | --- | --- |
| Azeroth Survivors | Save Editor | Unseal an exported save, edit heroes, talents, zones and heroic tiers, the gear collection and its stars, perks, statistics and achievements, and seal it again for import — all in the browser |
| WoW Forever | World Map | Azeroth at every scale from the game's own art: biomes for the zone-bound item effects, a levelling overlay that colours every subzone grey to red against your level, flight masters with times and a planner, boats and zeppelins with timetables, banks and auctioneers |
| WoW Forever | Profession Catalogue | A levelling route from your skill with the recipes you have: what to make over which stretch, how many crafts, a shopping list at your prices, the tools to make, what to learn from which trainer and the plans worth finding; under it every recipe with the skill at which it turns orange, yellow, green and grey and the chance of a point, Working Overtime counted in or out |
| RuneScape | Sand Table | Boss & raid rehearsals: the briefing, the kit, and the fight rebuilt tile by tile in 3D with a drill mode |
| RuneScape | Sand Table | Boss and raid rehearsals: the briefing checked against your hiscores, the kit slot by slot, and the fight rebuilt tile by tile in 3D with a tick clock — then a drill that grades your prayers and footwork |
| RuneScape | Job Board | Skilling work priced by the Grand Exchange: a notice board of jobs that pay right now (or the cheapest xp in a skill), each lifting into a contract to buy, work and sell; plus a Market Board of weekly going rates with standing orders priced to fill within a day, a Commodities grid of the goods everyone trades with a GEB (Grand Exchange Basket) on every family, and an econ primer |
| RuneScape | Gielinor Crafting Web | Every craftable item as an explorable 3D recipe web, with per-skill xp lenses |
| RuneScape | Minimap Loupe | A RuneLite plugin: a magnified circle of the minimap under the cursor |
| RuneScape | Lingo Cheat Sheet | OSRS Spanish for English speakers: a searchable phrasebook of neutral international Spanish for trading, bossing, the wildy, skilling and clan chat, the game's Spanglish verbs, chat shorthand, and the regional slang that tells you where a player is from; click a phrase to copy it, or flip to chat spelling |
| Fortnite | Tactical Terrain | The island in 3D — sightlines, dead ground, cover |
| Skyrim | Enchanting Simulator | Max-enchant loadout planner |
| Skyrim | Alchemy Lab | Best-value potions from your ingredient stock |
| IRL | Gyro Courier | Fly an ultralight gyrocopter over Chattanooga with a blade-element rotor model, and run deliveries from businesses to houses, landing on the streets |
| IRL | Sky Pointer | Point your phone at the night sky: the stars, constellations and their pictures, planets, Moon, deep-sky objects and satellites in that direction, with a finder for anything you search; or set a place and time and pan by hand |

### RuneScape data plumbing

Both economy tools draw from one canonical recipe dataset and one shared edge
cache:

- `scripts/fetch-recipes.mjs` pulls every `{{Infobox Recipe}}` from the
  [OSRS Wiki's Bucket API](https://oldschool.runescape.wiki/w/RuneScape:Bucket)
  — materials, facilities, tools, real tick counts, and xp per action — and
  writes `tools-src/runescape/recipes.json` (the Job Board's recipe graph)
  while also joining xp onto the Crafting Web's embedded data. Run it after
  game updates, then `npm run build:tools` and commit all three files.
- `src/worker.mjs` proxies the wiki price API **and** Jagex's public OSRS
  hiscores under `/api/osrs/*`, so every visitor shares one polite edge cache
  and requests carry a descriptive User-Agent (the hiscores send no CORS
  headers, so the proxy is the only browser route in). No sign-in anywhere —
  hiscores lookups are per-name and public. Finished daily blocks
  (`/24h?timestamp=`) never change, so the proxy holds each for a week.

### The Job Board

The board prices resource-processing work off the exchange itself: buy the
inputs, do the skilling, sell the product. It looks like the thing it is
named after — a parchment ledger pinned to a wooden board, one row per job:
the job in the game's own words ("Smith Cannonball"), what it needs as green
or red chips ("Smithing 35", "Dwarf Cannon"), what the batch pays, and the
four numbers a trainee compares — **xp/hr**, **gp/hr**, **gp per xp** and
**afk**, the stretch the game works on its own between your inputs. Click
any column head to re-rank. Pick **All professions** or tick the ones you
train — Smithing, Crafting, Fletching, Cooking, Herblore, Magic — and the
ledger keeps only work that pays xp in them, reading xp/hr and gp/xp
against that xp; work that costs gp but pays xp stays on the board (red)
unless "Paying only" is ticked. Tap a row and it lifts into a contract: the
requirement checklist, a batch control, the plan as BUY / WORK / SELL lines
with clocks, the facts, and at most one warning. "Start now" prices every
leg off the freshest tape (insta-buy the inputs, insta-sell the product);
"Full margin" quotes at the week's going rates for the whole margin with
about a day's wait per leg. The player's sheet (levels, members, the quests
that gate today's jobs, a RuneScape name to pull levels off the hiscores)
folds into a one-line character strip above the board, and a blank sheet
shows the whole board faded where it is out of reach rather than an empty
wall. Facilities and tools ("Furnace", "Ammo mould") are reminders, not
gates: the game doesn't track whether you own a chisel, and neither does
the board. Every recipe comes from the wiki's own data (real tick counts, xp
per action); the afk read comes from how the game takes the work — a Make-X
runs a whole inventory, a standard-spellbook cast or a grimy herb takes a
click each, a Lunar production spell runs through the inventory on one
cast — with stackable materials taking one slot for the trip. Alch jobs
price the runes off the exchange and pay the spell's fixed coin value with
no sell leg and no tax.

### The Market Board's day model

The desk reads the week, not the minute. Every row's headline is the week's
volume-weighted going rate over the last seven complete UTC days, from the
wiki's bulk daily endpoint (seven cacheable requests for the whole exchange),
with the trend, the week's range, a typical day's after-tax spread, and the
gp the book moves a day (units × rate, the board's rank) beside it. Every
column takes a min and a max — typed or dragged — with presets for the usual
screens. Tap an item and the desk fetches its hourly tape for the last fortnight
and prices two standing orders off it: for each of the last seven days, the
cheapest price at which a standing buy could have filled your quantity (the
day's hours sorted from the cheapest insta-sell average upward, accumulating
half of each hour's flow as yours), and the dearest at which a standing sell
could have; the orders are the prices that would have filled on all but one
of those days (or every day, or all but two). Each order is read against
the week's going rate as a percentage; a chart draws both lines across the
week, with the going rate between them, so you can see the cycle touch them;
an hour-of-day profile says
when the dips and peaks usually land, and a holdout check fits the same rule
to the week before and reports how often it held on the week after.

The pure model lives in `tools-src/runescape/day-model.js`;
`npm run check:model [itemId] [qty]` prints its read on one item against the
live API. `npm run data:snapshot` re-bakes the offline snapshot with the
week's daily rows.

### The Commodities tab and its GEBs

The goods everyone trades — ores, bars, logs, planks, hides, fish, herbs,
runes and ammo — laid out as material families by processing stage (raw,
refined, product), with a **GEB** on every family, every stage and the whole
grid. A GEB, a Grand Exchange Basket, is a fixed load of goods priced at each
day's volume-weighted going rate and set to 100 where the window starts, so
104 reads "the same load costs 4% more than it did". *By flow* weights each
good by the units it trades on a typical day, fixed for the window so a
riser can't vote itself heavier: the basket is the cost of a typical day's
flow through that family. *Equal* is the geometric mean of every good's
move: what the typical good is doing. Both are chain-linked day by day over
whichever goods have a price on both days, so a thin day or a young book
shifts the level by its own move and never by its absence; a price is
carried across a gap of up to seven days.

The week the board already holds draws the grid at once; a year of daily
history per good streams in behind it (one wiki `timeseries` request each,
six at a time, only while the tab is open, cached a quarter hour at the
edge) and fills in the chart, the moves and the flags. The chart draws every
basket on one axis, rebased to 100, with Wednesday game updates marked, a
crosshair that reads every line at a date, and a table twin. Each good's row
carries its going rate, its move across the window, that move less its
family's ("vs family"), a sparkline, and a ⚑ when today's price or volume
sits more than two standard deviations from its last ninety days. A
**Linked pairs** table prices the recipes that tie goods together — logs to
planks with the sawmill's fee, ore and coal to bars, a steel bar to four
cannonballs, hides to leather, raw fish to cooked, grimy herbs to clean to
potions — as what one action makes over what it costs, against the ratio's
usual band: a ratio well outside it is either a job just opened on the Job
Board or a market that has changed shape.

The curated grid and pairs live in `tools-src/runescape/baskets.js`, the
maths in `tools-src/runescape/basket-model.js`, and
`npm run check:baskets [family] [days]` reads one family's GEB live.

## Repository structure

```
peligaming/
  wrangler.jsonc          Cloudflare Worker config (static assets only)
  public/                 Everything in here is served as-is
    index.html            The tools index and each game's page (renders from tools.js)
    tools.js              Tool manifest — edit when adding a tool
    tools/<game>/         One folder per game (irl/ for the game outside); standalone tool HTML + data
    thumbs/<game>/        Each tool's screenshot for its game page, captured by `npm run thumbs`
    plugins/<name>/       Built game-client plugins, served for download
  tools-src/              React (.jsx) tool sources, bundled by build:tools
  runelite/<name>/        RuneLite plugin sources (Java/Gradle), built by build:plugin
  scripts/                Data pipelines and the tool bundler
```

Deploys are zero-build: `public/` is served verbatim and built tool HTML is
committed. The only build step is local, when a React tool changes.

### Adding a tool

1. Get the tool file in place:
   - **Plain HTML tool**: save it as `public/tools/<game>/<tool-name>.html`.
   - **React/JSX tool**: save the source under `tools-src/<game>/`, add an
     entry to the `TOOLS` list in `scripts/build-tools.mjs`, then run
     `npm install` (first time) and `npm run build:tools`. Commit both the
     source and the built HTML.
2. Add an entry to that game's `tools` array in `public/tools.js`. A card can
   carry a `badge` (a short label beside the title) and an `action` (the call
   to action, `open` by default) — a download page uses both.
3. Give it a thumbnail: set `thumb: "thumbs/<game>/<tool-name>.jpg"` on the
   entry and run `npm run thumbs -- <tool-name>`, which opens the tool in
   headless Chromium (Playwright) and writes a 640×400 screenshot there. A
   tool that looks better opened somewhere particular gets a hash, a wait or
   a click in the `SETUP` table at the top of `scripts/capture-thumbs.mjs`.
   Without a `thumb` the game page shows the game's icon in its place.

### Game pages

Every game has a page of its own at `peligaming.com/<slug>` —
[/wow](https://peligaming.com/wow), [/runescape](https://peligaming.com/runescape),
[/fortnite](https://peligaming.com/fortnite) and so on — that lists only its
tools, one to a row with the thumbnail beside the full description, and links
back to the index and across to the other games. On the index each game's
heading links to its page. The slug is the game's `slug` in `public/tools.js`;
its `aliases` (`/wow-forever`, `/osrs`), any capitalisation and a trailing
slash all redirect to it, so each game has one address to share.

The worker imports `public/tools.js` (a plain script that sets
`globalThis.PELIGAMING`), so a game added there gets its page with nothing
else to change. For a slug it serves `index.html`, which reads the slug from
its address and draws that game, and rewrites the page's title and
descriptions on the way out — "WoW Forever tools — peligaming", and a
description naming the tools — with the first tool's thumbnail as the
`og:image`, so a link pasted into a chat app previews as that game. A slug
must not be the name of a top-level file or folder in `public/`.

### Adding a client plugin

A game-client plugin isn't a page, so it takes a third step: the source lives
in its own directory (`runelite/<name>/` for RuneLite), a build script puts
the built artifact and its `release.json` under `public/plugins/<name>/`, and
a page under `public/tools/<game>/` carries the download and the install
instructions. `runelite/minimap-loupe/` and `scripts/build-plugin.mjs` are the
worked example.

### Local preview

```sh
npx wrangler dev          # exact Cloudflare behavior, includes 404 handling
# or
python3 -m http.server -d public
```

The game pages (`/wow` and the rest) come from the worker, so only `wrangler
dev` serves them; the plain file server has the index and the tools.

### Deploy

```sh
npx wrangler deploy
```

Serves at `peligaming.com`. The worker is also attached to
`www.peligaming.com` and to the site's old home, `gaming.peliglot.com`, and
answers both with a permanent redirect to the same path on `peligaming.com`,
so old links keep working. All three are Cloudflare custom domains, declared
in the `routes` block of `wrangler.jsonc`: `wrangler deploy` creates their
DNS records and certificates itself. If one of the hostnames already has a
DNS record, an interactive deploy asks before replacing it, and a
non-interactive one (CI, a piped shell) replaces it without asking, so check
the zone first when that matters. On a fresh account, drop the
`routes` block and the site serves at
`peligaming.<your-subdomain>.workers.dev` instead.

## Licensing & attribution

Several kinds of things live here under different terms — see
[LICENSE](LICENSE) for the full text:

- **Code** (the tools, scripts, worker and site chrome) is **MIT**.
- **Game data** derived from the
  [Old School RuneScape Wiki](https://oldschool.runescape.wiki)
  (`naval.json`, `navcells.png`, the Sand Table's `wiki.json`) is
  **[CC BY-NC-SA 3.0](https://creativecommons.org/licenses/by-nc-sa/3.0/)**,
  the same license as the wiki content it comes from.
- **Game imagery** (`map.jpg`, rendered from the game's world map; the Sand
  Table's item icons and monster portraits) is the
  intellectual property of Jagex Limited, used non-commercially under
  [Jagex's Fan Content Policy](https://legal.jagex.com/docs/policies/fan-content-policy).
  The World Map's map art and the data derived from the World of Warcraft
  client (`public/tools/wow-forever/data/`) are the intellectual property of
  Blizzard Entertainment, used non-commercially as fan content. The Save
  Editor's tables name the Warcraft classes, sets, items, zones and bosses
  as the fan game Azeroth Survivors uses them; those names are Blizzard's,
  and the game itself is its author's, unaffiliated with this site.
  Material relating to other games belongs to their respective owners.
- **Sky data** (`public/tools/irl/data/sky-pointer/sky.json`) is built from
  [d3-celestial](https://github.com/ofrohn/d3-celestial)'s data files,
  © 2015 Olaf Frohn, **BSD-3-Clause** (the notice travels inside the file),
  plus NOAA's public-domain WMM2025 coefficients. The constellation pictures
  (`public/tools/irl/data/sky-pointer/art/`) are
  [Stellarium](https://stellarium.org)'s, under the
  [**Free Art License 1.3**](https://artlibre.org/licence/lal/en/) (the
  notice travels in that folder's `LICENSE.txt`); the stars that pin them and
  the IAU boundary edges come from Stellarium's sky culture data,
  **CC BY-SA 4.0**.
- **Vanilla server values** in the WoW Forever data (the positions of
  vanilla NPCs and the mob and quest levels on the World Map; in the
  Profession Catalogue the vanilla
  trainers' levels, fees and titles and which tools vendors sold) are
  derived from the
  [CMaNGOS classic-db](https://github.com/cmangos/classic-db), **GPLv3**,
  and stay under it.

> Created using intellectual property belonging to Jagex Limited under the
> terms of Jagex's Fan Content Policy. This content is not endorsed by or
> affiliated with Jagex.
