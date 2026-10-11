import { existingPages } from './existing-app-guides.mjs';
import { growthPages } from './app-growth-guides.mjs';
import { playLink } from './play-links.mjs';
import { syncAppGuideDiscovery } from './sync-app-guide-discovery.mjs';
import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const siteUrl = 'https://lkowalskil.github.io';
const published = '2026-07-24';

const apps = {
  echonote: {
    name: 'EchoNote', icon: 'assets/img/echonote-icon.png', displayIcon: 'assets/img/echonote-icon.png',
    screenshot: 'assets/img/echonote-icon.png',
    playUrl: 'https://play.google.com/store/apps/details?id=com.nyxelium.echonote', privacyUrl: 'https://www.termsfeed.com/live/5ef4eaef-9092-42b5-9425-1f779ab7f893', category: 'UtilitiesApplication',
    description: 'Audio-file transcription with local processing on Android.',
    facts: ['ON-DEVICE TRANSCRIPTION', 'SELECTABLE MODELS', 'COMMON AUDIO FORMATS', 'SEARCHABLE HISTORY'],
    terms: 'Contains ads and in-app purchases. Prepare the model and audio before offline use; check Google Play for current details.',
  },
  chrono: {
    name: 'Chrono',
    icon: 'assets/img/chrono-icon.png',
    displayIcon: 'assets/img/chrono-icon.webp',
    screenshot: 'assets/img/chrono-01.png',
    playUrl: 'https://play.google.com/store/apps/details?id=com.nyxelium.chronotimetracker',
    privacyUrl: 'privacy-policy-chrono.html',
    category: 'BusinessApplication',
    description: 'Offline Pomodoro timer and time tracker for Android.',
    facts: ['NO ACCOUNT REQUIRED', 'POMODORO + OPEN TIMER', 'CSV & CALENDAR EXPORT', 'LOCAL TIME HISTORY'],
  },
  mossby: {
    name: 'Mossby',
    icon: 'assets/img/mossby-icon.png',
    displayIcon: 'assets/img/mossby-icon.webp',
    screenshot: 'assets/img/mossby-01.png',
    playUrl: 'https://play.google.com/store/apps/details?id=com.nyxelium.mossby',
    privacyUrl: 'privacy-policy-mossby.html',
    category: 'LifestyleApplication',
    description: 'Plant care tracker and watering reminder for Android.',
    facts: ['7-DAY WATERING FORECAST', 'CARE HISTORY & STREAKS', 'LIGHT-AWARE PLACEMENT', 'WORKS OFFLINE'],
  },
  cult: {
    name: 'Pocket Cult',
    icon: 'assets/img/cult-icon.png',
    displayIcon: 'assets/img/cult-icon.webp',
    screenshot: 'assets/img/cult-01.png',
    playUrl: 'https://play.google.com/store/apps/details?id=com.nyxelium.culttycoon',
    privacyUrl: 'privacy-policy-cult.html',
    category: 'GameApplication',
    description: 'Offline idle dungeon RPG and dark fantasy management game for Android.',
    facts: ['FULL OFFLINE PROGRESS', 'NO FORCED ADS', '15 BUILDINGS · 10 MINIONS', 'PRESTIGE & ASCENSION'],
  },
};

const pages = [...existingPages, ...growthPages];
const savedRelatedTitles = Object.assign({}, ...existingPages.map((p) => p.relatedTitles));

