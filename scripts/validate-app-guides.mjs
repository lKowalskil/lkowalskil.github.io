import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { growthPages } from './app-growth-guides.mjs';
import { existingPages } from './existing-app-guides.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (file) => readFile(resolve(root, file), 'utf8');
const files = (await readdir(root)).filter((f) => f.endsWith('.html'));
const html = new Map(await Promise.all(files.map(async (f) => [f, await read(f)])));
const decode = (s) => s.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
const packages = { echonote: 'com.nyxelium.echonote', chrono: 'com.nyxelium.chronotimetracker', mossby: 'com.nyxelium.mossby', cult: 'com.nyxelium.culttycoon' };
let referrals = 0;
const incoming = new Map();
for (const [file, body] of html) {
  for (const match of body.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const href = decode(match[1]);
    const url = new URL(href, `https://lkowalskil.github.io/${file}`);
    if (url.origin === 'https://lkowalskil.github.io') {
      const target = url.pathname.slice(1) || 'index.html';
      if (!incoming.has(target)) incoming.set(target, new Set());
      if (file !== target) incoming.get(target).add(file);
      // New and edited discovery navigation must land on real fragments.
      if ((growthPages.some((p) => p.file === file) || ['index.html', 'guides.html'].includes(file)) && url.hash && html.has(target)) {
        assert.ok(html.get(target).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `${file}: missing fragment ${href}`);
      }
    }
    if (url.hostname !== 'play.google.com' || !Object.values(packages).includes(url.searchParams.get('id'))) continue;
    if (file.startsWith('privacy-policy')) continue;
    const ref = new URLSearchParams(url.searchParams.get('referrer'));
    assert.equal(ref.get('utm_source'), 'nyxelium_website', `${file}: referral source`);
    assert.equal(ref.get('utm_medium'), 'referral', `${file}: referral medium`);
    assert.equal(ref.get('utm_campaign'), file.replace(/\.html$/, ''), `${file}: page attribution`);
    assert.ok(ref.get('utm_content'), `${file}: placement attribution`);
    referrals++;
  }
}

for (const page of growthPages) {
  const body = html.get(page.file);
  assert.ok(body, `${page.file}: generated file missing`);
  assert.ok(incoming.get(page.file)?.has('guides.html'), `${page.file}: missing hub link`);
  assert.ok([...incoming.get(page.file)].some((f) => !['index.html', 'guides.html', 'llms.txt'].includes(f)), `${page.file}: missing sibling link`);
  assert.ok(!/\b(?:undefined|\[object Object\])\b/.test(body), `${page.file}: rendering placeholder`);
  const ids = [...body.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, `${page.file}: duplicate element IDs`);
  const schema = JSON.parse(body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const article = schema['@graph'].find((n) => n['@type'] === 'Article');
  assert.equal(article.datePublished, page.published);
  assert.equal(article.dateModified, page.modified);
  const faq = schema['@graph'].find((n) => n['@type'] === 'FAQPage');
  const visible = decode(body.replace(/<script\b[\s\S]*?<\/script>/g, ''));
  for (const q of faq.mainEntity) {
    assert.ok(visible.includes(q.name) && visible.includes(q.acceptedAnswer.text), `${page.file}: FAQ schema/content mismatch`);
  }
  const playAnchors = [...body.matchAll(/<a\b[^>]*href="(https:\/\/play.google.com[^\"]+)"/g)];
  assert.equal(playAnchors.length, 3, `${page.file}: expected header, workflow and footer Play links`);
  for (const [, href] of playAnchors) assert.equal(new URL(decode(href)).searchParams.get('id'), packages[page.app], `${page.file}: wrong app`);
  const articleText = body.match(/<article class="article-body">([\s\S]*?)<\/article>/)[1].replace(/<[^>]+>/g, ' ');
  assert.ok(articleText.split(/\s+/).length >= 400, `${page.file}: unexpectedly incomplete article output`);
}

// The old generator used to overwrite these later manual improvements.
for (const page of existingPages) {
  const body = html.get(page.file);
  for (const section of page.sections) assert.ok(body.includes(section.body), `${page.file}: lost pre-existing section content`);
  for (const target of page.related) assert.ok(body.includes(`href="${target}"`), `${page.file}: lost existing related link`);
  assert.ok(body.includes(page.social.image), `${page.file}: lost social graphic`);
  const actual = JSON.parse(body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const expected = structuredClone(page.schema);
  expected['@graph'].find((n) => n['@type'] === 'Article').dateModified = page.modified;
  assert.deepEqual(actual, expected, `${page.file}: lost existing structured data`);
}
console.log(`Validated ${growthPages.length} new guides, ${existingPages.length} preserved guides, sibling discovery, fragment targets, visible FAQs and ${referrals} attributed Play links.`);
