// Görsel eklentiler: görselleştirici, albüm rengi teması, ambiyans modu, saat, saydam pencere (CSS).
const R = window.__EZGI__;
if (R) {
  // Kapaktan baskın rengi çıkar (sayfa içinden, CORS'suz <img> ile)
  const colorCache = new Map();
  R.dominantColor = (url) =>
    new Promise((resolve) => {
      if (!url) return resolve(null);
      if (colorCache.has(url)) return resolve(colorCache.get(url));
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas');
          c.width = c.height = 32;
          const g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(img, 0, 0, 32, 32);
          const d = g.getImageData(0, 0, 32, 32).data;
          // doygunluğu yüksek pikselleri tercih eden basit ağırlıklı ortalama
          let r = 0, gg = 0, b = 0, w = 0;
          for (let i = 0; i < d.length; i += 4) {
            const R1 = d[i], G1 = d[i + 1], B1 = d[i + 2];
            const max = Math.max(R1, G1, B1), min = Math.min(R1, G1, B1);
            const sat = max ? (max - min) / max : 0;
            const lum = (max + min) / 510;
            const wt = 0.05 + sat * sat * (lum > 0.1 && lum < 0.92 ? 1 : 0.1);
            r += R1 * wt; gg += G1 * wt; b += B1 * wt; w += wt;
          }
          const col = [Math.round(r / w), Math.round(gg / w), Math.round(b / w)];
          colorCache.set(url, col);
          resolve(col);
        } catch (e) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });

  // ---------- album-color-theme ----------
  {
    let off = null;
    const apply = async (s) => {
      const c = await R.dominantColor((s && s.imageUrl) || (R.player.state && R.player.state.imageUrl));
      if (!c) return;
      const k = +R.opts('album-color-theme').intensity || 0.6;
      const mix = (f) => c.map((x) => Math.round(x * f));
      const dark = mix(0.18 * k + 0.05);
      const mid = mix(0.32 * k + 0.08);
      const bright = c;
      R.css(
        'album-color-theme',
        `.encore-dark-theme, .encore-dark-theme .encore-base-set, .encore-dark-theme .encore-over-media-set {
          --background-base: rgb(${dark.join(',')}) !important;
          --background-highlight: rgb(${mid.join(',')}) !important;
          --background-press: rgb(${mid.join(',')}) !important;
          --background-elevated-base: rgb(${mid.join(',')}) !important;
          --background-elevated-highlight: rgb(${bright.map((x) => Math.round(x * 0.45)).join(',')}) !important;
          --essential-bright-accent: rgb(${bright.join(',')}) !important;
          --background-tinted-base: rgba(${bright.join(',')}, .12) !important;
        }
        body, #main, .Root { background: linear-gradient(180deg, rgb(${mid.join(',')}) 0%, rgb(${dark.join(',')}) 60%) !important; transition: background .8s; }
        [data-testid="now-playing-bar"], footer { background: rgb(${mid.join(',')}) !important; transition: background .8s; }
        [data-testid="progress-bar"] { --fg-color: rgb(${bright.join(',')}) !important; }`
      );
      R.emit('album-color', c);
    };
    R.plugin('album-color-theme', {
      start() {
        off = R.on('track', apply);
        R.player.ready.then(() => apply());
      },
      update() {
        apply();
      },
      stop() {
        off && off();
        R.css('album-color-theme', '');
      },
    });
  }

  // ---------- ambient-mode ----------
  {
    let off = null;
    const apply = (s) => {
      const o = R.opts('ambient-mode');
      const img = (s && s.imageUrl) || (R.player.state && R.player.state.imageUrl);
      if (!img) return;
      const sz = (+o.size || 100) / 100;
      R.css(
        'ambient-mode',
        `main { position: relative; }
         main::after { content: ""; position: absolute; inset: -10%; pointer-events: none; z-index: 2;
           background: url("${img.replace(/"/g, '')}") center / cover no-repeat; transform: scale(${sz});
           filter: blur(${+o.blur || 100}px) saturate(1.5); opacity: ${(+o.opacity || 0.6) * 0.45}; mix-blend-mode: screen;
           transition: background-image .8s, opacity .6s; }
         ${o.fullscreen ? '' : ':fullscreen main::after { display: none; }'}`
      );
    };
    R.plugin('ambient-mode', {
      start() {
        off = R.on('track', apply);
        R.player.ready.then(() => apply());
      },
      update() {
        apply();
      },
      stop() {
        off && off();
        R.css('ambient-mode', '');
      },
    });
  }

  // ---------- clock ----------
  {
    let el = null;
    let timer = null;
    const render = () => {
      if (!el) return;
      const o = R.opts('clock');
      el.textContent = new Date().toLocaleTimeString('tr-TR', {
        hour: '2-digit', minute: '2-digit', second: o.seconds ? '2-digit' : undefined, hour12: !!o.hour12,
      });
      if (!el.isConnected) mount();
    };
    const mount = async () => {
      const nav = await R.waitFor('#global-nav-bar');
      if (!nav || !el) return;
      // Profil resmiyle aynı düğme grubunun başına ("Uygulamayı Yükle", zil, arkadaşlar, profil)
      const anchor = nav.querySelector('[data-testid="user-widget-link"], [data-testid="login-button"]');
      const right = (anchor && anchor.parentElement) || nav.lastElementChild || nav;
      right.insertBefore(el, right.firstChild);
      Object.assign(el.style, { alignSelf: 'center', display: 'flex', alignItems: 'center' });
    };
    R.plugin('clock', {
      start() {
        el = R.el('div', { class: 'ezgi-clock', style: { font: '700 15px SpotifyMixUI, CircularSp, sans-serif', color: 'var(--text-base, #fff)', margin: '0 16px', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } });
        mount();
        render();
        timer = setInterval(render, 1000);
      },
      update: render,
      stop() {
        clearInterval(timer);
        el && el.remove();
        el = null;
      },
    });
  }

  // ---------- transparent-player (sayfa tarafı; pencere efekti Rust'ta) ----------
  R.plugin('transparent-player', {
    start(o) {
      const a = Math.max(0, Math.min(1, +o.opacity));
      R.css(
        'transparent-player',
        `html, body, #main, .Root { background: transparent !important; }
         html { background: rgba(0,0,0,${a * 0.6}) !important; }
         .encore-dark-theme, .encore-dark-theme .encore-base-set {
           --background-base: rgba(18,18,18,${a}) !important;
           --background-highlight: rgba(40,40,40,${a}) !important;
           --background-elevated-base: rgba(32,32,32,${a}) !important;
         }
         [data-testid="now-playing-bar"], footer, #global-nav-bar { background: rgba(0,0,0,${a * 0.8}) !important; }`
      );
    },
    stop() {
      R.css('transparent-player', '');
    },
  });
}
