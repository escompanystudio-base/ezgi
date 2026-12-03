// Sızan sesli reklamı sessize al ("ad-mute"): reklam süresince ses öğesini kapatır, sonra geri açar.
const R = window.__EZGI__;
if (R) {
  let timer = null;
  let mutedByUs = false;
  const tick = () => {
    const m = R.player.media();
    if (!m) return;
    if (R.player.isAd()) {
      if (!m.muted) {
        m.muted = true;
        mutedByUs = true;
        R.emit('ad-muted');
      }
      // Reklam sesi kopya korumasız düz MP3: sonuna atlat, Spotify sıradaki şarkıya geçer.
      if (isFinite(m.duration) && m.duration > 0 && m.currentTime < m.duration - 0.3) {
        try {
          m.playbackRate = 16;
          m.currentTime = Math.max(m.currentTime, m.duration - 0.25);
          R.adsSkipped = (R.adsSkipped || 0) + 1;
        } catch (e) {}
      }
    } else if (mutedByUs) {
      m.muted = false;
      if (m.playbackRate !== 1) m.playbackRate = 1;
      mutedByUs = false;
      R.emit('ad-finished');
    }
  };
  R.plugin('ad-mute', {
    start() {
      timer = setInterval(tick, 300);
    },
    stop() {
      clearInterval(timer);
      const m = R.player.media();
      if (mutedByUs && m) m.muted = false;
      mutedByUs = false;
    },
  });
}
