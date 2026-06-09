local shotCooldownMs = 1500
local hitCooldownMs = 1200
local lastShotAt = 0
local lastHitAt = {}

local function coordsTable(coords)
    return {
        x = coords.x,
        y = coords.y,
        z = coords.z
    }
end

local function aimedTargetServerId()
    local aiming, entity = GetEntityPlayerIsFreeAimingAt(PlayerId())
    if not aiming or not entity or entity == 0 or not DoesEntityExist(entity) or not IsEntityAPed(entity) then
        return nil
    end

    local player = NetworkGetPlayerIndexFromPed(entity)
    if player == -1 then
        return nil
    end

    local serverId = GetPlayerServerId(player)
    if not serverId or serverId <= 0 then
        return nil
    end

    return serverId
end

CreateThread(function()
    while true do
        Wait(0)

        local ped = PlayerPedId()
        if ped ~= 0 and DoesEntityExist(ped) and not IsEntityDead(ped) and IsPedShooting(ped) then
            local now = GetGameTimer()
            if now - lastShotAt >= shotCooldownMs then
                lastShotAt = now
                TriggerServerEvent(
                    'creep-admin-logger:weaponFired',
                    coordsTable(GetEntityCoords(ped)),
                    GetSelectedPedWeapon(ped),
                    aimedTargetServerId()
                )
            end
        end
    end
end)

AddEventHandler('gameEventTriggered', function(name, args)
    if name ~= 'CEventNetworkEntityDamage' then
        return
    end

    local victim = args[1]
    local attacker = args[2]
    local ped = PlayerPedId()

    if attacker ~= ped or not victim or victim == 0 or not IsEntityAPed(victim) then
        return
    end

    local victimPlayer = NetworkGetPlayerIndexFromPed(victim)
    if victimPlayer == -1 or victimPlayer == PlayerId() then
        return
    end

    local victimServerId = GetPlayerServerId(victimPlayer)
    if not victimServerId or victimServerId <= 0 then
        return
    end

    local key = tostring(victimServerId)
    local now = GetGameTimer()
    if lastHitAt[key] and now - lastHitAt[key] < hitCooldownMs then
        return
    end

    lastHitAt[key] = now
    TriggerServerEvent(
        'creep-admin-logger:weaponHit',
        coordsTable(GetEntityCoords(ped)),
        GetSelectedPedWeapon(ped),
        victimServerId
    )
end)