function esc(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function relatedTitle(file) {
  const page = pages.find((candidate) => candidate.file === file);
  const existing = {
    ...savedRelatedTitles,
    'offline-time-tracker-android.html': 'How to track time offline on Android',
    'plant-watering-reminder-android.html': 'Build a better plant-watering routine',
    'offline-idle-dungeon-game-android.html': 'What makes an offline idle game satisfying?',
  };
  if (!page && !existing[file]) throw new Error(`Unknown related guide: ${file}`);
  return page ? page.ogTitle : existing[file];
}

function render(page) {
  const app = apps[page.app];
  const canonical = `${siteUrl}/${page.file}`;
  const publishedDate = page.published || published;
  const modifiedDate = page.modified || '2026-10-11';
  const terms = app.terms || (page.app === 'cult' ? 'Contains optional rewarded ads. Check Google Play for current availability and content rating.' : 'Free to start, with optional Plus features. Check Google Play for current pricing and feature limits.');
  const referralUrl = (placement) => esc(playLink(app.playUrl, page.file, placement));
  const faqEntities = page.faqs.map(([question, answer]) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  }));
  let schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: page.ogTitle,
        description: page.description,
        datePublished: publishedDate,
        dateModified: modifiedDate,
        mainEntityOfPage: canonical,
        image: `${siteUrl}/${app.screenshot}`,
        keywords: page.keywords,
        audience: { '@type': 'Audience', audienceType: page.audience },
        author: { '@type': 'Organization', name: 'Nyxelium', url: `${siteUrl}/` },
        publisher: { '@type': 'Organization', name: 'Nyxelium', url: `${siteUrl}/` },
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqEntities,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Nyxelium', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Guides', item: `${siteUrl}/guides.html` },
          { '@type': 'ListItem', position: 3, name: page.ogTitle, item: canonical },
        ],
      },
      {
        '@type': 'MobileApplication',
        name: app.name,
        operatingSystem: 'ANDROID',
        applicationCategory: app.category,
        installUrl: app.playUrl,
        url: app.playUrl,
        image: `${siteUrl}/${app.icon}`,
        description: app.description,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
    ],
  };

  if (page.schema) {
    schema = structuredClone(page.schema);
    schema['@graph'].find((node) => node['@type'] === 'Article').dateModified = modifiedDate;
  }
  const social = page.social || {
    image: `${siteUrl}/assets/img/${page.app === 'cult' ? 'cult' : page.app}/feature-graphic.png`,
    width: '1024', height: '500', alt: `${app.name} for Android`,
  };
  if (!page.schema) schema['@graph'].find((node) => node['@type'] === 'Article').image = social.image;

  return `<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="description" content="${esc(page.description)}">
    <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'none'; object-src 'none'; form-action 'none'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; upgrade-insecure-requests">
    <meta name="theme-color" content="#101318">
    <title>${esc(page.title)}</title>

    <meta property="og:type" content="article">
    <meta property="og:title" content="${esc(page.ogTitle)}">
    <meta property="og:description" content="${esc(page.socialDescription || page.description)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:site_name" content="Nyxelium">
    <meta property="og:image" content="${social.image}">
    <meta property="og:image:type" content="image/png">
    <meta property="og:image:width" content="${social.width}">
    <meta property="og:image:height" content="${social.height}">
    <meta property="og:image:alt" content="${esc(social.alt)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(page.ogTitle)}">
    <meta name="twitter:description" content="${esc(page.socialDescription || page.description)}">
    <meta name="twitter:image" content="${social.image}">
    <meta name="twitter:image:alt" content="${esc(social.alt)}">
    <link rel="canonical" href="${canonical}">

    <link rel="icon" type="image/png" href="${app.icon}">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&amp;family=JetBrains+Mono:wght@400;500;700&amp;display=swap" rel="stylesheet">
    <link rel="stylesheet" href="assets/css/main.css">
    <link rel="stylesheet" href="assets/css/guides.css">

    <script type="application/ld+json">
${JSON.stringify(schema, null, 2).split('\n').map((line) => '    ' + line).join('\n')}
    </script>
</head>

<body class="guide-page">
    <a class="skip-link" href="#article">Skip to the guide</a>
    <header class="site-header">
        <a class="header-brand" href="index.html"><span class="mark" aria-hidden="true"></span>NYXELIUM</a>
        <a class="header-back" href="guides.html">← ALL GUIDES</a>
        <nav class="header-nav" aria-label="Primary">
            <a href="index.html#apps">Apps</a>
            <a href="guides.html">Guides</a>
        </nav>
        <a class="header-cta" href="${referralUrl('header')}" target="_blank" rel="noopener">Get ${app.name} <span aria-hidden="true">→</span></a>
    </header>

    <main>
        <section class="guide-hero">
            <div class="guide-hero-copy">
                <p class="guide-kicker">${page.guide}</p>
                <h1 class="guide-title">${page.headline}</h1>
                <p class="guide-deck">${page.deck}</p>
            </div>
            <aside class="guide-hero-aside" aria-label="Featured app">
                <div class="guide-product">
                    <img src="${app.displayIcon}" width="256" height="256" alt="${app.name} app icon" decoding="async">
                    <div>
                        <span class="guide-label">FEATURED TOOL</span>
                        <strong>${app.name}</strong>
                        <p>${app.description}</p>
                    </div>
                </div>
                <ul class="guide-facts">
${(page.facts || app.facts).map((fact) => `                    <li>${fact}</li>`).join('\n')}
                </ul>
            </aside>
        </section>

        <div id="article" class="article-shell">
            <aside class="article-rail" aria-label="On this page">
                <div class="article-rail-inner">
                    <p class="guide-label">ON THIS PAGE</p>
                    <nav>
${page.sections.map((section) => `                        <a href="#${section.id}">${section.title}</a>`).join('\n')}
                        <a href="#answers">Quick answers</a>
                    </nav>
                </div>
            </aside>

            <article class="article-body">
                <p class="guide-meta">By <a href="about.html">Nyxelium</a>, maker of ${app.name} · Updated <time datetime="${modifiedDate}">${modifiedDate}</time></p>
${page.sections.map((section, index) => `                <section id="${section.id}" class="article-section">
                    <p class="guide-label">${section.label}</p>
                    <h2>${section.title}</h2>
