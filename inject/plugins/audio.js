// Ses eklentileri (Spotify): hassas ses kontrolü ve ses çıkış cihazı.
// Not: Spotify parçaları kopya korumalı (DRM) olduğundan tarayıcı sesi işlemeye izin vermez;
// ekolayzır/görselleştirici gibi eklentiler bu yüzden yoktur.
const R = window.__EZGI__;
if (R) {
  // ---------- precise-volume ----------
  {
    let hud = null;
    let hudTimer = null;
    let wheel = null;
    let keys = null;
    const showHud = (vol) => {
      if (!R.opts('precise-volume').showHud) return;
      if (!hud || !hud.isConnected) {
        hud = R.el('div', { style: { position: 'fixed', top: '80px', left: '50%', transform: 'translateX(-50%)', zIndex: 99999,
          background: 'rgba(0,0,0,.78)', color: '#fff', padding: '10px 18px', borderRadius: '10px', font: '600 15px sans-serif',
          pointerEvents: 'none', transition: 'opacity .3s' } });
        document.body.appendChild(hud);
      }
      hud.textContent = `🔊 ${Math.round(vol)}%`;
      hud.style.opacity = '1';
      clearTimeout(hudTimer);
      hudTimer = setTimeout(() => hud && (hud.style.opacity = '0'), 900);
    };
    const step = (dir) => {
      const s = +R.opts('precise-volume').steps || 2;
      showHud(R.player.setVolume(R.player.collect().volume + dir * s));
    };
    R.plugin('precise-volume', {
      start() {
        wheel = (e) => {
          const bar = e.target.closest && e.target.closest('[data-testid="volume-bar"], [data-testid="now-playing-bar"], footer');
          if (!bar) return;
          e.preventDefault();
          step(e.deltaY < 0 ? 1 : -1);
        };
        keys = (e) => {
          if (!R.opts('precise-volume').arrowsShortcut) return;
          const t = e.target;
          if (t && (t.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(t.tagName))) return;
          if (e.key === 'ArrowUp' && !e.ctrlKey && !e.altKey) { e.preventDefault(); step(1); }
          else if (e.key === 'ArrowDown' && !e.ctrlKey && !e.altKey) { e.preventDefault(); step(-1); }
        };
        window.addEventListener('wheel', wheel, { passive: false, capture: true });
        window.addEventListener('keydown', keys, true);
      },
      stop() {
        window.removeEventListener('wheel', wheel, { capture: true });
        window.removeEventListener('keydown', keys, true);
      },
    });
  }

  // ---------- custom-output-device ----------
  {
    let btn = null;
    let offVideo = null;
    const setSink = async (label) => {
      const m = R.player.media();
      if (!m || !m.setSinkId) return false;
      const devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput');
      const d = label ? devs.find((x) => x.label === label) : null;
      await m.setSinkId(d ? d.deviceId : '');
      return true;
    };
    const pick = (label) => setSink(label).catch((e) => R.ui.toast(R.tf('Ses cihazı değiştirilemedi: {e}', { e: e.message })));
    R.plugin('custom-output-device', {
      start(o) {
        offVideo = R.on('video', () => R.opts('custom-output-device').deviceLabel && pick(R.opts('custom-output-device').deviceLabel));
        if (o.deviceLabel) pick(o.deviceLabel);
        btn = R.ui.barButton({
          id: 'output', menu: true, icon: 'speaker', title: 'Ses çıkış cihazı', order: 40,
          onClick: async (e, el) => {
            let devs = [];
            try {
              devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput');
              if (devs.length && !devs[0].label) {
                const s = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null);
                if (s) s.getTracks().forEach((t) => t.stop());
                devs = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'audiooutput');
              }
            } catch (err) {}
            R.ui.popover(el, (pop) => {
              const cur = R.opts('custom-output-device').deviceLabel || '';
              pop.append(R.el('h4', {}, 'Ses çıkış cihazı'));
              const all = [{ label: '', name: 'Varsayılan cihaz' }].concat(devs.filter((d) => d.deviceId !== 'default').map((d) => ({ label: d.label, name: d.label || 'Bilinmeyen cihaz' })));
              for (const d of all) {
                pop.append(R.el('button', { class: 'ezgi-act', style: { display: 'block', width: '100%', margin: '4px 0', textAlign: 'left', outline: d.label === cur ? '2px solid #1ed760' : '' },
                  onclick: async () => { if (await pick(d.label)) { R.ui.saveOpt('custom-output-device', { deviceLabel: d.label }); R.ui.toast(R.tf('Çıkış: {name}', { name: R.t(d.name) })); } } }, d.name));
              }
            });
          },
        });
      },
      update(o) { pick(o.deviceLabel); },
      stop() {
        btn && btn.remove();
        offVideo && offVideo();
        setSink('').catch(() => {});
      },
    });
  }
}
