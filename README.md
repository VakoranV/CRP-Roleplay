# Creep Roleplay GuardBot

FiveM sunucu durumunu 1 dakikada bir iki kanalda gunceller, belirlenen role sahip oyuncular icin kufur/uyari sistemi calistirir, ticket paneli acar, rol/moderasyon islemlerini limitli ve loglu yurutur.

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
- Moderate Members
- Ban Members
- Kick Members
- Send Messages
- Embed Links
- Create Private Threads
- Send Messages in Threads
- View Audit Log
- Connect

Botun rolu, verecegi uyari rollerinin ustunde olmali.

## Hazir Ayarlar

- Durum kanallari: `1512781671135576266`, `1512423949437243462`
- Ticket kanali: `1513523938947239936`
- Ana log kanali: `1512775914797142247`
- Oyun ici admin log kanali: `1513543120585756732`
- Ses kanali: `1512465438976639247`
- Kufur kuralinin uygulanacagi rol: `1512415466436432003`
- Uyari rolleri:
  - Uyari 1: `1513121176317202623`
  - Uyari 2: `1513121179450343545`
  - Uyari 3: `1513121184601084095`

## Komutlar

- `/yardim` profesyonel yardim panelini gosterir.
- `/ban kullanici sebep` yetki limitine gore banlar.
- `/kick kullanici sebep` yetki limitine gore kickler.
- `/sustur kullanici sure sebep` sureli timeout atar. Ornek sure: `10m`, `2h`, `1d`.
- `/susturma-kaldir kullanici sebep` timeout kaldirir.
- `/rol-ver kullanici rol sebep` yetki politikasina gore rol verir ve loglar.
- `/rol-al kullanici rol sebep` yetki politikasina gore rol alir ve loglar.
- `/karakter-onay kullanici karakter not` karakter onayini loglar.
- `/karakter-degisim kullanici eski-karakter yeni-karakter not` karakter degisimini loglar.
- `/limit-durum` bugunku ban/kick/mute sayini gosterir.
- `/ses-durum` botun ses kanali durumunu gosterir.
- `/durum-yenile` durum mesajlarini hemen gunceller.
- `/ticket-panel` ticket kanalina panel mesajini kurar veya mevcut paneli gunceller.
- `/uyari-sorgu kullanici` bir oyuncunun kayitli uyari durumunu gosterir.
- `/uyari-sifirla kullanici` oyuncunun uyari kaydini sifirlar ve uyari rollerini kaldirir.

## Yetki Ozeti

- `1512443972159803524`: ust yetkili. Gunluk 10 ban, kick ve mute yetkisi.
- `1513117879963353239`: sinirsiz ban yetkisi.
- `1512429014973943928`: gunluk 5 ban, 5 kick, mute yetkisi. Limit asarsa yetki rolleri alinir, temel rol kalir.
- `1512432472749637752`: gunluk 3 ban.
- `1512432536385748992`: gunluk 3 kick.
- `1512429189637345480`: mute yetkisi.
- `1513117878185099334`: `1512415466436432003` rolunu verebilir.
- `1512444156922822696`: karakter onayi ve karakter degisim logu atabilir.
- `1513121413941432360`: kendi altindaki ve korumali olmayan rollerde rol verme/alma yapabilir, tum islemler loglanir.
- `1512429409666207813`: `1512415466436432003` rolunu verebilir, `1512414646550794290` rolunu alabilir.
- `1512429620430110780`: kendi rolunun altindaki rolleri verebilir/alabilir; `1512414646550794290` ve `1512432903777157130` korumalidir.

Komutsuz manuel rol verme yakalanirsa veren kisinin yetki rolleri alinir, `905510931709165639` etiketlenir ve olay ana log kanalina yazilir.

## Moderasyon Mantigi

`PROFANITY_RULE_ROLE_ID` rolune sahip oyuncularda ailevi kufur yakalanirsa mesaj silinir. Ilk uyari rolu 3 ailevi kufur ihlalinden sonra verilir. Oyuncu ilk uyariyi aldiktan sonra her kufur ihlali, normal kufur olsa bile uyari seviyesini ilerletir.

## Oyun Ici Admin Log

Bot `FIVEM_LOG_PORT` uzerinden FiveM resource loglarini dinler. `resources/creep-admin-logger` klasorunu FiveM server resources klasorune koyup `server.cfg` icine sunlari ekle:

```cfg
set creep_admin_logger_endpoint "http://127.0.0.1:3117/fivem/admin-log"
set creep_admin_logger_secret "degistir-beni"
ensure creep-admin-logger
```

Bot `.env` icindeki `FIVEM_LOG_SECRET` ile `server.cfg` icindeki `creep_admin_logger_secret` ayni olmali. Bot sadece Discord'da `1512428916134907995` rolune sahip oyuncularin oyun ici loglarini `1513543120585756732` kanalina yazar.

Admin scriptleri daha detayli aksiyon gonderebilir:

```lua
exports['creep-admin-logger']:logAdminAction(source, 'ban', targetName, 'Sebep veya detay')
```

## Ses Kanali

Bot `1512465438976639247` ses kanalinda bekler. Bu surum surekli gizli ses kaydi tutmaz; `/ses-durum` ile durum gorulur. Son 10 dakika ses arsivi gibi bir ozellik icin oyuncularin acik bildirim/rizasi olan ayri bir kayit tasarimi gerekir.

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
