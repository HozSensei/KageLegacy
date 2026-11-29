import assert from 'node:assert/strict';
import { pageMetadata, publicPages, shareImage, siteOrigin, themeKinds } from '../src/publicPages.js';

const origin = process.argv[2];
assert.ok(origin, 'Usage: node frontend/scripts/check-public-http.mjs http://localhost:PORT');

const get = path => fetch(new URL(path, origin), { redirect: 'manual' });
const escapeAttr = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

const themes = publicPages.filter(page => themeKinds.includes(page.kind));
assert.equal(publicPages.length, 12);
assert.equal(themes.length, 8);
assert.equal(new Set(publicPages.map(page => page.title)).size, 12);
assert.equal(new Set(publicPages.map(page => page.description)).size, 12);
const themeHeadings = new Set();
const showcaseMarkers = {
  cards: ['cards-fan__center', 'cards-combo__steps', 'cards-combo__bridge', 'card-display__effects'],
  rpg: ['data-testid="ninja-profile-card"', 'rpg-profile__affinity', 'rank-ladder'],
  roguelite: ['mission-route__steps', 'run-node-crossroads', 'mission-route__choices', 'run-node-boss', 'data-testid="enemy-intent"', 'mission-rank-b'],
  multiplayer: ['coop-duo-', 'mission-rank-d', 'preview-fan', 'coop-duel', 'prestige__villages'],
};

const verifiedAssets = new Set();
for (const page of publicPages) {
  const response = await get(page.path);
  assert.equal(response.status, 200, page.path);
  assert.equal(response.headers.get('x-robots-tag'), null);
  assert.match(response.headers.get('content-type'), /^text\/html\b/);
  const html = await response.text();
  assert.ok(html.includes(`<html lang="${page.lang}">`));
  assert.ok(html.includes(`<title>${escapeAttr(page.title)}</title>`));
  for (const { tag, ...attrs } of pageMetadata(page)) {
    const expected = Object.entries(attrs).map(([name, value]) => `${name}="${escapeAttr(value)}"`).join(' ');
    assert.ok(html.includes(`<${tag} data-page-meta ${expected}>`), expected);
  }
  assert.match(html, /<h1[\s>]/);
  assert.doesNotMatch(html, /name="robots" content="noindex"/);
  const alternate = publicPages.find(p => p.kind === page.kind && p.lang !== page.lang);
  assert.ok(html.includes(`href="${alternate.path}"`), 'Visible language link');
  for (const theme of themes.filter(theme => theme.lang === page.lang)) {
    assert.ok(html.includes(`href="${theme.path}"`), `${page.path} links to ${theme.path}`);
  }
  if (themeKinds.includes(page.kind)) {
    assert.ok(html.includes(`data-theme-kind="${page.kind}"`));
    themeHeadings.add(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1].replace(/<[^>]*>/g, ' ').trim());
    for (const marker of showcaseMarkers[page.kind]) {
      assert.ok(html.includes(marker), `${page.path} prerenders ${marker}`);
    }
    assert.match(html, /data-theme-section/, page.path);

    const trailingSlash = await get(page.path + '/?utm_source=theme');
    assert.equal(trailingSlash.status, 301);
    assert.equal(trailingSlash.headers.get('location'), page.path + '?utm_source=theme');
    assert.equal((await get(page.path + '.html')).status, 404);
  }
  const assetRefs = [
    ...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g),
    ...html.matchAll(/url\((?:&quot;)?(\/assets\/[^)&]+)(?:&quot;)?\)/g),
  ];
  for (const [, asset] of assetRefs) {
    if (verifiedAssets.has(asset)) continue;
    assert.equal((await get(asset)).status, 200, asset);
    verifiedAssets.add(asset);
  }
  if (page.kind === 'rules') {
    for (const anchor of ['overview', 'en-bref', 'at-a-glance', 'cards', 'niveau-et-rang', 'level-and-rank', 'rewards', 'season-pass-rewards']) {
      assert.ok(html.includes(`id="${anchor}"`), anchor);
    }
    assert.match(html, /href="#cards"/);
  } else {
    assert.match(html, /data-testid="landing-session-status"/);
    assert.doesNotMatch(html, /data-testid="landing-guest"|href="\/register"/);
  }
}
assert.equal(themeHeadings.has(undefined), false);
assert.equal(themeHeadings.size, 8);
for (const [path, status, location] of [
  ['/?utm_source=audit', 302, '/fr/?utm_source=audit'],
  ['/rules?ref=audit', 301, '/fr/regles?ref=audit'],
  ['/fr', 301, '/fr/'],
  ['/en', 301, '/en/'],
  ['/en/rules/', 301, '/en/rules'],
]) {
  const response = await get(path);
  assert.equal(response.status, status, path);
  assert.equal(response.headers.get('location'), location);
}
const robots = await get('/robots.txt');
assert.equal(robots.status, 200);
assert.match(robots.headers.get('content-type'), /^text\/plain/);
assert.ok((await robots.text()).includes(`Sitemap: ${siteOrigin}/sitemap.xml`));

const sitemap = await get('/sitemap.xml');
assert.equal(sitemap.status, 200);
assert.match(sitemap.headers.get('content-type'), /xml/);
assert.deepEqual(
  [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]),
  publicPages.map(page => siteOrigin + page.path)
);
const image = await get(shareImage);
assert.equal(image.status, 200);
assert.match(image.headers.get('content-type'), /^image\/webp/);
assert.equal(Buffer.from(await image.arrayBuffer()).subarray(8, 12).toString(), 'WEBP');

for (const path of ['/home', '/login', '/register', '/legal', '/admin', '/missions/run/42', '/coop/run/42', '/combat/42', '/pvp/duel/42']) {
  const response = await get(path);
  assert.equal(response.status, 200, path);
  assert.equal(response.headers.get('x-robots-tag'), 'noindex', path);
  assert.match(await response.text(), /name="robots" content="noindex"/);
}
for (const path of ['/url-inconnue', '/fr/theme-inconnu', '/en/jeu-de-cartes-ninja', '/assets/missing.js', '/fr/regles.html', '/en/index.html', '/index.html']) {
  assert.equal((await get(path)).status, 404, path);
}
const session = await get('/api/auth/me');
assert.equal(session.status, 401);
assert.match(session.headers.get('content-type'), /^application\/json\b/);
console.log('Public SEO, redirects, share image, 404s, SPA and API checks passed.');
