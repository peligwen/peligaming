// Captures the thumbnail every tool shows on its game's page
// (peligaming.com/<game>): serves public/ locally, opens each tool listed in
// public/tools.js in headless Chromium at 1280×800, waits for it to settle,
// and writes a 640×400 JPEG to public/thumbs/<game>/<tool>.jpg — the path the
// manifest's `thumb` field names.
//
//   npm run thumbs                          # every tool
//   npm run thumbs -- world-map sand-table  # only tools whose file name matches
//
// Needs Playwright with a Chromium (`npm i -g playwright && npx playwright
// install chromium`); it is looked up the CommonJS way so a global install
// on NODE_PATH works. Tools that call the site's /api proxy get a 404 here,
// so they show their offline state — the Job Board's baked snapshot.
//
// A tool can be opened somewhere more telling than its first screen through
// SETUP below: a hash (most tools keep their state in one), extra settle
// time for ones that build a 3D scene or fetch big data, and a step to run
// on the page before the shot.

import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, normalize, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import jpeg from 'jpeg-js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const W = 1280, H = 800; // viewport; the thumbnail is half of it each way
const QUALITY = 82;

// keyed by the tool's path in tools.js
const SETUP = {
  'tools/wow-forever/world-map.html': { hash: '#v=754,460,7&l=flights,places&lv=23', wait: 4000 },
  'tools/runescape/sand-table.html': { hash: '#vorkath', wait: 5000 },
  'tools/runescape/osrs-crafting-web-3d.html': { wait: 6000 },
  'tools/fortnite/tactical-map.html': { wait: 8000 },
  'tools/irl/gyro-courier.html': {
    wait: 3000,
    prepare: async (page) => {
      await page.waitForSelector('#btnStartAir', { state: 'visible', timeout: 60000 });
      await page.click('#btnStartAir');
    },
  },
  'tools/irl/cat-sweater.html': { wait: 5000 },
  'tools/irl/sky-pointer.html': { wait: 5000 },
};

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm', '.webp': 'image/webp', '.txt': 'text/plain',
};

function serve() {
  const server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(ROOT, p));
    if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
    for (const candidate of [file, file + '.html']) {
      try {
        const body = await readFile(candidate);
        res.writeHead(200, { 'Content-Type': MIME[extname(candidate)] || 'application/octet-stream' });
        res.end(body);
        return;
      } catch { /* try the next */ }
    }
    res.writeHead(404).end('not found');
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

// 2×2 box filter: a clean half-size image without a resampling library
function halve(png) {
  const w = png.width >> 1, h = png.height >> 1;
  const out = Buffer.alloc(w * h * 4);
  const src = png.data, sw = png.width;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = ((y * 2) * sw + x * 2) * 4, j = i + sw * 4, o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) out[o + c] = (src[i + c] + src[i + 4 + c] + src[j + c] + src[j + 4 + c] + 2) >> 2;
      out[o + 3] = 255;
    }
  }
  return { width: w, height: h, data: out };
}

async function loadManifest() {
  const src = await readFile(join(ROOT, 'tools.js'), 'utf8');
  const scope = {};
  new Function('globalThis', 'window', src)(scope, scope);
  return scope.PELIGAMING.games;
}

const only = process.argv.slice(2);
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright not found: npm i -g playwright && npx playwright install chromium');
  process.exit(1);
}

const games = await loadManifest();
const server = await serve();
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;

try {
  for (const game of games) {
    for (const tool of game.tools || []) {
      if (!tool.thumb) continue;
      if (only.length && !only.some((n) => tool.path.includes(n))) continue;
      const setup = SETUP[tool.path] || {};
      const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
      page.on('pageerror', (e) => console.warn(`  ${tool.name}: ${e.message}`));
      try {
        await page.goto(`${origin}/${tool.path}${setup.hash || ''}`, { waitUntil: 'load', timeout: 60000 });
        await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
        if (setup.prepare) await setup.prepare(page);
        await page.waitForTimeout(setup.wait ?? 2500);
        const shot = PNG.sync.read(await page.screenshot({ type: 'png' }));
        const small = halve(shot);
        const out = join(ROOT, tool.thumb);
        await mkdir(dirname(out), { recursive: true });
        await writeFile(out, jpeg.encode(small, QUALITY).data);
        console.log(`${tool.thumb}  ${small.width}×${small.height}`);
      } catch (e) {
        failed++;
        console.error(`${basename(tool.path)}: ${e.message}`);
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
