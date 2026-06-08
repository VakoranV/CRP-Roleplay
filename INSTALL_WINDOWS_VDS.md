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
FIVEM_HOST=46.203.182.7
FIVEM_PORT=30120
FIVEM_CONNECT=connect 46.203.182.7
FIVEM_STATUS_URL=
STATUS_UPDATE_SECONDS=60
STATUS_BANNER_URL=
STATUS_TITLE=Creep Roleplay
STATUS_CHANNEL_IDS=1512781671135576266,1512423949437243462
PROFANITY_RULE_ROLE_ID=1512415466436432003
WARNING_ROLE_1_ID=1513121176317202623
WARNING_ROLE_2_ID=1513121179450343545
WARNING_ROLE_3_ID=1513121184601084095
TICKET_CHANNEL_ID=1513523938947239936
OWNER_IDS=
"@ | Set-Content -Encoding UTF8 .env
npm run doctor
```

## Guncelleme / Restart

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

- FiveM durum mesajlarini iki kanalda kurar/gunceller.
- Ticket panelini ticket kanalina kurar/gunceller.
- Slash komutlarini kaydeder.
