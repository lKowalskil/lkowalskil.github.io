// Static attribution: no cookies, scripts, network requests or analytics SDK.
// Install attribution still requires compatible Play reports / app integration.
export function playLink(base, file, placement = 'article') {
  const url = new URL(base);
  if (url.origin !== 'https://play.google.com' || url.pathname !== '/store/apps/details' || !url.searchParams.get('id')) {
    throw new Error(`Not a Google Play app URL: ${base}`);
  }
  url.searchParams.set('referrer', new URLSearchParams({
    utm_source: 'nyxelium_website',
    utm_medium: 'referral',
    utm_campaign: file.replace(/\.html$/, ''),
    utm_content: placement,
  }).toString());
  return url.href;
}