${section.body}
${page.cta && index === 1 ? `                    <div class="note"><p>${esc(page.cta)} <a href="${referralUrl('workflow')}" target="_blank" rel="noopener">Get ${app.name} on Google Play →</a></p></div>` : ''}
                </section>`).join('\n\n')}

                <section id="answers" class="article-section">
                    <p class="guide-label">05 · QUICK ANSWERS</p>
                    <h2>${page.ogTitle}, briefly.</h2>
                    <div class="quick-answers">
${page.faqs.map(([question, answer]) => `                        <div class="quick-answer">
                            <strong>${question}</strong>
                            <p>${answer}</p>
                        </div>`).join('\n')}
                    </div>
                </section>

                <aside class="related-guides" aria-label="Related guides">
                    <span class="guide-label">KEEP READING</span>
                    <div class="related-guide-grid">
${page.related.map((file) => `                        <a href="${file}"><strong>${relatedTitle(file)}</strong><span aria-hidden="true">→</span></a>`).join('\n')}
                    </div>
                </aside>

                <aside class="product-callout">
                    <img src="${app.displayIcon}" width="256" height="256" alt="" loading="lazy" decoding="async">
                    <div>
                        <span class="guide-label">TRY THE WORKFLOW</span>
                        <strong>${app.name}</strong>
                        <p>${esc(page.cta || app.description)}</p>
                        <p>${terms}</p>
                    </div>
                    <a class="btn btn-accent btn-sm" href="${referralUrl('footer')}" target="_blank" rel="noopener">Get ${app.name} on Google Play →</a>
                </aside>
            </article>
        </div>
    </main>

    <footer class="guide-footer">
        <div class="footer-bottom">
            <span class="footer-copy"><span class="mark" aria-hidden="true"></span>© 2026 NYXELIUM</span>
            <div class="footer-legal">
                <a href="guides.html">ALL GUIDES</a>
                <a href="index.html">STUDIO HOME</a>
                <a href="${app.privacyUrl}">${app.name.toUpperCase()} PRIVACY</a>
            </div>
            <span>UPDATED · OCTOBER 2026</span>
        </div>
    </footer>

    <script src="assets/js/main.js" defer></script>
</body>

</html>
`;
}

// Each older guide links into a relevant new workflow, not only the hub.
const additions = {
  'freelancer-time-tracker-android.html': 'export-time-tracking-csv-android.html',
  'pomodoro-study-timer-android.html': 'pomodoro-vs-stopwatch-timer.html',
  'private-time-tracker-no-account.html': 'how-to-do-a-time-audit.html',
  'houseplant-watering-schedule-app.html': 'plant-care-vacation-checklist.html',
  'plant-care-tracker-android.html': 'beginner-houseplant-care-checklist.html',
  'plant-light-placement-guide-app.html': 'organize-houseplants-by-room.html',
  'offline-idle-rpg-android.html': 'when-to-prestige-idle-game.html',
  'dungeon-keeper-game-android.html': 'pocket-cult-beginners-guide.html',
  'idle-game-no-forced-ads.html': 'idle-vs-clicker-vs-tycoon-games.html',
};
for (const page of pages) {
  if (additions[page.file]) page.related = [additions[page.file], ...page.related];
}
const seen = new Set();
for (const page of pages) {
  if (seen.has(page.file)) throw new Error(`Duplicate output: ${page.file}`);
  seen.add(page.file);
  await writeFile(resolve(root, page.file), render(page), 'utf8');
}

await syncAppGuideDiscovery(root, growthPages, apps);

console.log(`Generated ${pages.length} targeted SEO guides.`);
