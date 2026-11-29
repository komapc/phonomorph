// Post-build check of dist/: what GitHub Pages is about to serve.
// Usage: npm run build && npm run check-dist
//
// Fails (exit 1) when:
// - a file the site or its crawlers rely on is missing or empty (index.html,
//   404.html, CNAME, robots.txt, sitemap.xml, llms*.txt, the dataset downloads);
// - a sitemap URL has no prerendered page, or that page is not what the URL
//   promises: canonical pointing elsewhere, noindex, empty <title>, no
//   prerendered #root with an <h1>, or an og:image that is not in dist/;
// - the atlas JSON's shift count disagrees with itself or with the number of
//   prerendered transform pages.
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(__dirname, '../dist');
const ORIGIN = 'https://echodrift.lipu.dev';
// Head-only shells, client-rendered by design (the `shells` list in
// scripts/prerender.ts): their #root is empty, everything else is checked.
const SHELL_PAGES = new Set(['/sources', '/stats']);

const errors: string[] = [];
const fail = (msg: string) => errors.push(msg);
const read = (rel: string) => fs.readFileSync(path.join(DIST, rel), 'utf8');

function requireFile(rel: string): boolean {
  const p = path.join(DIST, rel);
  if (!fs.existsSync(p) || fs.statSync(p).size === 0) {
    fail(`missing or empty: dist/${rel}`);
    return false;
  }
  return true;
}

// The dist/ file GitHub Pages serves for a site path: / -> index.html,
// /transform/a/b -> transform/a/b.html (or .../index.html).
function fileForPath(urlPath: string): string | null {
  const p = decodeURIComponent(urlPath).replace(/\/$/, '');
  for (const rel of p === '' ? ['index.html'] : [`${p.slice(1)}.html`, `${p.slice(1)}/index.html`]) {
    if (fs.existsSync(path.join(DIST, rel))) return rel;
  }
  return null;
}

const attr = (html: string, re: RegExp) => html.match(re)?.[1];

function checkPage(loc: string) {
  if (!loc.startsWith(`${ORIGIN}/`)) return fail(`sitemap URL on another origin: ${loc}`);
  const rel = fileForPath(new URL(loc).pathname);
  if (!rel) return fail(`sitemap URL has no page in dist/: ${loc}`);
  const html = read(rel);

  const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/);
  if (canonical !== loc) fail(`${rel}: canonical ${canonical ?? '(none)'} != sitemap URL ${loc}`);
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) fail(`${rel}: in the sitemap but noindex`);
  if (!attr(html, /<title>([^<]+)<\/title>/)?.trim()) fail(`${rel}: empty <title>`);

  const root = html.indexOf('<div id="root" data-prerendered>');
  if (!SHELL_PAGES.has(new URL(loc).pathname) && (root < 0 || !/<h1[\s>]/.test(html.slice(root)))) {
    fail(`${rel}: #root not prerendered (no data-prerendered root with an <h1>)`);
  }

  const og = attr(html, /<meta property="og:image" content="([^"]*)"/);
  if (og?.startsWith(`${ORIGIN}/`) && !fs.existsSync(path.join(DIST, decodeURIComponent(new URL(og).pathname)))) {
    fail(`${rel}: og:image ${og} is not in dist/`);
  }
}

if (!fs.existsSync(DIST)) {
  console.error('dist/ missing: run `npm run build` first');
  process.exit(1);
}

for (const rel of ['index.html', '404.html', 'robots.txt', 'llms.txt', 'llms-full.txt', 'og-preview.png',
  'data/echodrift-examples.csv']) requireFile(rel);

if (requireFile('CNAME') && read('CNAME').trim() !== new URL(ORIGIN).host) fail(`dist/CNAME is not ${new URL(ORIGIN).host}`);
if (requireFile('robots.txt') && !read('robots.txt').includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) {
  fail('dist/robots.txt does not point to the sitemap');
}

// index.html must load its own bundle.
if (fs.existsSync(path.join(DIST, 'index.html'))) {
  for (const m of read('index.html').matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
    if (!fs.existsSync(path.join(DIST, m[1]))) fail(`index.html references a missing asset: ${m[1]}`);
  }
}

let locs: string[] = [];
if (requireFile('sitemap.xml')) {
  locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  if (locs.length === 0) fail('dist/sitemap.xml has no <loc> entries');
  for (const section of ['/transform/', '/language/', '/family/', '/process/']) {
    if (!locs.some((l) => l.startsWith(ORIGIN + section))) fail(`dist/sitemap.xml has no ${section} URLs`);
  }
  for (const loc of locs) checkPage(loc);
}

// Prerendered transform pages (old URLs are meta-refresh redirects, not shifts).
const transformPages = fs.existsSync(path.join(DIST, 'transform'))
  ? (fs.readdirSync(path.join(DIST, 'transform'), { recursive: true }) as string[])
      .filter((f) => f.endsWith('.html'))
      .filter((f) => !read(path.join('transform', f)).includes('http-equiv="refresh"')).length
  : 0;

if (requireFile('data/echodrift-atlas.json')) {
  const atlas = JSON.parse(read('data/echodrift-atlas.json')) as { count?: number; shifts?: unknown[] };
  const n = atlas.shifts?.length ?? 0;
  if (n === 0) fail('data/echodrift-atlas.json has no shifts');
  if (atlas.count !== n) fail(`data/echodrift-atlas.json: count ${atlas.count} != ${n} shifts`);
  if (transformPages !== n) fail(`${transformPages} prerendered transform pages != ${n} shifts in the atlas`);
}

if (errors.length) {
  const shown = errors.slice(0, 50);
  for (const e of shown) console.error(`❌ ${e}`);
  if (errors.length > shown.length) console.error(`… and ${errors.length - shown.length} more`);
  console.error(`\ndist check failed: ${errors.length} problem(s)`);
  process.exit(1);
}
console.log(`✅ dist OK: ${locs.length} sitemap URLs prerendered and indexable, ${transformPages} transform pages = atlas shifts`);
