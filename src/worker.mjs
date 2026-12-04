// peligaming.com worker: serves the static tools, and proxies the OSRS
// data APIs under /api/osrs/* so the whole site shares ONE edge cache —
// fifty open tabs cost the upstream one request per cache window instead of
// fifty — and so requests carry the descriptive User-Agent the wiki asks
// for (browsers can't send one). Jagex's own endpoints (hiscores) send no
// CORS headers at all, so for those the proxy is the only way in.

// the tool manifest, for the game pages (see GAMES below)
import "../public/tools.js";

// The wiki now documents /api/v2/osrs as the primary base (timeseries there
// takes lookback= instead of timestep=); v1 still serves and the clients
// speak v1, so migrate here — behind this one seam — when v1 sunsets.
const UPSTREAM = "https://prices.runescape.wiki/api/v1/osrs";
// The official in-game guide prices, mirrored daily by the wiki as one bulk
// JSON module — a different upstream and cadence than the real-time API.
const OFFICIAL = "https://oldschool.runescape.wiki/w/Module:GEPrices/data.json?action=raw";
// Jagex's public hiscores (per-player level and xp by skill; no auth exists).
const HISCORES = "https://secure.runescape.com/m=hiscore_oldschool/index_lite.json";
const UA = "job-board edge proxy @ peligaming.com (shared cache for all site visitors)";

// per-endpoint edge-cache TTLs (seconds), matched to how often the data moves
const ENDPOINTS = new Map([
  ["latest", 60],
  ["5m", 300],
  ["1h", 900],
  ["24h", 300],   // daily OHLC block; short default covers today's still-filling
                   // day — a *complete* past day gets a long TTL below instead.
                   // Undocumented: works on both v1 and v2 but isn't on the
                   // wiki's published endpoint list, so it could move/vanish.
  ["volumes", 3600],
  ["mapping", 86400],
  ["timeseries", 900],
  ["official", 21600], // the guide price updates roughly daily
  ["hiscores", 600],   // levels move slowly; keeps lookups off Jagex's back
]);

// timestamp-bucketed endpoints: how long a block covers, keyed the same as
// ENDPOINTS. A request naming a block that's fully elapsed (timestamp+period
// <= now) is asking for history that will never change again, so it earns a
// far longer cache than the endpoint's default (which has to stay short to
// catch a still-open block being revised).
const PERIOD = { "24h": 86400, "1h": 3600, "5m": 300 };
const LONG_TTL = { "24h": 604800, "1h": 86400, "5m": 86400 }; // 7d, 1d, 1d

// Satellite two-line elements for the Sky Pointer, from CelesTrak. A set
// changes a few times a day and CelesTrak asks clients not to pull it more
// than every couple of hours, so the whole site shares one copy per group
// for six hours.
const CELESTRAK = "https://celestrak.org/NORAD/elements/gp.php";
const TLE_GROUPS = new Set(["visual", "stations", "science", "weather", "noaa", "amateur", "cubesat", "last-30-days"]);
const TLE_TTL = 21600;
const SKY_UA = "sky-pointer edge proxy @ peligaming.com (shared cache for all site visitors)";

// Each game's own page, peligaming.com/<slug> (/wow, /runescape, …): the
// index page, which sees the slug in its address and lists only that game's
// tools. public/tools.js is the manifest the page itself renders from; it is
// a plain script that sets globalThis.PELIGAMING, so importing it here for
// its side effect gives the worker the same list of games — a new game in the
// manifest is a new page, with no second list to keep. An alias, any other
// capitalisation and a trailing slash all redirect to the slug, so a game has
// one address to share.

const GAMES = new Map();
for (const game of globalThis.PELIGAMING?.games ?? []) {
  if (!game.slug) continue;
  for (const name of [game.slug, ...(game.aliases ?? [])]) GAMES.set(name.toLowerCase(), game);
}

// The site's one home. The worker is also attached to www.peligaming.com and
// to its old home, gaming.peliglot.com; a request to either is answered with a
// permanent redirect to the same path here, so old links, bookmarks and share
// links keep working and search engines learn the move. A plain-http request
// to the home itself gets the same redirect, onto https. Only these named
// hosts redirect — `wrangler dev` and the workers.dev preview serve the site
// as themselves. (`assets.run_worker_first` in wrangler.jsonc is what lets the
// worker see requests for the pages at all; without it only /api/* and 404s
// would ever reach this code.)
const CANONICAL_HOST = "peligaming.com";
const REDIRECT_HOSTS = new Set(["www.peligaming.com", "gaming.peliglot.com"]);

