# Creep Roleplay GuardBot

FiveM sunucu durumunu 1 dakikada bir iki kanalda günceller, belirlenen role sahip oyuncular için küfür/uyarı sistemi çalıştırır, ticket paneli açar, rol/moderasyon işlemlerini limitli ve loglu yürütür.

## Kurulum

```powershell
npm install
Copy-Item .env.example .env
notepad .env
npm run doctor
npm run check
npm start
```

`.env` içinde en az `DISCORD_TOKEN` alanını doldur. FiveM IP değişirse `FIVEM_HOST` ve `FIVEM_CONNECT` alanlarını güncelle.

Discord Developer Portal tarafında bot için şunları aç:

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

Botun rolü, vereceği uyarı rollerinin üstünde olmalı.

## Hazir Ayarlar

- Durum kanallari: `1512781671135576266`, `1512423949437243462`
- Ticket kanalı: `1513523938947239936`
- Ana log kanalı: `1512775914797142247`
- Oyun içi admin log kanalı: `1513543120585756732`
- Ses kanalı: `1512465438976639247`
- Status değişim etiketi: `1512415466436432003`
- Status banner: `assets/status-banner.png`
- Kufur kuralinin uygulanacagi rol: `1512415466436432003`
- Uyari rolleri:
  - Uyari 1: `1513121176317202623`
  - Uyari 2: `1513121179450343545`
  - Uyari 3: `1513121184601084095`

## Komutlar

- `/yardim` profesyonel yardım panelini gösterir.
- `/ban kullanici sebep` yetki limitine göre banlar.
- `/kick kullanici sebep` yetki limitine göre kickler.
- `/sustur kullanici sure sebep` süreli timeout atar. Örnek süre: `10m`, `2h`, `1d`.
- `/susturma-kaldir kullanici sebep` timeout kaldırır.
- `/rol-ver kullanici rol sebep` yetki politikasına göre rol verir ve loglar.
- `/rol-al kullanici rol sebep` yetki politikasına göre rol alır ve loglar.
- `/karakter-onay kullanici karakter not` karakter onayını loglar.
- `/karakter-degisim kullanici eski-karakter yeni-karakter not` karakter değişimini loglar.
- `/limit-durum` bugünkü ban/kick/mute sayını gösterir.
- `/ses-durum` botun ses kanalı durumunu gösterir.
- `/kayit-al sure` isteğe bağlı ses kaydı başlatır. En fazla 10 dakika. Örnek: `/kayit-al sure:5m`
- `/durum-yenile` durum mesajlarını hemen günceller.
- `/ticket-panel` ticket kanalına panel mesajını kurar veya mevcut paneli günceller.
- `/uyari-sorgu kullanici` bir oyuncunun kayıtlı uyarı durumunu gösterir.
- `/uyari-sifirla kullanici` oyuncunun uyarı kaydını sıfırlar ve uyarı rollerini kaldırır.

## Yetki Ozeti

- `1512443972159803524`: üst yetkili. Günlük 10 ban, kick ve mute yetkisi.
- `1513117879963353239`: sınırsız ban yetkisi.
- `1512429014973943928`: günlük 5 ban, 5 kick, mute yetkisi. Limit aşarsa yetki rolleri alınır, temel rol kalır.
- `1512432472749637752`: gunluk 3 ban.
- `1512432536385748992`: günlük 3 kick.
- `1512429189637345480`: mute yetkisi.
- `1513117878185099334`: `1512415466436432003` rolunu verebilir.
- `1512444156922822696`: karakter onayı ve karakter değişim logu atabilir.
- `1513121413941432360`: kendi altindaki ve korumali olmayan rollerde rol verme/alma yapabilir, tum islemler loglanir.
- `1512429409666207813`: `1512415466436432003` rolunu verebilir, `1512414646550794290` rolunu alabilir.
- `1512429620430110780`: kendi rolunun altindaki rolleri verebilir/alabilir; `1512414646550794290` ve `1512432903777157130` korumalidir.

Komutsuz manuel rol verme yakalanırsa veren kişinin yetki rolleri alınır, `905510931709165639` etiketlenir ve olay ana log kanalına yazılır.

## Moderasyon Mantigi

`PROFANITY_RULE_ROLE_ID` rolüne sahip oyuncularda ailevi küfür yakalanırsa mesaj silinir. İlk uyarı rolü 3 ailevi küfür ihlalinden sonra verilir. Oyuncu ilk uyarıyı aldıktan sonra her küfür ihlali, normal küfür olsa bile uyarı seviyesini ilerletir.

## Sunucu Durumu

Status mesajında Creep Roleplay görseli kullanılır. Bot her dakika ana mesajı günceller; sunucu durumu online'dan offline'a veya offline'dan online'a değişirse `1512415466436432003` rolünü etiketleyerek ayrıca bilgilendirme mesajı atar.
Status mesajının altında `https://discord.gg/creepespor` ve `https://www.creepe-sports.com/` linkleri görünür. Status mesajı varsayılan olarak 10 dakikada bir güncellenir.

Bot profilinde görünen aktivite yazısı `BOT_ACTIVITY_TEXT` ile ayarlanır. Discord'un gerçek profil "Hakkımda" yazısı Developer Portal'dan düzenlenir.

## Oyun Ici Admin Log

Bot `FIVEM_LOG_PORT` üzerinden FiveM resource loglarını dinler. `resources/creep-admin-logger` klasörünü FiveM server resources klasörüne koyup `server.cfg` içine şunları ekle:

```cfg
set creep_admin_logger_endpoint "http://127.0.0.1:3117/fivem/admin-log"
set creep_admin_logger_secret "degistir-beni"
ensure creep-admin-logger
```

Bot `.env` içindeki `FIVEM_LOG_SECRET` ile `server.cfg` içindeki `creep_admin_logger_secret` aynı olmalı. Bot sadece Discord'da `1512428916134907995` rolüne sahip oyuncuların oyun içi loglarını `1513543120585756732` kanalına yazar.

Admin scriptleri daha detayli aksiyon gonderebilir:

```lua
exports['creep-admin-logger']:logAdminAction(source, 'ban', targetName, 'Sebep veya detay')
```

## Ses Kanali

Bot `1512465438976639247` ses kanalında bekler. Mikrofon ve kulaklık self-mute/self-deaf kapalı olacak şekilde ayarlanmıştır. Sürekli gizli ses kaydı tutulmaz; yetkili roller `/kayit-al` komutu ile o andan itibaren en fazla 10 dakika kayıt alabilir. Kayıtlar OGG olarak komutu kullanan kişiye gönderilir ve VDS'te `recordings` klasörüne yazılır.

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
