// Arayüz eklentileri: geri/ileri okları, uygulama içi menü (başlık çubuğu), mini oynatıcı,
// albüm işlemleri, indirici düğmesi, birlikte dinle.
const R = window.__EZGI__;
if (R) {
  // ---------- in-app-menu (özel başlık çubuğu) ----------
  {
    const H = 32;
    let bar = null;
    let offColor = null;
    const act = (action) => R.invoke('window_action', { action });
    const menus = () => [
      ['Ezgi', [
        ['Ayarlar…', () => act('settings'), 'Ctrl+,'],
        ['Mini oynatıcı', () => act('mini')],
        null,
        ['Yeniden başlat', () => act('restart')],
        ['Çıkış', () => act('quit')],
      ]],
      ['Görünüm', [
        ['Yenile', () => act('reload'), 'F5'],
        ['Yakınlaştır', () => act('zoom-in'), 'Ctrl++'],
        ['Uzaklaştır', () => act('zoom-out'), 'Ctrl+-'],
        ['Gerçek boyut', () => act('zoom-reset'), 'Ctrl+0'],
        ['Tam ekran', () => R.commands.fullscreen(!document.fullscreenElement), 'F11'],
        ['Geliştirici araçları', () => act('devtools')],
      ]],
      ['Gezinme', [
        ['Geri', () => history.back(), 'Alt+←'],
        ['İleri', () => history.forward(), 'Alt+→'],
        ['Ana sayfa', () => act('home')],
      ]],
      ['Oynatıcı', [
        ['Oynat / duraklat', () => R.commands.playPause()],
        ['Sonraki', () => R.commands.next()],
        ['Önceki', () => R.commands.previous()],
        ['Şarkı sözleri', () => R.commands.toggleLyrics && R.commands.toggleLyrics()],
      ]],
    ];
    let openMenu = null;
    const closeMenu = () => {
      openMenu && openMenu.remove();
      openMenu = null;
    };
    const showMenu = (anchor, items) => {
      closeMenu();
      const r = anchor.getBoundingClientRect();
      const m = R.el('div', { class: 'ezgi-menu', style: { left: r.left + 'px', top: H + 'px' } });
      for (const it of items) {
        if (!it) m.append(R.el('hr'));
        else m.append(R.el('div', { class: 'ezgi-mi', onclick: () => { closeMenu(); it[1](); } }, R.el('span', {}, it[0]), R.el('kbd', {}, it[2] || '')));
      }
      document.body.appendChild(m);
      openMenu = m;
    };
    R.plugin('in-app-menu', {
      start(o) {
        R.css(
          'in-app-menu',
          `:root { --ezgi-tb: ${H}px; }
          .ezgi-titlebar { position: fixed; top: 0; left: 0; right: 0; height: ${H}px; z-index: 10000; display: flex; align-items: center;
            background: var(--ezgi-tb-bg, #0f0f0f); color: #ddd; font: 13px SpotifyMixUI, CircularSp, "Segoe UI", sans-serif; user-select: none; transition: background .6s; }
          .ezgi-titlebar .drag { flex: 1; height: 100%; }
          .ezgi-titlebar .logo { padding: 0 10px 0 12px; font-weight: 700; color: #fff; }
          .ezgi-titlebar .mb { padding: 0 10px; height: 100%; display: flex; align-items: center; cursor: default; }
          .ezgi-titlebar .mb:hover { background: rgba(255,255,255,.1); }
          .ezgi-titlebar .wc { width: 46px; height: 100%; border: 0; background: none; color: #ddd; font-size: 14px; cursor: default; }
          .ezgi-titlebar .wc:hover { background: rgba(255,255,255,.12); }
          .ezgi-titlebar .wc.x:hover { background: #e81123; color: #fff; }
          .ezgi-menu { position: fixed; z-index: 10001; background: #2a2a2a; border: 1px solid #3a3a3a; border-radius: 8px; padding: 4px;
            min-width: 230px; box-shadow: 0 10px 30px rgba(0,0,0,.5); font: 13px Roboto, sans-serif; color: #eee; }
          .ezgi-menu .ezgi-mi { display: flex; justify-content: space-between; padding: 7px 12px; border-radius: 5px; cursor: default; }
          .ezgi-menu .ezgi-mi:hover { background: #3d3d3d; }
          .ezgi-menu kbd { color: #999; font: inherit; }
          .ezgi-menu hr { border: 0; border-top: 1px solid #3a3a3a; margin: 4px 0; }
          #main { margin-top: ${H}px !important; height: calc(100vh - ${H}px) !important; }
          .Root { height: 100% !important; }`
        );
        bar = R.el('div', { class: 'ezgi-titlebar' });
        bar.append(R.el('div', { class: 'logo' }, 'Ezgi'));
        for (const [name, items] of menus()) {
          const mb = R.el('div', { class: 'mb' }, name);
          mb.addEventListener('click', () => (openMenu ? closeMenu() : showMenu(mb, items)));
          mb.addEventListener('mouseenter', () => openMenu && showMenu(mb, items));
          bar.append(mb);
        }
        const drag = R.el('div', { class: 'drag' });
        drag.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          if (e.detail === 2) act('maximize');
          else act('drag');
        });
        bar.append(drag,
          R.el('button', { class: 'wc', title: 'Küçült', onclick: () => act('minimize') }, '—'),
          R.el('button', { class: 'wc', title: 'Ekranı kapla', onclick: () => act('maximize') }, '▢'),
          R.el('button', { class: 'wc x', title: 'Kapat', onclick: () => act('close') }, '✕'));
        const mount = () => document.body && !bar.isConnected && document.body.appendChild(bar);
        mount();
        this._timer = setInterval(mount, 2000);
        this._doc = (e) => openMenu && !openMenu.contains(e.target) && !bar.contains(e.target) && closeMenu();
        document.addEventListener('mousedown', this._doc);
        this._keys = (e) => {
          if (e.key === 'F5') { e.preventDefault(); act('reload'); }
          if (e.key === 'F11') { e.preventDefault(); R.commands.fullscreen(!document.fullscreenElement); }
          if (e.ctrlKey && (e.key === '+' || e.key === '=')) { e.preventDefault(); act('zoom-in'); }
          if (e.ctrlKey && e.key === '-') { e.preventDefault(); act('zoom-out'); }
          if (e.ctrlKey && e.key === '0') { e.preventDefault(); act('zoom-reset'); }
        };
        window.addEventListener('keydown', this._keys);
        if (o.albumColor) {
          offColor = R.on('album-color', (c) => bar.style.setProperty('--ezgi-tb-bg', `rgb(${c.map((x) => Math.round(x * 0.25)).join(',')})`));
          R.on('track', async (s) => {
            if (!R.opts('in-app-menu').albumColor) return;
            const c = await R.dominantColor(s && s.imageUrl);
            if (c && bar) bar.style.setProperty('--ezgi-tb-bg', `rgb(${c.map((x) => Math.round(x * 0.25)).join(',')})`);
          });
        }
      },
      stop() {
        clearInterval(this._timer);
        bar && bar.remove();
        closeMenu();
        document.removeEventListener('mousedown', this._doc);
        window.removeEventListener('keydown', this._keys);
        offColor && offColor();
        R.css('in-app-menu', '');
      },
    });
  }

  // ---------- picture-in-picture (mini oynatıcı düğmesi) ----------
  {
    let btn = null;
    R.plugin('picture-in-picture', {
      start() {
        btn = R.ui.barButton({ id: 'mini', icon: 'mini', title: 'Mini oynatıcı', order: 60, menu: true, onClick: () => R.invoke('window_action', { action: 'mini' }) });
      },
      stop() {
        btn && btn.remove();
      },
    });
  }

}