// The scheme the visitor used, as Cloudflare reports it in the cf-visitor
// header it adds at the edge. The request URL cannot be trusted for this:
// `wrangler dev` presents the site as http://peligaming.com/ and would
// redirect every page to production, and it sends no cf-visitor at all —
// which is exactly what keeps local preview out of the redirect.
function visitorScheme(req) {
  try {
    return JSON.parse(req.headers.get("cf-visitor") || "{}").scheme;
  } catch {
    return undefined;
  }
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const insecureHome = url.hostname === CANONICAL_HOST && visitorScheme(req) === "http";
    if (REDIRECT_HOSTS.has(url.hostname) || insecureHome) {
      return Response.redirect(`https://${CANONICAL_HOST}${url.pathname}${url.search}`, 301);
    }
    if (url.pathname.startsWith("/api/osrs/")) return osrs(req, url, ctx);
    if (url.pathname === "/api/sky/tle") return tle(req, url, ctx);
    const game = GAMES.get(/^\/([^/.]+)\/?$/.exec(url.pathname)?.[1].toLowerCase());
    if (game) {
      if (url.pathname !== `/${game.slug}`) {
        return Response.redirect(`${url.origin}/${game.slug}${url.search}`, 301);
      }
      return gamePage(req, url, env, game);
    }
    return env.ASSETS.fetch(req);
  },
};

// The index page, retitled for one game: its name in the title, a
// description that names its tools, and a link preview (og:image) of the
// first tool's thumbnail — what a chat app shows when /wow is pasted in.
async function gamePage(req, url, env, game) {
  if (req.method !== "GET" && req.method !== "HEAD") return new Response("GET only", { status: 405 });
  // a plain GET for the page, never conditional: the index's ETag would
  // otherwise stand for this page too, and a browser holding it would keep
  // an old title after the manifest changed
  const page = await env.ASSETS.fetch(new Request(new URL("/", url)));
  if (!page.ok) return page;

  const tools = game.tools ?? [];
  const names = tools.map((t) => t.name);
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  const title = `${game.name} tools — peligaming`;
  const description = list ? `Companion tools for ${game.name}: ${list}.` : `Companion tools for ${game.name}.`;
  // absolute addresses for link previews name the one home, whichever host
  // or scheme served this copy (wrangler dev reports http://peligaming.com)
  const home = `https://${CANONICAL_HOST}`;
  const pageUrl = `${home}/${game.slug}`;
  const thumb = tools.find((t) => t.thumb)?.thumb;

  let tags = `<link rel="canonical" href="${attr(pageUrl)}"><meta property="og:url" content="${attr(pageUrl)}">`;
  if (thumb) {
    tags += `<meta property="og:image" content="${attr(`${home}/${thumb}`)}">` +
      `<meta property="og:image:width" content="640"><meta property="og:image:height" content="400">` +
      `<meta name="twitter:card" content="summary_large_image">`;
  }

  const headers = new Headers(page.headers);
  headers.delete("ETag");
  headers.delete("Content-Length");
  return new HTMLRewriter()
    .on("title", { element: (e) => e.setInnerContent(title) })
    .on('meta[property="og:title"]', { element: (e) => e.setAttribute("content", title) })
    .on('meta[name="description"], meta[property="og:description"]', {
      element: (e) => e.setAttribute("content", description),
    })
    .on("head", { element: (e) => e.append(tags, { html: true }) })
    .transform(new Response(page.body, { status: 200, headers }));
}

function attr(s) {
  return String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

async function tle(req, url, ctx) {
  if (req.method !== "GET") return new Response("GET only", { status: 405 });
  const group = url.searchParams.get("group") || "visual";
  if (!TLE_GROUPS.has(group)) return new Response("unknown group", { status: 404 });
  const upstream = `${CELESTRAK}?GROUP=${group}&FORMAT=tle`;
  const cache = caches.default;
  const cacheKey = new Request(upstream);
  let res = await cache.match(cacheKey);
  if (!res) {
    const up = await fetch(upstream, { headers: { "User-Agent": SKY_UA }, cf: { cacheTtl: TLE_TTL, cacheEverything: true } });
    if (!up.ok) return new Response("upstream " + up.status, { status: 502 });
    const text = await up.text();
    // CelesTrak answers some errors with 200 and a sentence; a real set has line 2s
    if (!/\n2 /.test(text)) return new Response("upstream sent no elements", { status: 502 });
    res = new Response(text, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": `public, max-age=${TLE_TTL}`,
        "Access-Control-Allow-Origin": "*",
      },
    });
    ctx.waitUntil(cache.put(cacheKey, res.clone()));
  }
  return res;
}

