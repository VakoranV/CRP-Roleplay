# Creep Roleplay GuardBot

FiveM sunucu durumunu 1 dakikada bir iki kanalda gunceller, belirlenen role sahip oyuncular icin kufur/uyari sistemi calistirir ve ticket paneli acar.

## Kurulum

```powershell
npm install
Copy-Item .env.example .env
notepad .env
npm run doctor
npm run check
npm start
```

`.env` icinde en az `DISCORD_TOKEN` alanini doldur. FiveM IP degisirse `FIVEM_HOST` ve `FIVEM_CONNECT` alanlarini guncelle.

Discord Developer Portal tarafinda bot icin sunlari ac:

- Server Members Intent
- Message Content Intent

Bot rolunun su izinlere sahip olmasi gerekir:

- Manage Roles
- Manage Messages
- Send Messages
- Embed Links
- Create Private Threads
- Send Messages in Threads

Botun rolu, verecegi uyari rollerinin ustunde olmali.

## Hazir Ayarlar

- Durum kanallari: `1512781671135576266`, `1512423949437243462`
- Ticket kanali: `1513523938947239936`
- Kufur kuralinin uygulanacagi rol: `1512415466436432003`
- Uyari rolleri:
  - Uyari 1: `1513121176317202623`
  - Uyari 2: `1513121179450343545`
  - Uyari 3: `1513121184601084095`

## Komutlar

- `/durum-yenile` durum mesajlarini hemen gunceller.
- `/ticket-panel` ticket kanalina panel mesajini kurar veya mevcut paneli gunceller.
- `/uyari-sorgu kullanici` bir oyuncunun kayitli uyari durumunu gosterir.
- `/uyari-sifirla kullanici` oyuncunun uyari kaydini sifirlar ve uyari rollerini kaldirir.

## Moderasyon Mantigi

`PROFANITY_RULE_ROLE_ID` rolune sahip oyuncularda ailevi kufur yakalanirsa mesaj silinir. Ilk uyari rolu 3 ailevi kufur ihlalinden sonra verilir. Oyuncu ilk uyariyi aldiktan sonra her kufur ihlali, normal kufur olsa bile uyari seviyesini ilerletir.

## Windows VDS / PM2

```powershell
npm install -g pm2
cd "C:\bots\fivem dc"
npm install
npm run doctor
npm run check
pm2 start src/index.js --name creep-roleplay-guardbot --update-env
pm2 save
pm2 logs creep-roleplay-guardbot
```
