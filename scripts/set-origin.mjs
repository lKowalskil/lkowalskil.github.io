// Rewrites the site origin everywhere it appears: pages, sitemap.xml, robots.txt,
// llms.txt and site.config.mjs.
//
// Usage: node scripts/set-origin.mjs https://nyxelium.com [--dry-run]
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE_ORIGIN } from './site.config.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dryRun = process.argv.includes('--dry-run');
const input = process.argv.slice(2).find((argument) => !argument.startsWith('--'));

let next;
try {
  next = new URL(input);
} catch {
  next = null;
}
if (!next || next.protocol !== 'https:' || next.origin !== input) {
  console.error('Usage: node scripts/set-origin.mjs https://example.com [--dry-run]  (no path, no trailing slash)');
  process.exit(1);
}
if (input === SITE_ORIGIN) {
  console.log(`The origin is already ${SITE_ORIGIN}.`);
  process.exit(0);
}

const pages = (await readdir(root)).filter((file) => /\.(?:html|xml|txt)$/.test(file));
let total = 0;
for (const file of [...pages, join('scripts', 'site.config.mjs')]) {
  const path = resolve(root, file);
  const text = await readFile(path, 'utf8');
  const count = text.split(SITE_ORIGIN).length - 1;
  if (!count) continue;
  total += count;
  if (!dryRun) await writeFile(path, text.replaceAll(SITE_ORIGIN, input));
  console.log(`${file}: ${count}`);
}
console.log(`${dryRun ? 'Would replace' : 'Replaced'} ${total} occurrences of ${SITE_ORIGIN} with ${input}.`);
