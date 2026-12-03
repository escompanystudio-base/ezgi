// Çalma (Spotify): açılışta otomatik oynatmayı engelle.
const R = window.__EZGI__;
if (R) {
  let off = null;
  let applied = false;
  R.plugin('disable-autoplay', {
    start() {
      off = R.on('video', (m) => {
        if (applied) return;
        applied = true;
        const stop = () => R.commands.pause();
        if (!m.paused) stop();
        else m.addEventListener('play', stop, { once: true });
        setTimeout(() => m.removeEventListener('play', stop), 6000);
      });
    },
    stop() {
      off && off();
    },
  });
}
