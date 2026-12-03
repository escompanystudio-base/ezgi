//! Doğrulamalı indirme (güncelleyici için): SHA-256 eşleşmezse dosya kabul edilmez.

use super::http;
use sha2::{Digest, Sha256};
use std::path::Path;
use tokio::io::AsyncWriteExt;

/// Dosyayı indirir, SHA-256'sını hesaplar ve beklenenle karşılaştırır.
pub async fn download_verified(url: &str, dest: &Path, expected_sha256: &str) -> Result<(), String> {
    let expected = expected_sha256.trim().to_lowercase();
    if expected.len() != 64 {
        return Err("geçerli bir SHA-256 özeti yok; indirme doğrulanamaz".into());
    }
    if let Some(dir) = dest.parent() {
        tokio::fs::create_dir_all(dir).await.map_err(|e| e.to_string())?;
    }
    // Yarım kalmış indirme varsa kaldığı yerden devam et (yavaş bağlantılar için).
    // Kesintide .part dosyası saklanır; özet her zaman dosyanın tamamı üzerinden hesaplanır.
    let tmp = dest.with_extension(format!("{}.part", &expected[..12]));
    let mut hasher = Sha256::new();
    let mut have: u64 = 0;
    if let Ok(existing) = tokio::fs::read(&tmp).await {
        have = existing.len() as u64;
        hasher.update(&existing);
    }
    let mut attempts = 0;
    loop {
        attempts += 1;
        let mut req = http().get(url).timeout(std::time::Duration::from_secs(3600));
        if have > 0 {
            req = req.header("Range", format!("bytes={have}-"));
        }
        let mut res = match req.send().await {
            Ok(r) => r,
            Err(e) if attempts < 5 => {
                log::warn!("indirme bağlantısı koptu ({e}), yeniden deneniyor");
                tokio::time::sleep(std::time::Duration::from_secs(3)).await;
                continue;
            }
            Err(e) => return Err(e.to_string()),
        };
        let status = res.status().as_u16();
        if status == 416 {
            break; // zaten tamamı inmiş
        }
        if !(status == 200 || status == 206) {
            return Err(format!("{url}: HTTP {status}"));
        }
        if status == 200 && have > 0 {
            // sunucu devam desteklemiyor: baştan başla
            have = 0;
            hasher = Sha256::new();
            let _ = tokio::fs::remove_file(&tmp).await;
        }
        let mut file = tokio::fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open(&tmp)
            .await
            .map_err(|e| e.to_string())?;
        let mut failed = None;
        loop {
            match res.chunk().await {
                Ok(Some(chunk)) => {
                    hasher.update(&chunk);
                    have += chunk.len() as u64;
                    file.write_all(&chunk).await.map_err(|e| e.to_string())?;
                }
                Ok(None) => break,
                Err(e) => {
                    failed = Some(e.to_string());
                    break;
                }
            }
        }
        file.flush().await.map_err(|e| e.to_string())?;
        drop(file);
        match failed {
            None => break,
            Some(e) if attempts < 5 => {
                log::warn!("indirme yarıda kaldı ({e}), {have} bayttan devam ediliyor");
                tokio::time::sleep(std::time::Duration::from_secs(2)).await;
            }
            Some(e) => return Err(format!("{e} (yarım dosya saklandı, tekrar denendiğinde kaldığı yerden devam edecek)")),
        }
    }
    let got = hex::encode(hasher.finalize());
    if got != expected {
        let _ = tokio::fs::remove_file(&tmp).await;
        return Err(format!("SHA-256 uyuşmadı (beklenen {expected}, gelen {got})"));
    }
    tokio::fs::rename(&tmp, dest).await.map_err(|e| e.to_string())
}
