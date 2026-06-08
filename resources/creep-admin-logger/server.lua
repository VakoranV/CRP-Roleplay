local endpoint = GetConvar('creep_admin_logger_endpoint', 'http://127.0.0.1:3117/fivem/admin-log')
local secret = GetConvar('creep_admin_logger_secret', 'degistir-beni')

local function getDiscordId(source)
    local identifiers = GetPlayerIdentifiers(source)

    for _, identifier in ipairs(identifiers) do
        if string.sub(identifier, 1, 8) == 'discord:' then
            return string.sub(identifier, 9)
        end
    end

    return nil
end

local function postAdminLog(payload)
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

local function logPlayerAction(source, action, details, target)
    if source == 0 then
        return
    end

    postAdminLog({
        source = source,
        playerName = GetPlayerName(source),
        discordId = getDiscordId(source),
        action = action,
        details = details,
        target = target
    })
end

AddEventHandler('playerJoining', function()
    local source = source
    logPlayerAction(source, 'playerJoining', 'Oyuncu sunucuya giriyor.')
end)

AddEventHandler('playerDropped', function(reason)
    local source = source
    logPlayerAction(source, 'playerDropped', reason or 'Sebep yok.')
end)

AddEventHandler('chatMessage', function(source, name, message)
    logPlayerAction(source, 'chatMessage', message)
end)

RegisterNetEvent('creep-admin-logger:adminAction', function(action, target, details)
    local source = source
    logPlayerAction(source, action or 'adminAction', details or '-', target or '-')
end)

exports('logAdminAction', function(source, action, target, details)
    logPlayerAction(source, action or 'adminAction', details or '-', target or '-')
end)
