// Single source of truth for the validator and for scripts/set-origin.mjs.
//
// Moving to a custom domain:
//   1. node scripts/set-origin.mjs https://nyxelium.com
//   2. node scripts/validate-seo.mjs
//   3. Push, then set the domain in GitHub > Settings > Pages (this adds CNAME).
// The static pages carry absolute URLs because canonicals, Open Graph tags and
// the sitemap require them, so step 1 rewrites those along with this constant.
export const SITE_ORIGIN = 'https://lkowalskil.github.io';

export const VERIFICATION_FILE = 'google54b3a0eff6175f9b.html';

export const APPS = {
  chrono: {
    appStoreId: '6839404617',
    playId: 'com.nyxelium.chronotimetracker',
    // Every page about the app: each needs the Smart App Banner and both stores.
    pages: [
      'offline-time-tracker-android.html',
      'freelancer-time-tracker-android.html',
      'privacy-policy-chrono.html',
      'chrono-ios-privacy.html',
      'terms-chrono.html',
    ],
  },
  mossby: {
    appStoreId: '6838866690',
    playId: 'com.nyxelium.mossby',
    pages: [
      'plant-watering-reminder-android.html',
      'plant-care-vacation-checklist.html',
      'privacy-policy-mossby.html',
      'mossby-support.html',
      'terms-mossby.html',
    ],
  },
};

// Pages that promote both apps. iOS shows one banner per page, so these carry
// store buttons for each app and no banner.
export const MULTI_APP_PAGES = ['index.html', 'guides.html', 'about.html'];

export const CORE_PAGES = [
  'index.html',
  'guides.html',
  'about.html',
  'privacy-policy.html',
  '404.html',
];

// Guides and product pages: each must have a card on guides.html.
export const GUIDE_PAGES = [
  'offline-time-tracker-android.html',
  'freelancer-time-tracker-android.html',
  'plant-watering-reminder-android.html',
  'plant-care-vacation-checklist.html',
  'pocket-cult.html',
  'offline-audio-to-text-android.html',
];

// Policies, terms and support: each must be linked from privacy-policy.html.
export const LEGAL_PAGE = /^(?:privacy-policy-.+|terms-.+|.+-support(?:-[a-z]{2})?|chrono-ios-privacy)\.html$/;

// Policies for apps that are not released yet. They stay public, indexable and
// linked from privacy-policy.html, but nobody searches for them, so they are
// left out of the sitemap. Remove an entry when its app ships.
export const SITEMAP_EXCLUDED = [
  'privacy-policy-hexbrew.html',
  'privacy-policy-nuzzle.html',
  'privacy-policy-rovewick.html',
];
