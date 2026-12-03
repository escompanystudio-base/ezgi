// Reklam engelleyici ("do-not-track" eklentisi, sayfa tarafı) — Spotify web oynatıcısı.
// Sayfa betiklerinden önce çalışır: reklam ve izleme isteklerini keser, reklam afişlerini gizler.
// Sızan sesli reklamlar "ad-mute" eklentisiyle sessize alınır.

const R = window.__EZGI__;
if (R) {
  const o = R.opts('do-not-track');
  const on = !!o.enabled;

  if (on && o.blockAds !== false) {
    const BLOCK = [
      /\/ad-logic\//,
      /spclient\.wg\.spotify\.com\/ads\//,
      /\/ads\/v[0-9]+\//,
      /adeventtracker\.spotify\.com/,
      /\/gabo-receiver-service\/.*ad/i,
      /doubleclick\.net/,
      /googlesyndication\.com/,
      /googletagmanager\.com/,
      /google-analytics\.com/,
      /\/pagead\//,
    ];
    const blocked = (u) => {
      try {
        const s = String(u && u.url ? u.url : u);
        return BLOCK.some((re) => re.test(s));
      } catch (e) {
        return false;
      }
    };
    R.adBlocked = 0;
    const origFetch = window.fetch;
    window.fetch = function (input, init) {
      if (blocked(input)) {
        R.adBlocked++;
        return Promise.resolve(new Response('{}', { status: 200, headers: { 'content-type': 'application/json' } }));
      }
      return origFetch.call(this, input, init);
    };
    const origOpen = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      if (blocked(url)) {
        R.adBlocked++;
        url = 'data:application/json,{}';
      }
      return origOpen.call(this, method, url, ...rest);
    };
    const origBeacon = navigator.sendBeacon && navigator.sendBeacon.bind(navigator);
    if (origBeacon) navigator.sendBeacon = (url, data) => (blocked(url) ? true : origBeacon(url, data));
  }

  if (on && o.hideBanners !== false) {
    R.css(
      'adblock-cosmetic',
      `[data-testid="upgrade-button"], [data-testid="leaderboard-ad-wrapper"], [data-testid="leaderboard-ad-element"],
       [data-testid="embedded-ad"], [data-testid="ad-slot-container"], [data-testid="billboard-ad"],
       [data-testid="test-ref-div"], [data-testid="home-ads-container"], .Root__ads-container,
       a[href*="/premium"][class*="Button"], [aria-label="Premium'a geç"], [aria-label="Explore Premium"],
       [data-testid="sponsored-recommendation"] { display: none !important; }`
    );
  }
}
