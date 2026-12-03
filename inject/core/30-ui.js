// Ortak arayüz parçaları: bildirim balonu, oynatıcı çubuğu düğmeleri, açılır paneller.

const R = window.__EZGI__;
if (R) {
  const UI = (R.ui = {});

  R.css(
    'core-ui',
    `
    .ezgi-toast-wrap { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 99999;
      display: flex; flex-direction: column; gap: 8px; align-items: center; pointer-events: none; }
    .ezgi-toast { background: rgba(30,30,30,.96); color: #fff; padding: 10px 16px; border-radius: 10px;
      font: 500 13px/1.4 SpotifyMixUI, CircularSp, "Segoe UI", sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,.45);
      border: 1px solid rgba(255,255,255,.08); animation: ezgi-in .18s ease-out; max-width: 70vw; }
    @keyframes ezgi-in { from { opacity: 0; transform: translateY(8px); } }
    .ezgi-btn { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px;
      border-radius: 50%; border: 0; background: transparent; color: var(--text-subdued, #b3b3b3);
      cursor: pointer; font-size: 18px; flex-shrink: 0; transition: background .15s, color .15s; }
    .ezgi-btn:hover { background: rgba(255,255,255,.1); color: #fff; }
    .ezgi-btn[data-active="true"] { color: #fff; }
    .ezgi-btn svg { width: 22px; height: 22px; fill: currentColor; }
    .ezgi-bar-slot { display: inline-flex; align-items: center; gap: 0; margin-right: 2px; }
    .ezgi-bar-slot .ezgi-btn { width: 36px; height: 36px; }
    .ezgi-bar-slot .ezgi-btn svg { width: 20px; height: 20px; }
    .ezgi-pop { position: fixed; z-index: 99998; background: #212121; color: #fff; border-radius: 12px; padding: 14px;
      box-shadow: 0 12px 40px rgba(0,0,0,.6); border: 1px solid rgba(255,255,255,.08);
      font: 13px/1.4 Roboto, sans-serif; min-width: 220px; }
    .ezgi-pop h4 { margin: 0 0 10px; font-size: 14px; font-weight: 600; }
    .ezgi-pop label { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 6px 0; }
    .ezgi-pop input[type=range] { accent-color: #1ed760; width: 150px; }
    .ezgi-pop select, .ezgi-pop button.ezgi-act { background: #333; color: #fff; border: 1px solid #444;
      border-radius: 8px; padding: 6px 10px; font: inherit; cursor: pointer; }
    .ezgi-pop button.ezgi-act:hover { background: #444; }
    `
  );

  let wrap;
  UI.toast = (msg, ms = 2600) => {
    if (!document.body) return;
    if (!wrap || !wrap.isConnected) {
      wrap = R.el('div', { class: 'ezgi-toast-wrap' });
      document.body.appendChild(wrap);
    }
    const t = R.el('div', { class: 'ezgi-toast' }, R.t(String(msg)));
    wrap.appendChild(t);
    setTimeout(() => t.remove(), ms);
  };
  R.commands.toast = (m) => UI.toast(String(m));

  const ICONS = {
    speed: 'M10 8v8l6-4-6-4zm9.4 2.6c.1.5.1.9.1 1.4s0 .9-.1 1.4l2 1.6-2 3.4-2.4-1c-.7.6-1.5 1-2.4 1.4l-.4 2.6h-4l-.4-2.6c-.9-.3-1.7-.8-2.4-1.4l-2.4 1-2-3.4 2-1.6C4 12.9 4 12.5 4 12s0-.9.1-1.4l-2-1.6 2-3.4 2.4 1c.7-.6 1.5-1 2.4-1.4L9.3 2.6h4l.4 2.6c.9.3 1.7.8 2.4 1.4l2.4-1 2 3.4-2.1 1.6z',
    download: 'M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z',
    eq: 'M10 20h4V4h-4v16zm-6 0h4v-8H4v8zM16 9v11h4V9h-4z',
    video: 'M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z',
    song: 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z',
    speaker: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z',
    cc: 'M19 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1z',
    hd: 'M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-8 12H9.5v-2h-2v2H6V9h1.5v2.5h2V9H11v6zm2-6h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4V9zm1.5 4.5h2v-3h-2v3z',
    mini: 'M19 11h-8v6h8v-6zm4 8V5a2 2 0 0 0-2-2H3a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h18a2 2 0 0 0 2-2zm-2 .02H3V4.97h18v14.05z',
    people: 'M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1 1.2.8 2 2 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z',
    lyrics: 'M3 5h13v2H3V5zm0 4h13v2H3V9zm0 4h9v2H3v-2zm15-1.8V3h4v2h-2v9.5a3 3 0 1 1-2-2.8z',
    tune: 'M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z',
    settings: 'M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.3 7.3 0 0 0-1.7-1L15 3h-4l-.4 2.7c-.6.3-1.2.6-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1L11 21h4l.4-2.7c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5-2.2-1.8zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  };
  UI.icon = (name) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', ICONS[name] || ICONS.settings);
    svg.appendChild(p);
    return svg;
  };

  /**
   * Oynatıcı çubuğunun sağ tarafına düğme ekler. Döndürülen fonksiyon düğmeyi kaldırır.
   * order: küçük sayı daha solda.
   */
  const slotButtons = new Map();
  const ensureSlot = () => {
    // Spotify: sağdaki denetimlerde ses çubuğunun hemen soluna
    const vol = document.querySelector('[data-testid="now-playing-bar"] [data-testid="volume-bar"]');
    const right = vol && vol.parentElement;
    if (!right) return null;
    let slot = right.querySelector('.ezgi-bar-slot');
    if (!slot) {
      slot = R.el('div', { class: 'ezgi-bar-slot' });
      right.insertBefore(slot, vol);
    }
    return slot;
  };
  const renderSlot = () => {
    const slot = ensureSlot();
    if (!slot) return;
    const sorted = [...slotButtons.values()].sort((a, b) => a.order - b.order);
    for (const b of sorted) if (b.el.parentNode !== slot || true) slot.appendChild(b.el);
  };
  // Çubukta yer dar: "menu" işaretli düğmeler tek bir "Ezgi" menüsünde toplanır.
  const menuItems = new Map();
  let moreBtn = null;
  const syncMore = () => {
    if (menuItems.size && !moreBtn) {
      moreBtn = R.el('button', { class: 'ezgi-btn', title: 'Ezgi araçları', 'aria-label': 'Ezgi araçları', 'data-ezgi': 'more' });
      moreBtn.appendChild(UI.icon('tune'));
      moreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        UI.popover(moreBtn, (pop) => {
          pop.append(R.el('h4', {}, 'Ezgi araçları'));
          const items = [...menuItems.values()].sort((a, b) => a.order - b.order);
          for (const it of items) {
            const row = R.el('button', { class: 'ezgi-menu-row' + (it.el.dataset.active === 'true' ? ' on' : '') });
            row.append(UI.icon(it.icon), R.el('span', {}, it.el.title || it.title));
            row.addEventListener('click', (ev) => {
              if (openPop) openPop.close();
              it.onClick && it.onClick(ev, moreBtn);
            });
            pop.append(row);
          }
        });
      });
      slotButtons.set('__more', { el: moreBtn, order: 999 });
      renderSlot();
    } else if (!menuItems.size && moreBtn) {
      slotButtons.delete('__more');
      moreBtn.remove();
      moreBtn = null;
    }
  };
  R.css(
    'core-ui-menu',
    `.ezgi-menu-row { display: flex; align-items: center; gap: 12px; width: 100%; background: none; border: 0; color: #eee;
       padding: 8px 10px; border-radius: 8px; cursor: pointer; font: 13px Roboto, sans-serif; text-align: left; }
     .ezgi-menu-row:hover { background: rgba(255,255,255,.08); }
     .ezgi-menu-row.on { color: #ff6b74; }
     .ezgi-menu-row svg { width: 20px; height: 20px; fill: currentColor; flex-shrink: 0; }`
  );

  UI.barButton = ({ id, icon, title, order = 50, onClick, menu = false }) => {
    const el = R.el('button', { class: 'ezgi-btn', title, 'aria-label': title, 'data-ezgi': id });
    el.appendChild(UI.icon(icon));
    if (menu) {
      menuItems.set(id, { el, icon, title, order, onClick });
      syncMore();
      return {
        el,
        remove() {
          menuItems.delete(id);
          syncMore();
        },
      };
    }
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      onClick && onClick(e, el);
    });
    slotButtons.set(id, { el, order });
    R.player.ready.then(() => R.waitFor('[data-testid="now-playing-bar"] [data-testid="volume-bar"]').then(renderSlot));
    return {
      el,
      remove() {
        slotButtons.delete(id);
        el.remove();
      },
    };
  };
  // Oynatıcı çubuğu yeniden çizilirse düğmeleri geri koy
  setInterval(() => {
    if (slotButtons.size && !document.querySelector('.ezgi-bar-slot')) renderSlot();
  }, 2000);

  /** Bir düğmenin üstünde açılan panel. */
  let openPop = null;
  UI.popover = (anchor, build) => {
    if (openPop) {
      const same = openPop.anchor === anchor;
      openPop.close();
      if (same) return null;
    }
    const pop = R.el('div', { class: 'ezgi-pop' });
    build(pop);
    document.body.appendChild(pop);
    const r = anchor.getBoundingClientRect();
    const pr = pop.getBoundingClientRect();
    pop.style.left = Math.max(8, Math.min(window.innerWidth - pr.width - 8, r.left + r.width / 2 - pr.width / 2)) + 'px';
    pop.style.top = Math.max(8, r.top - pr.height - 10) + 'px';
    const onDoc = (e) => {
      if (!pop.contains(e.target) && !anchor.contains(e.target)) close();
    };
    const close = () => {
      pop.remove();
      document.removeEventListener('mousedown', onDoc, true);
      if (openPop && openPop.pop === pop) openPop = null;
    };
    setTimeout(() => document.addEventListener('mousedown', onDoc, true), 0);
    openPop = { pop, anchor, close };
    return openPop;
  };

  /** Eklenti ayarını kalıcı olarak değiştir (sayfa içi kontrollerden). */
  UI.saveOpt = (id, values) => R.invoke('set_plugin', { id, values }).catch((e) => console.warn(e));
}
