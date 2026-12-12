import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// cleanUrls(vercel.json) serves /en and 308-redirects /en/. Sitemap and internal links must
// use the canonical form so crawlers do not pay for an extra hop.
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist');
const sitemapPath = path.join(dist, 'sitemap.xml');
const DOMAIN = 'https://subfix-kr.vercel.app';

function pages() {
  const out = [];
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.html')) out.push(p);
    }
  };
  if (fs.existsSync(dist)) walk(dist);
  return out;
}

test('sitemap lists both languages and hreflang never points at /en/', (t) => {
  if (!fs.existsSync(sitemapPath)) return t.skip('dist/sitemap.xml not built');
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  assert.ok(!/href="[^"]*\/en\/"/.test(xml), 'sitemap hreflang must not end in /en/');
  assert.ok(!/<loc>[^<]*\/en\/<\/loc>/.test(xml), 'sitemap loc must not end in /en/');
  assert.match(xml, /hreflang="en" href="https:\/\/[^"]+\/en"/);
  assert.match(xml, /hreflang="x-default" href="https:\/\/[^"]+\/en"/);
  assert.match(xml, /hreflang="ko" href="https:\/\/[^"]+\/"/);
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.equal(locs.length, 10, `expected 10 URLs, got ${locs.length}`);
  assert.ok(locs.includes(`${DOMAIN}/`));
  assert.ok(locs.includes(`${DOMAIN}/en`));
  assert.ok(locs.includes(`${DOMAIN}/pro`));
  assert.ok(locs.includes(`${DOMAIN}/subtitle-sync`));
  assert.ok(locs.includes(`${DOMAIN}/en/srt-vtt`));
});

test('built pages never link to /en/', (t) => {
  if (!fs.existsSync(dist)) return t.skip('dist/ not built');
  const all = pages();
  assert.ok(all.length >= 11, `only ${all.length} pages`);
  for (const page of all) {
    const html = fs.readFileSync(page, 'utf8');
    const rel = path.relative(dist, page);
    assert.ok(!/href="[^"]*\/en\/"/.test(html), `${rel} links to /en/`);
  }
});

test('every page has one h1, a title, description, canonical and lang', (t) => {
  if (!fs.existsSync(dist)) return t.skip('dist/ not built');
  for (const page of pages()) {
    const html = fs.readFileSync(page, 'utf8');
    const rel = path.relative(dist, page);
    if (rel === '404.html') continue;
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, `${rel} must have exactly one h1`);
    assert.match(html, /<title>[^<]{10,}<\/title>/, `${rel} title`);
    assert.match(html, /<meta name="description" content="[^"]{40,}"/, `${rel} description`);
    assert.match(html, /<link rel="canonical" href="https:\/\/subfix-kr\.vercel\.app[^"]*"/, `${rel} canonical`);
    assert.match(html, /<html lang="(ko|en)">/, `${rel} lang`);
    assert.match(html, /<meta property="og:image" content="https:\/\/subfix-kr\.vercel\.app\/og\.png">/, `${rel} og image`);
  }
});

test('structured data on the tool page is valid JSON and names the app', (t) => {
  if (!fs.existsSync(dist)) return t.skip('dist/ not built');
  for (const rel of ['index.html', 'en/index.html']) {
    const html = fs.readFileSync(path.join(dist, rel), 'utf8');
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
    assert.ok(blocks.length >= 2, `${rel} should carry WebApplication and FAQ JSON-LD`);
    const parsed = blocks.map((m) => JSON.parse(m[1]));
    const app = parsed.find((o) => o['@type'] === 'WebApplication');
    assert.ok(app, `${rel} WebApplication`);
    assert.equal(app.name, 'SubFix');
    assert.equal(app.applicationCategory, 'MultimediaApplication');
    const faq = parsed.find((o) => o['@type'] === 'FAQPage');
    assert.ok(faq && faq.mainEntity.length >= 5, `${rel} FAQ`);
  }
});

test('assets, robots, sitemap and og image exist and are versioned', (t) => {
  if (!fs.existsSync(dist)) return t.skip('dist/ not built');
  for (const f of ['assets/app.js', 'assets/styles.css', 'og.png', 'favicon.svg', 'robots.txt', 'sitemap.xml']) {
    assert.ok(fs.existsSync(path.join(dist, f)), `missing ${f}`);
  }
  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  assert.match(html, /\/assets\/styles\.css\?v=[0-9a-f]{10}/);
  assert.match(html, /\/assets\/app\.js\?v=[0-9a-f]{10}/);
  const robots = fs.readFileSync(path.join(dist, 'robots.txt'), 'utf8');
  assert.match(robots, /Sitemap: https:\/\/subfix-kr\.vercel\.app\/sitemap\.xml/);
});

test('the Pro page states the price and links to Gumroad', (t) => {
  if (!fs.existsSync(dist)) return t.skip('dist/ not built');
  for (const rel of ['pro/index.html', 'en/pro/index.html']) {
    const html = fs.readFileSync(path.join(dist, rel), 'utf8');
    assert.match(html, /\$9/);
    assert.match(html, /data-pro-buy/);
    assert.match(html, /id="key"/);
    assert.ok(!/real users|만 명이 사용|users love/i.test(html), 'no invented social proof');
  }
});

test('the privacy page describes local processing and the sf_pro cookie', (t) => {
  if (!fs.existsSync(dist)) return t.skip('dist/ not built');
  const ko = fs.readFileSync(path.join(dist, 'privacy/index.html'), 'utf8');
  assert.match(ko, /브라우저 안에서/);
  assert.match(ko, /sf_pro/);
  const en = fs.readFileSync(path.join(dist, 'en/privacy/index.html'), 'utf8');
  assert.match(en, /never uploaded or stored/);
  assert.match(en, /sf_pro/);
});

test('the tool page promises local processing and shows the sample CTA', (t) => {
  if (!fs.existsSync(dist)) return t.skip('dist/ not built');
  const ko = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  assert.match(ko, /서버 전송 0건/);
  assert.match(ko, /id="demoBtn"/);
  assert.match(ko, /id="dropzone"/);
  assert.match(ko, /앞 30큐/);
  const en = fs.readFileSync(path.join(dist, 'en/index.html'), 'utf8');
  assert.match(en, /zero uploads/);
  assert.match(en, /first 30 cues/);
});

test('a 404 page exists with a way back', (t) => {
  if (!fs.existsSync(dist)) return t.skip('dist/ not built');
  const html = fs.readFileSync(path.join(dist, '404.html'), 'utf8');
  assert.match(html, /404/);
  assert.match(html, /href="\/"/);
});

test('vercel.json keeps clean URLs and caches assets', (t) => {
  if (!fs.existsSync(dist)) return t.skip('dist/ not built');
  const cfg = JSON.parse(fs.readFileSync(path.join(dist, 'vercel.json'), 'utf8'));
  assert.equal(cfg.cleanUrls, true);
  assert.equal(cfg.trailingSlash, false);
  const assets = cfg.headers.find((h) => h.source === '/assets/(.*)');
  assert.ok(assets, 'asset cache header');
});
