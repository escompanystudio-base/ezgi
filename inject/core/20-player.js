// Oynatıcı köprüsü (Spotify web oynatıcısı): durum takibi, Rust'a bildirim, komutlar ve istekler.
// Spotify arayüzü kararlı data-testid etiketleri kullanır; ses öğesi play() çağrısında yakalanır.

const R = window.__EZGI__;
if (R) {
  const P = (R.player = {});
  const $ = (s, root) => (root || document).querySelector(s);
  const T = (id) => $(`[data-testid="${id}"]`);

  // --- ses öğesini yakala (Spotify öğeyi DOM'a eklemeden oluşturur) ---
  const media = new Set();
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) {
    if (!media.has(this)) {
      media.add(this);
      hookMedia(this);
    }
    P._media = this;
    return origPlay.apply(this, a);
  };
  P.media = () => {
    if (P._media) return P._media;
    for (const m of media) return m;
    return $('video, audio');
  };
  P.video = P.media; // Ritim eklentileriyle uyum için

  // --- Çalan parçanın kimliği: Spotify'ın canlı bağlantısındaki (dealer WebSocket) oynatıcı durumundan ---
  const OrigWS = window.WebSocket;
  const TRACK_RE = /"track":\{"uri":"spotify:(track|episode):([A-Za-z0-9]{22})"/;
  const sniff = (txt) => {
    if (typeof txt !== 'string' || txt.indexOf('spotify:') < 0) return;
    const m = txt.match(TRACK_RE);
    if (m) P.curUri = { type: m[1], id: m[2], at: Date.now() };
  };
  window.WebSocket = new Proxy(OrigWS, {
    construct(target, args) {
      const ws = new target(...args);
      try {
        ws.addEventListener('message', (e) => sniff(e.data));
      } catch (er) {}
      return ws;
    },
  });
  // Oynatıcı durumu bazen fetch yanıtlarıyla da gelir (track-playback, connect-state)
  const sniffResponse = (res, url) => {
    if (/track-playback|connect-state|player/.test(url) && res && res.clone) {
      res.clone().text().then(sniff).catch(() => {});
    }
  };

  // --- Web API erişim jetonu: sayfanın kendi isteklerinden yakala ---
  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      const h = (init && init.headers) || (input && input.headers);
      let auth = null;
      if (h) auth = typeof h.get === 'function' ? h.get('authorization') : h.authorization || h.Authorization;
      if (auth && /^Bearer /i.test(auth)) P.token = auth.slice(7);
    } catch (e) {}
    const url = String((input && input.url) || input || '');
    const p = origFetch.call(this, input, init);
    p.then((r) => sniffResponse(r, url)).catch(() => {});
    return p;
  };
  P.api = async (path, opts = {}) => {
    if (!P.token) throw new Error('Spotify oturumu hazır değil (giriş yapılmamış olabilir)');
    const res = await origFetch.call(window, 'https://api.spotify.com/v1' + path, {
      ...opts,
      headers: { authorization: 'Bearer ' + P.token, 'content-type': 'application/json', ...(opts.headers || {}) },
    });
    if (res.status === 204) return null;
    const txt = await res.text();
    if (!res.ok) throw new Error(`Spotify API ${res.status}: ${txt.slice(0, 120)}`);
    return txt ? JSON.parse(txt) : null;
  };

  // --- DOM yardımcıları ---
  const click = (el) => {
    if (el && !el.disabled) {
      el.click();
      return true;
    }
    return false;
  };
  // Spotify etiketi sürümle değişiyor: now-playing-widget, now-playing-widget-v2 ...
  P.widget = () => $('[data-testid^="now-playing-widget"]') || ($('[data-testid="now-playing-bar"] [data-testid="context-item-info-title"]') || {}).parentElement || null;
  P.bar = () => T('now-playing-bar') || (P.widget() && P.widget().closest('footer, aside, [data-testid="now-playing-bar"]')) || P.widget();
  P.btn = (name) =>
    ({
      play: T('control-button-playpause'),
      next: T('control-button-skip-forward'),
      previous: T('control-button-skip-back'),
      shuffle: T('control-button-shuffle'),
      repeat: T('control-button-repeat'),
      like: $('[data-testid^="now-playing-widget"] [data-testid="add-button"]') || $('[data-testid^="now-playing-widget"] button[aria-checked]'),
      mute: T('volume-bar-toggle-mute-button'),
    })[name] || null;

  const parseTime = (t) => {
    if (!t) return 0;
    const p = t.trim().split(':').map(Number);
    return p.reduce((a, b) => a * 60 + (isFinite(b) ? b : 0), 0);
  };

  P.trackLink = () => {
    const w = P.widget();
    const a = w && (w.querySelector('[data-testid="context-item-info-title"] a') || w.querySelector('a[href*="/track/"], a[href*="/episode/"]'));
    return a ? a.getAttribute('href') || '' : '';
  };
  P.isAd = () => {
    // Reklam sırasında oynatıcı çubuğunda reklam etiketleri çıkar; reklam sesi adstudio adresinden gelir.
    if ($('[data-testid="now-playing-bar"] [data-testid="ad-link"], [data-testid="now-playing-bar"] [data-testid="context-item-info-ad-subtitle"], [data-testid="now-playing-bar"] [data-testid="ad-controls"]')) return true;
    const m = P._media;
    return !!(m && /adstudio|\/ads?\//i.test(m.currentSrc || m.src || ''));
  };
  P.likeStatus = () => {
    const b = P.btn('like');
    return b && b.getAttribute('aria-checked') === 'true' ? 'LIKE' : 'INDIFFERENT';
  };
  P.repeatMode = () => {
    const b = P.btn('repeat');
    if (!b) return 'NONE';
    const c = b.getAttribute('aria-checked');
    if (c === 'mixed') return 'ONE';
    if (c === 'true') {
      // Bazı sürümlerde "tek şarkı" durumu yalnızca etikette belirtilir
      return /bir|one|single|tek/i.test(b.getAttribute('aria-label') || '') && /devre dışı|disable/i.test(b.getAttribute('aria-label') || '') ? 'ONE' : 'ALL';
    }
    return 'NONE';
  };

  P.collect = () => {
    const m = P.media();
    const md = (navigator.mediaSession && navigator.mediaSession.metadata) || null;
    const w = P.widget();
    const titleEl = w && w.querySelector('[data-testid="context-item-info-title"]');
    const artists = w ? [...w.querySelectorAll('[data-testid="context-item-info-artist"], [data-testid="context-item-info-subtitles"] a')].map((a) => a.textContent.trim()) : [];
    const link = P.trackLink();
    let idm = link.match(/\/(track|episode)\/([A-Za-z0-9]{22})/);
    // Spotify başlığı albüme bağlıyor; parça kimliği Web API'den alınır (başlık eşleşirse)
    if (!idm && P.curUri) idm = [null, P.curUri.type, P.curUri.id];
    else if (!idm && P.cur && titleEl && P.cur.title === titleEl.textContent.trim()) idm = [null, P.cur.type, P.cur.id];
    const img = (w && w.querySelector('[data-testid="cover-art-image"], img')) || null;
    let art = (md && md.artwork && md.artwork.length && [...md.artwork].sort((a, b) => parseInt(b.sizes) - parseInt(a.sizes))[0].src) || (img && img.src) || '';
    const pos = T('playback-position');
    const dur = T('playback-duration');
    const playBtn = P.btn('play');
    const playLabel = (playBtn && playBtn.getAttribute('aria-label')) || '';
    // Dil bağımsız: düğme "Duraklat/Pause" demiyorsa çalmıyordur
    const domPaused = playBtn ? !/duraklat|pause|pausar|pausieren/i.test(playLabel) : true;
    const vol = T('volume-bar') && T('volume-bar').querySelector('input[type=range]');
    let volume = vol ? Math.round(+vol.value * (+vol.max <= 1 ? 100 : 1)) : m ? Math.round(m.volume * 100) : 100;
    const muteBtn = P.btn('mute');
    const muted = muteBtn ? /aç|unmute/i.test(muteBtn.getAttribute('aria-label') || '') : !!(m && m.muted);
    const duration = m && isFinite(m.duration) && m.duration > 0 ? m.duration : parseTime(dur && dur.textContent);
    const elapsed = m && isFinite(m.currentTime) && m.currentTime > 0 ? m.currentTime : parseTime(pos && pos.textContent);
    const title = (titleEl && titleEl.textContent.trim()) || (md && md.title) || '';
    const kind = idm ? idm[1] : '';
    const id = idm ? idm[2] : '';
    return {
      videoId: id,
      playlistId: '',
      title,
      alternativeTitle: '',
      artist: artists.join(', ') || (md && md.artist) || '',
      album: (md && md.album) || '',
      year: '',
      imageUrl: art,
      url: id ? `https://open.spotify.com/${kind}/${id}` : '',
      duration,
      elapsed,
      isPaused: m ? m.paused : domPaused,
      hasSong: !!title,
      volume,
      muted,
      likeStatus: P.likeStatus(),
      repeat: P.repeatMode(),
      shuffle: (P.btn('shuffle') || { getAttribute: () => '' }).getAttribute('aria-checked') === 'true',
      mediaType: kind,
      isAd: P.isAd(),
      views: 0,
      uploadDate: '',
    };
  };

  // --- Rust'a bildirim ---
  let last = null;
  let lastSent = 0;
  let trackTimer = null;
  let trackKey = '';
  const send = (change) => {
    const s = P.collect();
    if (change === 'tick' && s.title && s.videoId + '|' + s.title !== trackKey) onTrackMaybe();
    last = s;
    lastSent = Date.now();
    P.state = s;
    R.emit('state', { change, state: s });
    R.invoke('player_update', { change, player: s }).catch(() => {});
  };
  P.send = send;
  // Şu an çalan parçanın kimliği (Web API)
  P.fetchCurrent = async () => {
    try {
      const r = await P.api('/me/player/currently-playing?additional_types=episode');
      const it = r && r.item;
      if (it && it.id) P.cur = { id: it.id, type: it.type === 'episode' ? 'episode' : 'track', title: it.name };
    } catch (e) {}
  };
  const onTrackMaybe = () => {
    clearTimeout(trackTimer);
    trackTimer = setTimeout(async () => {
      const t0 = P.collect();
      // Kimlik canlı bağlantıdan gelmediyse (nadiren) Web API ile dene
      if (t0.title && !t0.videoId && (!P.cur || P.cur.title !== t0.title)) await P.fetchCurrent();
      const s = P.collect();
      const key = s.videoId + '|' + s.title;
      if (s.title && key !== trackKey) {
        trackKey = key;
        send('track');
        R.emit('track', P.state);
      }
    }, 450);
  };

  function hookMedia(m) {
    m.addEventListener('play', () => send('playpause'));
    m.addEventListener('pause', () => send('playpause'));
    m.addEventListener('seeked', () => send('seek'));
    m.addEventListener('volumechange', () => send('meta'));
    m.addEventListener('loadedmetadata', onTrackMaybe);
    m.addEventListener('durationchange', onTrackMaybe);
    m.addEventListener('timeupdate', () => {
      if (Date.now() - lastSent >= 1000) send('tick');
      R.emit('time', m.currentTime);
    });
    m.addEventListener('ended', () => R.emit('ended'));
    R.emit('video', m);
  }

  // Oynatıcı çubuğu hazır olunca DOM değişikliklerini izle (başlık, beğeni, karıştır, tekrar).
  P.ready = new Promise((resolve) => {
    const tryHook = () => {
      const w = P.widget();
      if (!w || !P.btn('play')) return false;
      const bar = P.bar() || document.body;
      new MutationObserver(() => {
        const s = P.collect();
        if (!last) return send('meta');
        if (s.title !== last.title || s.videoId !== last.videoId) onTrackMaybe();
        if (s.likeStatus !== last.likeStatus || s.repeat !== last.repeat || s.shuffle !== last.shuffle || s.isPaused !== last.isPaused || s.isAd !== last.isAd) send('meta');
      }).observe(bar, { attributes: true, subtree: true, childList: true, characterData: true, attributeFilter: ['aria-checked', 'aria-label', 'href', 'disabled', 'src'] });
      resolve(w);
      R.emit('ready', w);
      onTrackMaybe();
      return true;
    };
    if (tryHook()) return;
    const obs = new MutationObserver(() => tryHook() && obs.disconnect());
    const start = () => obs.observe(document.documentElement, { childList: true, subtree: true });
    if (document.documentElement) start();
    else document.addEventListener('DOMContentLoaded', start);
  });
  // Ses öğesi yokken de (ör. Connect ile başka cihazda çalarken) durumu düzenli gönder
  setInterval(() => {
    if (Date.now() - lastSent > 2000 && P.widget()) send('tick');
  }, 1000);

  // Gezinmeleri kaydet
  let lastUrl = '';
  setInterval(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      R.invoke('nav_update', { url: lastUrl }).catch(() => {});
      R.emit('navigate', lastUrl);
    }
  }, 1000);

  // --- React kontrollü <input type=range> değerini değiştir ---
  const setRange = (input, value) => {
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };

  P.setVolume = (vol) => {
    vol = Math.max(0, Math.min(100, Math.round(vol)));
    const input = T('volume-bar') && T('volume-bar').querySelector('input[type=range]');
    if (input) {
      const max = +input.max || 1;
      setRange(input, max <= 1 ? vol / 100 : (vol / 100) * max);
    } else if (P.media()) P.media().volume = vol / 100;
    setTimeout(() => send('meta'), 150);
    return vol;
  };

  P.seek = async (sec) => {
    sec = Math.max(0, +sec || 0);
    const input = T('playback-progressbar') && T('playback-progressbar').querySelector('input[type=range]');
    if (input) {
      const max = +input.max;
      const s = P.collect();
      // Değer milisaniye ya da saniye olabilir; süreye göre ölçekle
      const scale = s.duration > 0 && max > s.duration * 10 ? 1000 : 1;
      setRange(input, Math.round(sec * scale));
      return;
    }
    try {
      await P.api(`/me/player/seek?position_ms=${Math.round(sec * 1000)}`, { method: 'PUT' });
    } catch (e) {
      console.warn('[Ezgi] sarma başarısız', e);
    }
  };

  P.webDeviceId = async () => {
    const d = await P.api('/me/player/devices');
    const devs = (d && d.devices) || [];
    const web = devs.find((x) => x.is_active && /web/i.test(x.name + x.type)) || devs.find((x) => /web player|ezgi|edge|chrome/i.test(x.name)) || devs.find((x) => x.is_active);
    return web && web.id;
  };

  // Belirli bir şarkıyı çal: şarkı sayfasına git ve oradaki büyük çal düğmesine bas (Web API sınırına takılmaz).
  P.playUri = async (uri, positionSec) => {
    const m = String(uri).match(/spotify:(track|episode):([A-Za-z0-9]{22})/);
    if (!m) throw new Error('geçersiz Spotify adresi');
    const path = `/${m[1]}/${m[2]}`;
    if (!location.pathname.endsWith(path)) {
      history.pushState({}, '', path);
      window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
    }
    const sel = '[data-testid="action-bar-row"] [data-testid="play-button"], [data-testid="action-bar"] [data-testid="play-button"]';
    let btn = null;
    for (let i = 0; i < 40 && !btn; i++) {
      await new Promise((r) => setTimeout(r, 150));
      btn = $(sel);
    }
    if (!btn) throw new Error('şarkı sayfası açılamadı');
    const before = P.collect().title;
    btn.click();
    if (positionSec) {
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 150));
        const s2 = P.collect();
        if (s2.videoId === m[2] || (s2.title && s2.title !== before)) break;
      }
      await new Promise((r) => setTimeout(r, 400));
      P.seek(positionSec);
    }
  };
  P.navigateVideo = (id, _playlist, start) => P.playUri(`spotify:track:${id}`, start).catch((e) => console.warn('[Ezgi]', e));

  // --- komutlar ---
  const C = R.commands;
  C.play = () => {
    const s = P.collect();
    if (s.isPaused) click(P.btn('play'));
  };
  C.pause = () => {
    const s = P.collect();
    if (!s.isPaused) click(P.btn('play'));
  };
  C.playPause = () => click(P.btn('play'));
  C.next = () => click(P.btn('next'));
  C.previous = () => click(P.btn('previous'));
  C.seek = (sec) => P.seek(sec);
  C.seekBy = (d) => P.seek(P.collect().elapsed + (+d || 0));
  C.setVolume = (v) => P.setVolume(+v);
  C.volumeStep = (d) => P.setVolume(P.collect().volume + (+d || 0));
  C.toggleMute = () => click(P.btn('mute'));
  C.mute = () => !P.collect().muted && click(P.btn('mute'));
  C.unmute = () => P.collect().muted && click(P.btn('mute'));
  C.like = () => click(P.btn('like'));
  C.dislike = () => {}; // Spotify'da "beğenmeme" yok
  C.shuffle = () => click(P.btn('shuffle'));
  C.switchRepeat = (n) => {
    n = Math.max(1, Math.min(3, +n || 1));
    for (let i = 0; i < n; i++) click(P.btn('repeat'));
  };
  C.setRepeat = (mode) => {
    const order = ['NONE', 'ALL', 'ONE'];
    const want = order.indexOf(String(mode));
    if (want < 0) return;
    const cur = Math.max(0, order.indexOf(P.repeatMode()));
    for (let i = 0; i < (want - cur + 3) % 3; i++) click(P.btn('repeat'));
  };
  C.fullscreen = (on) => {
    if (on && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
    else if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  };
  C.navigate = (url) => {
    if (typeof url === 'string' && url.startsWith('https://open.spotify.com/')) location.href = url;
  };
  C.playVideo = (arg) => {
    const id = typeof arg === 'string' ? arg : arg && arg.videoId;
    if (id) P.navigateVideo(id, null, arg && arg.startSeconds);
  };
  C.refresh = () => send('meta');

  // --- istekler (Spotify Web API, sayfanın kendi oturumuyla) ---
  const Q = R.requests;
  const mapTrack = (t, i, sel) => ({
    index: i,
    videoId: t.id,
    title: t.name,
    artist: (t.artists || (t.show ? [t.show] : [])).map((a) => a.name).join(', '),
    duration: R.fmtTime((t.duration_ms || 0) / 1000),
    thumbnail: ((t.album || t.show || {}).images || [])[0]?.url || '',
    selected: !!sel,
  });
  Q.getQueue = async () => {
    const q = await P.api('/me/player/queue');
    const items = [];
    if (q && q.currently_playing) items.push(mapTrack(q.currently_playing, 0, true));
    for (const t of (q && q.queue) || []) items.push(mapTrack(t, items.length, false));
    return { items, autoPlaying: false, repeatMode: P.repeatMode() };
  };
  Q.getNextSong = async () => (await Q.getQueue()).items[1] || null;
  Q.addToQueue = async (args) => {
    const id = args && args.videoId;
    if (!id) throw new Error('videoId (Spotify parça kimliği) gerekli');
    const uri = id.startsWith('spotify:') ? id : `spotify:track:${id}`;
    await P.api(`/me/player/queue?uri=${encodeURIComponent(uri)}`, { method: 'POST' });
    return { ok: true };
  };
  Q.setQueueIndex = async ({ index }) => {
    for (let i = 0; i < Math.max(0, +index); i++) click(P.btn('next'));
    return { ok: true };
  };
  Q.moveQueue = () => {
    throw new Error('Spotify sıradaki şarkıların yerini değiştirmeye izin vermiyor');
  };
  Q.removeQueue = () => {
    throw new Error('Spotify sıradan şarkı çıkarmaya izin vermiyor');
  };
  Q.clearQueue = () => {
    throw new Error('Spotify sırayı temizlemeye izin vermiyor');
  };
  Q.search = async ({ query }) => P.api(`/search?type=track,album,artist,playlist&limit=20&q=${encodeURIComponent(String(query || ''))}`);
  Q.getFullscreen = () => ({ state: !!document.fullscreenElement });
  Q.getState = () => P.collect();
}
