// ---------------------------------------------------------------------------
// peligaming tool manifest
//
// This file is the single source of truth for the index page. Adding a tool
// is a two-step edit:
//
//   1a. Plain HTML tool (a Claude artifact exported as HTML): drop the file
//       under public/tools/<game>/<name>.html.
//   1b. React/JSX tool: put the .jsx source under tools-src/<game>/, add it
//       to the TOOLS list in scripts/build-tools.mjs, and run
//       `npm run build:tools` (commit the built HTML it writes).
//   2.  Add an entry to the matching game's `tools` array below.
//
// To add a whole new game, add a new object to `games` with a name, an emoji
// icon, an accent color, and a `tools` array.
//
// Entry fields:
//   name        — card title
//   description — one-line card subtitle
//   path        — relative path to the tool page (from the site root)
//   badge       — optional; a short label beside the title (e.g. "RuneLite plugin")
//   action      — optional; the card's call to action, "open" by default
//   placeholder — optional; true marks the card as awaiting real content
// ---------------------------------------------------------------------------

window.PELIGAMING = {
  games: [
    {
      name: "WoW Forever",
      icon: "♾️",
      accent: "#e0b95a",
      tools: [
        {
          name: "World Map",
          description: "Azeroth from the whole world down to a city street, drawn from the game's own map art: every zone's biomes for the new zone-bound item effects (Forest & Grassland, Swamp, Wasteland, Snowy, Mountainous, Haunted, Cavernous, Desert — and which trinkets, seals and runes key off each), a levelling overlay that turns every zone and subzone grey, green, yellow, orange or red against the level you slide or type, puts a "!" over every quest giver with a quest you can pick up (grey ones on request), lists the towns and camps with the most quests for you and the dungeons at your level, every flight master with flight times and fares and a flight planner, the boats, zeppelins and skyships with sailing times and dock waits, and every banker and auctioneer. Searchable, with share links.",
          path: "tools/wow-forever/world-map.html",
        },
        {
          name: "Profession Catalogue",
          description: "Level a profession with a route worked out from the game's own data: set your skill and your goal, and it says what to make over which stretch of skill, how many crafts to expect and how many to be safe, and what to buy for the whole way, cheapest or quickest. The bolts, bars and stones a later step needs are made while making them still gives points, an enchanter's rods are made as the route comes to need them, and what each recipe and rank costs at the trainer, and which trainer teaches it, is listed for the recipes the route uses and no others. Type your realm's prices over the vendor's, tick the plans you own, and see which ones would be worth finding. Underneath, every recipe of all fourteen professions with the skill at which it turns orange, yellow, green and grey and the estimated chance of a point, with the Working Overtime legacy talent counted in or out.",
          path: "tools/wow-forever/profession-catalogue.html",
        },
      ],
    },
    {
      name: "Azeroth Survivors",
      icon: "🧟",
      accent: "#c9963c",
      tools: [
        {
          name: "Save Editor",
          description: "An unofficial editor for the saves of the fan-made survivors-style roguelike set in vanilla Azeroth: open an exported .sav and it is unsealed and its signature checked; edit each class's talent experience and build, zones beaten and heroic tiers, marks, glow and appearance, the whole armory as a grid of slot by rarity with stars, companion perks and companions, lifetime statistics and achievements, or the raw lines; then download it sealed again for import. Everything stays in your browser.",
          path: "tools/azeroth-survivors/save-editor.html",
        },
      ],
    },
    {
      name: "RuneScape",
      icon: "⚔️",
      accent: "#d9a334",
      tools: [
        {
          name: "Sand Table",
          description: "Boss and raid rehearsals: every fight's requirements ticked against your hiscores, what to expect and what to bring (the worn kit and the 28 slots, with a why on the odd items), and the arena rebuilt tile by tile in 3D with a tick clock you scrub — then a drill mode that grades your prayer switches and your footwork. Chambers, Theatre, Tombs, the Hueycoatl, Scurrius, Zulrah, Vorkath, the Inferno and fifty more.",
          path: "tools/runescape/sand-table.html",
        },
        {
          name: "Job Board",
          description: "Skilling work priced by the Grand Exchange: a ledger of jobs for the professions you tick, sortable by xp/hr, gp/hr, gp per xp and how afk the work is, each with a contract to buy, work and sell — plus a Market Board of the week's going rates and standing orders priced to fill within a day, a Commodities grid of the goods everyone trades with a GEB (Grand Exchange Basket) on every family, and an econ primer.",
          path: "tools/runescape/job-board.html",
        },
        {
          name: "Gielinor Crafting Web",
          description: "Every craftable item in OSRS as an explorable 3D web of recipes, with xp lenses that paint each skill's training map.",
          path: "tools/runescape/osrs-crafting-web-3d.html",
        },
        {
          name: "Naval Pathfinder",
          description: "Chart sailing routes between ports, wrecks and shoals — around krakens, fetid waters and icy seas, weighed against what your own hull and keel can take — and plot courier-task silk roads: port loops that keep every task slot earning, priced in gp/h and xp/h.",
          path: "tools/runescape/naval-pathfinder.html",
        },
        {
          name: "Minimap Loupe",
          description: "A RuneLite plugin, not a web tool: put the cursor on the minimap and a small circle of it comes up magnified under the pointer — on the cursor like a glass laid on the map, or parked beside it. Dot clusters become countable without squinting. Download, checksum and install steps on the page.",
          path: "tools/runescape/minimap-loupe.html",
          badge: "RuneLite plugin",
          action: "get it",
        },
        {
          name: "Lingo Cheat Sheet",
          description: "OSRS Spanish for English speakers: a searchable phrasebook of neutral international Spanish for greetings, trading, bossing, the wildy, skilling and clan chat, the game's own Spanglish verbs (dropear, tradear, lurear), chat shorthand, and the regional flavour that tells you where a player is from — click any phrase to copy it, with a chat-spelling toggle for how it is really typed.",
          path: "tools/runescape/lingo-cheat-sheet.html",
        },
      ],
    },
    {
      name: "Fortnite",
      icon: "🪂",
      accent: "#4dd7ff",
      tools: [
        {
          name: "Tactical Terrain",
          description: "The live island in 3D — place an observer to map sightlines and dead ground, probe shots, and read cover before you rotate.",
          path: "tools/fortnite/tactical-map.html",
        },
      ],
    },
    {
      name: "Skyrim",
      icon: "🐉",
      accent: "#8fb4cc",
      tools: [
        {
          name: "Enchanting Simulator",
          description: "Arcane Enchanter loadout planner — max-enchant magnitudes for every slot at 100 Enchanting.",
          path: "tools/skyrim/enchanting-simulator.html",
        },
        {
          name: "Alchemy Lab",
          description: "Brewing planner — the best-value potions and poisons from your ingredient stock, ranked in septims.",
          path: "tools/skyrim/alchemy-lab.html",
        },
      ],
    },
    {
      name: "IRL",
      icon: "🌍",
      accent: "#9fb7ff",
      tools: [
        {
          name: "Gyro Courier",
          description: "Fly a single-seat open-frame gyrocopter over Chattanooga and Lovell Field (KCHA), with a flight model that follows both blades of the teetering rotor around the azimuth — autorotation, blowback, retreating-blade stall, rotor unloading and the vertical descent fall out of the maths — and run deliveries from the city's businesses to its houses, landing on the empty streets. Touch sticks, a phone that looks around when you turn it, cockpit and chase views, real terrain and OpenStreetMap streets and buildings.",
          path: "tools/irl/gyro-courier.html",
        },
        {
          name: "Cat Sweater Pattern",
          description: "Measure your cat — neck, chest and back length, more if you like — and get a sewing pattern drafted to it: a two-piece sweater (pull-over or velcro-backed, ribbed collar, cuffs and hem to taste) or a lined step-in vest harness with a D-ring. The pieces at true size, printed tiled with a test square, and the garment tried on a 3D cat in the fabric print and colours you pick, with the sewing steps.",
          path: "tools/irl/cat-sweater.html",
        },
        {
          name: "Sky Pointer",
          description: "Hold your phone up to the night sky and see what it is pointing at: the stars to magnitude 6 in their real colours, the constellation figures and their pictures, the planets, the Moon with its phase, the Messier objects, and the satellites passing over right now — with a finder arrow to whatever you search for. No phone sensors? Set a place and time and pan and zoom the sky by hand.",
          path: "tools/irl/sky-pointer.html",
        },
      ],
    },
  ],
};
