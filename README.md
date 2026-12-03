# Ezgi

Spotify için **Rust (Tauri v2)** ile yazılmış, hafif ve eklentili masaüstü istemcisi. Ritim'in (YouTube Music
istemcisi) kardeş projesidir; Spotify web oynatıcısını kendi penceresinde açar ve üzerine eklentiler ekler.

- Electron yok: Windows'un kendi **WebView2** motoru kullanılır (Widevine destekli), uygulama ~9 MB.
- Ücretsiz Spotify hesabıyla çalışır; reklamları engellemeye ve sızanları atlatmaya çalışır.
- Tüm eklentiler **Ayarlar** penceresinden (`Ctrl+,`) açılıp kapatılır. Arayüz Türkçe ve İngilizce.

<p align="center">
  <img src="docs/screenshots/demo.gif" width="760" alt="Ezgi: Spotify ana sayfası, popüler şarkılar ve albüm sayfası">
</p>

<p align="center">
  <img src="docs/screenshots/kesfet.jpg" width="420" alt="Ana sayfa: popüler radyolar ve listeler">
  <img src="docs/screenshots/album.jpg" width="420" alt="Albüm sayfası">
</p>

## Çalıştırma

```powershell
cd src-tauri
cargo run              # geliştirme sürümü
cargo build --release  # optimize sürüm: src-tauri\target\release\ezgi.exe
```

İlk açılışta Spotify hesabınla giriş yapman gerekir (oturum kaydedilir).

## Eklentiler (26)

| Kategori | Eklentiler |
|---|---|
| Reklam ve gizlilik | Reklam ve izleme engelleyici · Reklam atlatıcı (sızan sesli reklamı sessize alıp sonuna atlatır) |
| Ses | Hassas ses kontrolü · Ses çıkış cihazı |
| Çalma | Otomatik oynatmayı kapat |
| Şarkı sözleri | Senkron sözler (LRCLIB, satıra tıklayınca atlar) · Genius sözleri |
| Görünüm | Albüm rengi teması · Ambiyans · Bulanık üst çubuk · Saat · Uygulama içi menü · Saydam pencere (Mica/Akrilik) · Mini oynatıcı · Performans iyileştirme |
| Entegrasyonlar | Discord Rich Presence · Last.fm + ListenBrainz · Bildirimler · API sunucusu (Pear uyumlu /api/v1) · Birlikte dinle (internet/yerel ağ) · Tuna (OBS) · Lumia Stream |
| Sistem | Genel kısayollar + Windows medya paneli + medya tuşları · Görev çubuğu düğmeleri ve ilerleme · Güncelleyici · Kimlik doğrulamalı SOCKS5 proxy |

Ayrıca: sistem tepsisi, tepsiye küçültme, bilgisayar açılınca başlatma, yakınlaştırma, özel CSS, tek örnek kilidi.

## Ritim'den farkları ve sınırlar

- **Spotify parçaları kopya korumalıdır (DRM).** Tarayıcı korumalı sesi işlemeye izin vermediği için ekolayzır,
  ses sıkıştırıcı, görselleştirici, sessizlik atlama ve üstel ses yoktur. Crossfade ve ses dengeleme Spotify'ın kendi
  ayarlarında bulunur.
- **İndirici yoktur:** Spotify şarkılarını indirmek kopya korumasını kırmak anlamına gelir.
- **Reklamlar** Spotify'ın çalma akışının içinde gelir. Ezgi reklam isteklerini ve afişleri engeller; yine de gelen sesli
  reklamı tanıyıp sessize alır ve sonuna atlatır. Spotify yöntemini değiştirirse güncelleme gerekebilir.
- **Discord:** Discord'un kendi Spotify bağlantısı açıksa zaten görünürsün. Bu eklenti kendi Discord uygulama
  kimliğinle çalışır.
- **Spotify Web API** web oynatıcısı jetonu için sık istek sınırı (429) uygular. Ezgi parça kimliğini ve şarkı açmayı
  API'ye bağlı olmadan yapar; API sunucusunun sıra/arama uçları ise bu sınıra takılabilir.

## API sunucusu

Varsayılan adres `http://127.0.0.1:26538`, yollar Pear Desktop'ın `/api/v1` sürümüyle aynıdır
(`/song`, `/play`, `/pause`, `/next`, `/previous`, `/seek-to`, `/volume`, `/like`, `/shuffle`, `/switch-repeat`,
`/queue`, `/search`, WebSocket `/api/v1/ws`). `videoId` alanı Spotify parça kimliğidir.

## Geliştirme ipucu

`EZGI_DEBUG_PORT=9231` ortam değişkeniyle başlatırsan sayfa Chrome DevTools protokolüyle incelenebilir.

## Lisans

MIT
