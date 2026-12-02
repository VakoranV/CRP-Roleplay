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
FIVEM_HOST=SUNUCU_ADRESI
FIVEM_PORT=30120
FIVEM_CONNECT=connect SUNUCU_ADRESI
FIVEM_STATUS_URL=
STATUS_UPDATE_SECONDS=600
STATUS_BANNER_URL=https://raw.githubusercontent.com/VakoranV/CRP-Roleplay/main/assets/status-banner.png
STATUS_TITLE=Creep Roleplay
STATUS_NOTIFY_ROLE_ID=KENDI_ID
BOT_ACTIVITY_TEXT=Creep Roleplay
STATUS_CHANNEL_IDS=KENDI_ID,KENDI_ID
OWNER_NOTIFY_ID=KENDI_ID
MAIN_LOG_CHANNEL_ID=KENDI_ID
AUTO_JOIN_ROLE_ID=KENDI_ID
PROFANITY_RULE_ROLE_ID=KENDI_ID
WARNING_ROLE_1_ID=KENDI_ID
WARNING_ROLE_2_ID=KENDI_ID
WARNING_ROLE_3_ID=KENDI_ID
TICKET_CHANNEL_ID=KENDI_ID
STAFF_ROLE_ID=KENDI_ID
WHITELIST_MANAGER_ROLE_ID=KENDI_ID
CHARACTER_APPROVER_ROLE_ID=KENDI_ID
ILLEGAL_MANAGER_ROLE_ID=KENDI_ID
UNLIMITED_BAN_ROLE_ID=KENDI_ID
GAME_ADMIN_ROLE_ID=KENDI_ID
LIMITED_MOD_ROLE_ID=KENDI_ID
MUTE_MOD_ROLE_ID=KENDI_ID
SPECIAL_ROLE_MANAGER_ROLE_ID=KENDI_ID
ROLE_MANAGER_ROLE_ID=KENDI_ID
DAILY_BAN_3_ROLE_ID=KENDI_ID
DAILY_KICK_3_ROLE_ID=KENDI_ID
PROTECTED_ROLE_IDS=KENDI_ID,KENDI_ID
SPECIAL_REMOVABLE_ROLE_ID=KENDI_ID
GAME_ADMIN_LOG_CHANNEL_ID=KENDI_ID
FIVEM_JOIN_LOG_CHANNEL_ID=KENDI_ID
FIVEM_WEAPON_LOG_CHANNEL_ID=KENDI_ID
FIVEM_ROBBERY_LOG_CHANNEL_ID=KENDI_ID
FIVEM_IC_LOG_CHANNEL_ID=KENDI_ID
FIVEM_LOG_ENABLED=true
FIVEM_LOG_PORT=3117
FIVEM_LOG_SECRET=degistir-beni
VOICE_CHANNEL_ID=KENDI_ID
VOICE_REVIEW_ROLE_IDS=KENDI_ID,KENDI_ID,KENDI_ID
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
- Durum online/offline değişince `KENDI_ID` rolünü etiketler.
- Sunucuya katilan yeni uyelere `KENDI_ID` rolunu otomatik verir.
- FiveM admin log endpointini acar: `http://VDS-IP:3117/fivem/admin-log`
- FiveM giris/cikis, silah, soyma ve IC karakter loglarini ayri kanallara yollar.
