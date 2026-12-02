# Creep Roleplay

English: Discord bot for a FiveM roleplay server. It posts server status, runs warnings and moderation with daily limits, opens a ticket panel, and can sit in a voice channel. Node.js and Discord.js 14.

FiveM sunucusunun Discord tarafı. Durum mesajını kanallarda günceller, küfür ve uyarı rollerini uygular, ticket paneli açar, rol ve moderasyon işlemlerini limite ve loga bağlar.

![Durum görseli](assets/status-banner.png)

## Çalıştırma

```bash
npm install
cp .env.example .env
npm run doctor
npm run check
npm start
```

`.env` içinde en az `DISCORD_TOKEN` dolu olmalı. Sunucu adresi değişirse `FIVEM_HOST` ve `FIVEM_CONNECT` alanlarını kendin yaz. Örnek dosyada canlı adres ve ID yok.

Discord Developer Portal'da Server Members Intent ve Message Content Intent açık olmalı. Bot rolü, vereceği rollerin üstünde durmalı.

Windows kurulum notu: `INSTALL_WINDOWS_VDS.md`.

## Komutlar

`/yardim`, `/ban`, `/kick`, `/sustur`, `/susturma-kaldir`. Süre örneği: `10m`, `2h`, `1d`.

Yetki, `.env` içindeki rol ID'lerine göre değişir.

## Lisans

MIT. Metin `LICENSE` dosyasında.
