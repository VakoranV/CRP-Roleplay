# creep-admin-logger

FiveM server icinden Discord botuna admin log gonderir.

## Kurulum

1. `resources/creep-admin-logger` klasorunu FiveM server resources klasorune koy.
2. `server.cfg` icine ekle:

```cfg
set creep_admin_logger_endpoint "http://127.0.0.1:3117/fivem/admin-log"
set creep_admin_logger_secret "degistir-beni"
ensure creep-admin-logger
```

3. Botun `.env` dosyasinda `FIVEM_LOG_SECRET` ayni deger olmali.

Resource join/leave/chat olaylarini bota gonderir. Bot sadece Discord'da `GAME_ADMIN_ROLE_ID` rolune sahip olan oyuncularin loglarini `GAME_ADMIN_LOG_CHANNEL_ID` kanalina yazar.

Admin menusu veya scriptler icin manuel log:

```lua
exports['creep-admin-logger']:logAdminAction(source, 'ban', targetName, 'Sebep veya detay')
```
