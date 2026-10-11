import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const origin = 'https://lkowalskil.github.io';
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');

// Updates only explicitly delimited sections and the changed pages' sitemap dates.
// Existing workshop entries, translations and historical lastmod dates are retained.
export async function syncAppGuideDiscovery(root, pages, apps) {
  const date = pages.map((p) => p.modified || p.published).sort().at(-1);
  const hubPath = resolve(root, 'guides.html');
  let hub = await readFile(hubPath, 'utf8');
  for (const key of ['chrono', 'mossby', 'cult', 'echonote']) {
    const cards = pages.filter((p) => p.app === key).map((p) => `
                    <a class="guide-card" href="${p.file}">
                        <img class="guide-card-icon" src="${apps[key].displayIcon}" width="256" height="256" alt="" loading="lazy" decoding="async">
                        <span class="guide-label">${esc(p.guide)}</span>
                        <h3>${esc(p.ogTitle)}</h3>
                        <p>${esc(p.description)}</p>
                        <span class="guide-card-arrow" aria-hidden="true">→</span>
                    </a>`).join('\n');
    const start = `<!-- APP GUIDES START: ${key} -->`;
    const end = `<!-- APP GUIDES END: ${key} -->`;
    const pattern = new RegExp(`${start}[\\s\\S]*?${end}`);
    if (!pattern.test(hub)) throw new Error(`Missing hub marker for ${key}`);
    hub = hub.replace(pattern, `${start}${cards}\n                    ${end}`);
  }
  hub = hub.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/, (_, json) => {
    const schema = JSON.parse(json);
    const generatedUrls = new Set(pages.map((p) => `${origin}/${p.file}`));
    schema.hasPart = schema.hasPart.filter((entry) => !generatedUrls.has(entry.url));
    schema.hasPart.push(...pages.map((p) => ({ '@type': 'Article', name: p.ogTitle, url: `${origin}/${p.file}` })));
    return `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n    </script>`;
  });
  await writeFile(hubPath, hub);

  const llmsPath = resolve(root, 'llms.txt');
  let llms = await readFile(llmsPath, 'utf8');
  const block = `<!-- APP GUIDE DIRECTORY START -->\n## Practical app workflows\n\n${pages.map((p) => `- [${p.ogTitle}](${origin}/${p.file}): ${p.description}`).join('\n')}\n<!-- APP GUIDE DIRECTORY END -->`;
  const llmsPattern = /<!-- APP GUIDE DIRECTORY START -->[\s\S]*?<!-- APP GUIDE DIRECTORY END -->/;
  llms = llmsPattern.test(llms) ? llms.replace(llmsPattern, block) : llms.replace('## Comparisons', `${block}\n\n## Comparisons`);
  await writeFile(llmsPath, llms);

  const sitemapPath = resolve(root, 'sitemap.xml');
  let sitemap = await readFile(sitemapPath, 'utf8');
  for (const page of pages) {
    const url = `${origin}/${page.file}`;
    if (sitemap.includes('<loc>' + url + '</loc>')) {
      sitemap = sitemap.replace(/<url>[\s\S]*?<\/url>/g, (entry) => entry.includes('<loc>' + url + '</loc>') ? entry.replace(/<lastmod>[^<]+<\/lastmod>/, '<lastmod>' + (page.modified || page.published) + '</lastmod>') : entry);
    } else {
      sitemap = sitemap.replace('</urlset>', `  <url>\n    <loc>${url}</loc>\n    <lastmod>${page.modified || date}</lastmod>\n  </url>\n</urlset>`);
    }
  }
  await writeFile(sitemapPath, sitemap);
}
