local endpoint = GetConvar('creep_admin_logger_endpoint', 'http://127.0.0.1:3117/fivem/admin-log')
local secret = GetConvar('creep_admin_logger_secret', 'degistir-beni')

local function getIdentifier(playerSource, prefix)
    local identifiers = GetPlayerIdentifiers(playerSource)

    for _, identifier in ipairs(identifiers) do
        if string.sub(identifier, 1, #prefix) == prefix then
            return identifier
        end
    end

    return nil
end

local function getDiscordId(playerSource)
    local identifier = getIdentifier(playerSource, 'discord:')
    if not identifier then
        return nil
    end

    return string.sub(identifier, 9)
end

local function getPlayerSnapshot(playerSource)
    playerSource = tonumber(playerSource)
    if not playerSource or playerSource <= 0 then
        return nil
    end

    local steamHex = getIdentifier(playerSource, 'steam:')
    local license = getIdentifier(playerSource, 'license:')
    local license2 = getIdentifier(playerSource, 'license2:')

    return {
        source = playerSource,
        playerName = GetPlayerName(playerSource),
        discordId = getDiscordId(playerSource),
        steamHex = steamHex,
        license = license,
        license2 = license2,
        hexId = steamHex or license or license2
    }
end

local function copyTable(sourceTable)
    local target = {}

    if type(sourceTable) ~= 'table' then
        return target
    end

    for key, value in pairs(sourceTable) do
        target[key] = value
    end

    return target
end

local function mergePlayer(payload, playerSource)
    local player = getPlayerSnapshot(playerSource)
    if not player then
        return nil
    end

    payload.source = player.source
    payload.playerName = player.playerName
    payload.discordId = player.discordId
    payload.steamHex = player.steamHex
    payload.license = player.license
    payload.license2 = player.license2
    payload.hexId = player.hexId

    return payload
end

local function postLog(payload)
    payload.resource = payload.resource or GetCurrentResourceName()

    PerformHttpRequest(endpoint, function(status)
        if status < 200 or status >= 300 then
            print(('[creep-admin-logger] Discord bot log failed: HTTP %s'):format(status))
        end
    end, 'POST', json.encode(payload), {
        ['Content-Type'] = 'application/json',
        ['x-creep-secret'] = secret
    })
end

local function logEvent(eventType, playerSource, details, extra)
    local payload = copyTable(extra)
    payload.eventType = eventType
    payload.details = payload.details or details or '-'

    payload = mergePlayer(payload, playerSource)
    if not payload then
        return
    end

    postLog(payload)
end

local function normalizeIcPayload(action, data)
    local payload = {}

    if type(data) == 'table' then
        payload = copyTable(data)
    else
        payload.details = data
    end

    payload.action = action or payload.action or 'ic_action'
    return payload
end

AddEventHandler('playerJoining', function()
    logEvent('player_join', source, 'Oyuncu sunucuya giriyor.')
end)

AddEventHandler('playerDropped', function(reason)
    logEvent('player_drop', source, reason or 'Sebep yok.')
end)

AddEventHandler('chatMessage', function(playerSource, name, message)
    logEvent('chatMessage', playerSource, message)
end)

RegisterNetEvent('creep-admin-logger:adminAction', function(action, target, details)
    logEvent(action or 'adminAction', source, details or '-', {
        target = target or '-'
    })
end)

RegisterNetEvent('creep-admin-logger:weaponFired', function(coords, weaponHash, targetServerId)
    logEvent('weapon_fire', source, 'Silah ateslendi.', {
        coords = coords,
        weaponHash = weaponHash,
        target = getPlayerSnapshot(targetServerId)
    })
end)

RegisterNetEvent('creep-admin-logger:weaponHit', function(coords, weaponHash, targetServerId)
    logEvent('weapon_hit', source, 'Oyuncu vuruldu.', {
        coords = coords,
        weaponHash = weaponHash,
        target = getPlayerSnapshot(targetServerId)
    })
end)

RegisterNetEvent('creep-admin-logger:robbery', function(targetServerId, details, coords)
    logEvent('robbery', source, details or 'Soyma olayi.', {
        coords = coords,
        target = getPlayerSnapshot(targetServerId)
    })
end)

RegisterNetEvent('creep-admin-logger:icAction', function(action, data)
    local payload = normalizeIcPayload(action, data)
    logEvent('ic_action', source, payload.details or action or 'IC islem.', payload)
end)

exports('logAdminAction', function(playerSource, action, target, details)
    logEvent(action or 'adminAction', playerSource, details or '-', {
        target = target or '-'
    })
end)

exports('logRobbery', function(playerSource, targetSource, details, coords)
    logEvent('robbery', playerSource, details or 'Soyma olayi.', {
        coords = coords,
        target = getPlayerSnapshot(targetSource)
    })
end)

exports('logIcAction', function(playerSource, action, data)
    local payload = normalizeIcPayload(action, data)
    logEvent('ic_action', playerSource, payload.details or action or 'IC islem.', payload)
end)
