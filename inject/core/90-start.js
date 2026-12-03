// Genel ayarlar (özel CSS) ve eklentilerin başlatılması.

const R = window.__EZGI__;
if (R) {
  const applyGeneral = () => {
    const g = (R.config && R.config.general) || {};
    R.css('custom-user', g.customCss || '');
  };
  R.on('config', applyGeneral);

  const start = () => {
    applyGeneral();
    // Eklentiler oynatıcı hazır olmadan da başlayabilir; oynatıcıya ihtiyaç duyanlar R.player.ready bekler.
    R.startAll();
    // Kaldığın yerden devam: duraklatılmış başlat
    const g = R.config.general || {};
    // Spotify uygulama açılınca kaldığı şarkıyı kendiliğinden çalmaz; ayrıca bir şey gerekmez.
    // Ayarlar kısayolu: Ctrl+,
    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === ',') {
        e.preventDefault();
        R.invoke('window_action', { action: 'settings' });
      }
    });
    console.info('[Ezgi] başladı', R.version, Object.keys(R.plugins).length, 'eklenti');
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
}
