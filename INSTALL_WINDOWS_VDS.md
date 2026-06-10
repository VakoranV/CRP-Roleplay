# Windows VDS Kurulum

Bu dosyadaki komutlari PowerShell'de calistir.

## Ilk Kurulum

```powershell
cd C:\
New-Item -ItemType Directory -Force C:\bots | Out-Null
cd C:\bots
git clone https://github.com/VakoranV/CRP-Roleplay.git
cd C:\bots\CRP-Roleplay
npm install
Copy-Item .env.example .env -Force
notepad .env
npm run doctor
npm run check
npm install -g pm2
npm run pm2:start
pm2 save
npm run pm2:logs
```

`notepad .env` acilinca `DISCORD_TOKEN` satirina bot tokenini gir.

## Hizli .env Yazdirma

Tokeni terminal gecmisinde acik yazmak istemezsen bu komutu kullan:

```powershell
cd C:\bots\CRP-Roleplay
$token = Read-Host "Discord bot token"
@"
DISCORD_TOKEN=$token
GUILD_ID=
FIVEM_HOST=45.147.47.211
FIVEM_PORT=30120
FIVEM_CONNECT=connect 45.147.47.211
FIVEM_STATUS_URL=
STATUS_UPDATE_SECONDS=600
STATUS_BANNER_URL=https://raw.githubusercontent.com/VakoranV/CRP-Roleplay/main/assets/status-banner.png
STATUS_TITLE=Creep Roleplay
STATUS_NOTIFY_ROLE_ID=1512415466436432003
BOT_ACTIVITY_TEXT=Creep Roleplay
STATUS_CHANNEL_IDS=1512781671135576266,1512423949437243462
OWNER_NOTIFY_ID=905510931709165639
MAIN_LOG_CHANNEL_ID=1512775914797142247
AUTO_JOIN_ROLE_ID=1512414646550794290
PROFANITY_RULE_ROLE_ID=1512415466436432003
WARNING_ROLE_1_ID=1513121176317202623
WARNING_ROLE_2_ID=1513121179450343545
WARNING_ROLE_3_ID=1513121184601084095
TICKET_CHANNEL_ID=1513523938947239936
STAFF_ROLE_ID=1512443972159803524
WHITELIST_MANAGER_ROLE_ID=1513117878185099334
CHARACTER_APPROVER_ROLE_ID=1512444156922822696
ILLEGAL_MANAGER_ROLE_ID=1513121413941432360
UNLIMITED_BAN_ROLE_ID=1513117879963353239
GAME_ADMIN_ROLE_ID=1512428916134907995
LIMITED_MOD_ROLE_ID=1512429014973943928
MUTE_MOD_ROLE_ID=1512429189637345480
SPECIAL_ROLE_MANAGER_ROLE_ID=1512429409666207813
ROLE_MANAGER_ROLE_ID=1512429620430110780
DAILY_BAN_3_ROLE_ID=1512432472749637752
DAILY_KICK_3_ROLE_ID=1512432536385748992
PROTECTED_ROLE_IDS=1512414646550794290,1512432903777157130
SPECIAL_REMOVABLE_ROLE_ID=1512414646550794290
GAME_ADMIN_LOG_CHANNEL_ID=1513543120585756732
FIVEM_JOIN_LOG_CHANNEL_ID=1513837571862433902
FIVEM_WEAPON_LOG_CHANNEL_ID=1513837727856988221
FIVEM_ROBBERY_LOG_CHANNEL_ID=1513837798019305513
FIVEM_IC_LOG_CHANNEL_ID=1513837819297005779
FIVEM_LOG_ENABLED=true
FIVEM_LOG_PORT=3117
FIVEM_LOG_SECRET=degistir-beni
VOICE_CHANNEL_ID=1512465438976639247
VOICE_REVIEW_ROLE_IDS=1512427745508855960,1512427476909818007,1512427393933901845
VOICE_RECORDING_ENABLED=false
VOICE_RECORDING_MAX_SECONDS=600
VOICE_SELF_MUTE=false
VOICE_SELF_DEAF=false
OWNER_IDS=
"@ | Set-Content -Encoding UTF8 .env
npm run doctor
```

`FIVEM_LOG_SECRET` için `degistir-beni` yerine kendine özel uzun bir anahtar kullan. FiveM `server.cfg` içindeki `creep_admin_logger_secret` ile aynı olmalı.

## Güncelleme / Restart

```powershell
cd C:\bots\CRP-Roleplay
git pull
npm install
npm run doctor
npm run check
npm run pm2:restart
pm2 save
npm run pm2:logs
```

## Kontrol

```powershell
pm2 list
pm2 logs creep-roleplay-guardbot --lines 80
```

Bot acilinca otomatik olarak:

- FiveM durum mesajlarını iki kanalda kurar/günceller.
- Ticket panelini ticket kanalına kurar/günceller.
- Slash komutlarini kaydeder.
- Ses kanalına girer.
- `/kayit-al` komutu ile isteğe bağlı ses kaydı alır.
- Durum online/offline değişince `1512415466436432003` rolünü etiketler.
- Sunucuya katilan yeni uyelere `1512414646550794290` rolunu otomatik verir.
- FiveM admin log endpointini acar: `http://VDS-IP:3117/fivem/admin-log`
- FiveM giris/cikis, silah, soyma ve IC karakter loglarini ayri kanallara yollar.