async function osrs(req, url, ctx) {
  if (req.method !== "GET") return new Response("GET only", { status: 405 });
  const ep = url.pathname.slice("/api/osrs/".length);
  let ttl = ENDPOINTS.get(ep);
  if (ttl == null) return new Response("unknown endpoint", { status: 404 });

  // pass through only the query params each upstream actually takes
  let upstream;
  if (ep === "official") {
    upstream = OFFICIAL;
  } else if (ep === "hiscores") {
    // OSRS names: 1–12 chars of letters, digits, spaces, hyphens, underscores.
    // Lowercased with collapsed spaces so every spelling shares one cache entry.
    const raw = (url.searchParams.get("player") || "").trim().replace(/\s+/g, " ");
    if (!/^[\w -]{1,12}$/.test(raw)) return new Response("bad player name", { status: 400 });
    upstream = `${HISCORES}?player=${encodeURIComponent(raw.toLowerCase())}`;
  } else {
    const qs = new URLSearchParams();
    for (const k of ["timestep", "id"]) {
      const v = url.searchParams.get(k);
      if (v != null && /^[\w-]{1,32}$/.test(v)) qs.set(k, v);
    }
    // only the block endpoints take a timestamp; anywhere else it would just
    // fragment the shared cache key, so it isn't read at all
    const period = PERIOD[ep];
    const tsRaw = period != null ? url.searchParams.get("timestamp") : null;
    let timestamp = null;
    if (tsRaw != null) {
      if (!/^\d{1,12}$/.test(tsRaw)) return new Response("bad timestamp", { status: 400 });
      timestamp = Number(tsRaw);
      qs.set("timestamp", tsRaw);
    }
    // 24h only serves whole UTC days; a misaligned timestamp is a client
    // bug worth a clear 400 rather than a wasted upstream round trip (the
    // API itself 400s here too, so we're just failing the same way sooner).
    if (ep === "24h" && timestamp != null && timestamp % 86400 !== 0) {
      return new Response("timestamp must be divisible by 86400", { status: 400 });
    }
    if (timestamp != null && timestamp + period <= Math.floor(Date.now() / 1000)) {
      ttl = LONG_TTL[ep];
    }
    upstream = `${UPSTREAM}/${ep}${qs.toString() ? "?" + qs : ""}`;
  }

  const cache = caches.default;
  const cacheKey = new Request(upstream); // one shared entry per endpoint+params
  let res = await cache.match(cacheKey);
  if (!res) {
    // the fetch layer caches too, and it can't see inside the body — so a
    // daily block only ever gets the short TTL there; the long-lived entry
    // for a finished day is the explicit cache.put below, after the check
    const up = await fetch(upstream, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      cf: { cacheTtl: ep === "24h" ? ENDPOINTS.get("24h") : ttl, cacheEverything: true },
    });
    // a hiscores 404 is an answer (no such player), not an upstream failure
    if (up.status === 404 && ep === "hiscores") return new Response("player not found", { status: 404 });
    if (!up.ok) return new Response("upstream " + up.status, { status: 502 });

    if (ep === "24h") {
      // only ~380KB and only ever parsed on a cache miss — cheap enough to
      // look inside and see whether the wiki has actually filled this day
      // in yet. Today's (still-open) day comes back 200 with data: {}, and
      // that emptiness is exactly what we must never bake into a 7-day cache
      // entry — the wiki backfills it over the next day or two.
      const text = await up.text();
      let day = null;
      try { day = JSON.parse(text).data; } catch { /* treat as empty below */ }
      const empty = !day || Object.keys(day).length === 0;
      const cacheTtl = empty ? ENDPOINTS.get("24h") : ttl;
      res = new Response(text, {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${cacheTtl}`,
          "Access-Control-Allow-Origin": "*",
        },
      });
      if (!empty) ctx.waitUntil(cache.put(cacheKey, res.clone()));
    } else {
      res = new Response(up.body, {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": `public, max-age=${ttl}`,
          "Access-Control-Allow-Origin": "*",
        },
      });
      ctx.waitUntil(cache.put(cacheKey, res.clone()));
    }
  }
  return res;
}
