// Sadece CSS ile çalışan küçük eklentiler.
const R = window.__EZGI__;
if (R) {
  const cssPlugin = (id, css) =>
    R.plugin(id, {
      start: () => R.css(id, typeof css === 'function' ? css(R.opts(id)) : css),
      update: () => R.css(id, typeof css === 'function' ? css(R.opts(id)) : css),
      stop: () => R.css(id, ''),
    });

  cssPlugin(
    'blur-nav-bar',
    `#global-nav-bar { background: rgba(0,0,0,.35) !important; backdrop-filter: blur(18px) saturate(1.4) !important; -webkit-backdrop-filter: blur(18px) saturate(1.4) !important; }`
  );

  cssPlugin(
    'performance-improvement',
    (o) => `
    ${o.reduceAnimations !== false ? `*, *::before, *::after { animation-duration: .01ms !important; transition-duration: .05s !important; }
      [data-testid="carousel-scroller"] { scroll-behavior: auto !important; }` : ''}
    ${o.lazyThumbs !== false ? `[data-testid="component-shelf"], [data-testid="tracklist-row"], [data-testid="grid-container"] > div { content-visibility: auto; contain-intrinsic-size: auto 240px; }` : ''}
    `
  );
}
