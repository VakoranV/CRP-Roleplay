# creep-admin-logger

FiveM server icinden Creep Roleplay Discord botuna log gonderir.

## Kurulum

1. `resources/creep-admin-logger` klasorunu FiveM server resources klasorune koy.
2. `server.cfg` icine ekle:

```cfg
set creep_admin_logger_endpoint "http://127.0.0.1:3117/fivem/admin-log"
set creep_admin_logger_secret "degistir-beni"
ensure creep-admin-logger
```

3. Botun `.env` dosyasindaki `FIVEM_LOG_SECRET` ayni deger olmali.

## Otomatik loglar

- Oyuncu giris/cikis logu: Discord kanal `FIVEM_JOIN_LOG_CHANNEL_ID`
- Silah atis/vurma logu: Discord kanal `FIVEM_WEAPON_LOG_CHANNEL_ID`
- Eski admin aksiyon logu: Discord kanal `GAME_ADMIN_LOG_CHANNEL_ID`

Silah logu client detector ile calisir. Atis konumunu, silah hashini, hedef varsa hedef oyuncunun isim/hex/license bilgisini gonderir.

## Soyma logu

Soyma scriptinin server tarafindan cagir:

```lua
exports['creep-admin-logger']:logRobbery(source, targetSource, 'Ust arama / item alma', coords)
```

Client event kullanman gerekiyorsa:

```lua
TriggerServerEvent('creep-admin-logger:robbery', targetServerId, 'Ust arama / item alma', {
    x = 123.4,
    y = 456.7,
    z = 78.9
})
```

## IC karakter logu

Para kazanma, market alisverisi, arac satin alma, meslek odemesi gibi olaylar icin ilgili scriptin server tarafindan cagir:

```lua
exports['creep-admin-logger']:logIcAction(source, 'market_buy', {
    item = 'water',
    amount = 250,
    place = 'Market',
    details = '2 adet su aldi',
    coords = { x = 123.4, y = 456.7, z = 78.9 }
})
```

Ornekler:

```lua
exports['creep-admin-logger']:logIcAction(source, 'job_payment', {
    amount = 1500,
    job = 'taxi',
    details = 'Meslek odemesi aldi'
})

exports['creep-admin-logger']:logIcAction(source, 'vehicle_buy', {
    vehicle = 'sultan',
    amount = 50000,
    place = 'Galeri',
    details = 'Arac satin aldi'
})
```

Not: Market, galeri, meslek ve envanter sistemleri farkli oldugu icin bot bunlari tek basina bilemez. Bu resource, o scriptlerin log gondermesi icin hazir koprudur.

## Admin menusu logu

```lua
exports['creep-admin-logger']:logAdminAction(source, 'ban', targetName, 'Sebep veya detay')
```
