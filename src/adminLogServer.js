const http = require("node:http");
const { logAction } = require("./logger");

let server = null;

const routedEventTypes = new Set([
  "player_join",
  "player_drop",
  "weapon_fire",
  "weapon_hit",
  "robbery",
  "ic_action"
]);

function readBody(request, maxBytes = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let body = "";

    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > maxBytes) {
        reject(new Error("Body cok buyuk."));
        request.destroy();
      }
    });

    request.on("end", () => resolve(body));
    request.on("error", reject);
  });
}

function sendJson(response, statusCode, data) {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data));
}

async function getPrimaryGuild(client, config) {
  if (config.guildId) {
    return client.guilds.fetch(config.guildId).catch(() => null);
  }

  return client.guilds.cache.first() || null;
}

function firstText(...values) {
  for (const value of values) {
    if (value === undefined || value === null) {
      continue;
    }

    const text = String(value).trim();
    if (text) {
      return text;
    }
  }

  return "";
}

function normalizeDiscordId(value) {
  const text = String(value || "").trim();
  return text.replace(/^discord:/i, "").replace(/[<@!>]/g, "");
}

function normalizeEventType(payload) {
  const raw = firstText(payload.eventType, payload.type, payload.kind, payload.action);
  const key = raw.toLowerCase().replace(/[\s-]+/g, "_");
  const aliases = {
    playerjoining: "player_join",
    player_joining: "player_join",
    player_join: "player_join",
    player_joined: "player_join",
    join: "player_join",
    joined: "player_join",
    playerdropped: "player_drop",
    player_dropped: "player_drop",
    player_drop: "player_drop",
    player_left: "player_drop",
    leave: "player_drop",
    left: "player_drop",
    disconnect: "player_drop",
    weaponfired: "weapon_fire",
    weapon_fired: "weapon_fire",
    weapon_fire: "weapon_fire",
    shooting: "weapon_fire",
    shot: "weapon_fire",
    weaponhit: "weapon_hit",
    weapon_hit: "weapon_hit",
    hit: "weapon_hit",
    damage: "weapon_hit",
    robbery: "robbery",
    rob: "robbery",
    steal: "robbery",
    soyma: "robbery",
    ic: "ic_action",
    ic_action: "ic_action",
    character_action: "ic_action",
    economy: "ic_action"
  };

  return aliases[key] || key;
}

function playerFromPayload(payload) {
  return {
    source: firstText(payload.source, payload.playerId, payload.serverId),
    playerName: firstText(payload.playerName, payload.name, payload.actorName, payload.username),
    discordId: firstText(payload.discordId, payload.discord, payload.actorDiscordId),
    hexId: firstText(payload.hexId, payload.hex, payload.steamHex, payload.steamId),
    steamHex: firstText(payload.steamHex, payload.steamId),
    license: firstText(payload.license, payload.licenseId, payload.fivemLicense),
    license2: firstText(payload.license2)
  };
}

function targetFromPayload(payload) {
  if (payload.target && typeof payload.target === "object") {
    return playerFromPayload(payload.target);
  }

  const target = {
    source: firstText(payload.targetSource, payload.targetPlayerId, payload.targetId),
    playerName: firstText(payload.targetName, payload.targetPlayerName, payload.target),
    discordId: firstText(payload.targetDiscordId, payload.targetDiscord),
    hexId: firstText(payload.targetHexId, payload.targetHex, payload.targetSteamHex),
    steamHex: firstText(payload.targetSteamHex),
    license: firstText(payload.targetLicense, payload.targetLicenseId),
    license2: firstText(payload.targetLicense2)
  };

  return Object.values(target).some(Boolean) ? target : null;
}

function formatPlayer(player) {
  if (!player) {
    return "-";
  }

  const discordId = normalizeDiscordId(player.discordId);
  const hex = firstText(player.hexId, player.steamHex, player.license, player.license2);
  const lines = [
    `Ad: ${firstText(player.playerName, "-")}`,
    `FiveM ID: ${firstText(player.source, "-")}`,
    `Hex: ${firstText(hex, "-")}`
  ];

  if (player.license && player.license !== hex) {
    lines.push(`License: ${player.license}`);
  }

  if (discordId) {
    lines.push(`Discord: <@${discordId}> (${discordId})`);
  }

  return lines.join("\n");
}

function numberText(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toFixed(2) : "";
}

function formatCoords(payload) {
  const coords = payload.coords || payload.position || payload.location || {};
  const x = numberText(coords.x ?? coords[1] ?? payload.x);
  const y = numberText(coords.y ?? coords[2] ?? payload.y);
  const z = numberText(coords.z ?? coords[3] ?? payload.z);

  if (!x || !y) {
    return "-";
  }

  return `X: ${x} | Y: ${y}${z ? ` | Z: ${z}` : ""}`;
}

function detailsText(payload, fallback = "-") {
  return firstText(payload.details, payload.message, payload.reason, payload.note, fallback);
}

function weaponText(payload) {
  return firstText(payload.weaponName, payload.weapon, payload.weaponHash, "-");
}

function sourceField(payload) {
  return {
    name: "Kaynak",
    value: firstText(payload.resource, "creep-admin-logger"),
    inline: true
  };
}

async function logPlayerJoinDrop(client, config, payload, eventType) {
  const isJoin = eventType === "player_join";

  await logAction(client, config, {
    channelId: config.logs.fivemJoinChannelId,
    color: isJoin ? 0x2ecc71 : 0xe74c3c,
    title: isJoin ? "FiveM giriş logu" : "FiveM çıkış logu",
    fields: [
      { name: "Oyuncu", value: formatPlayer(playerFromPayload(payload)), inline: false },
      { name: "Durum", value: isJoin ? "Sunucuya girdi." : "Sunucudan çıktı.", inline: true },
      { name: "Detay", value: detailsText(payload, "-"), inline: false },
      sourceField(payload)
    ]
  });

  return { ok: true, logged: true, eventType, channelId: config.logs.fivemJoinChannelId };
}

async function logWeapon(client, config, payload, eventType) {
  const isHit = eventType === "weapon_hit";

  await logAction(client, config, {
    channelId: config.logs.weaponChannelId,
    color: isHit ? 0xc0392b : 0xf39c12,
    title: isHit ? "Silah vurma logu" : "Silah atış logu",
    fields: [
      { name: "Ateş Eden", value: formatPlayer(playerFromPayload(payload)), inline: false },
      { name: isHit ? "Vurulan Kişi" : "Hedef", value: formatPlayer(targetFromPayload(payload)), inline: false },
      { name: "Silah", value: weaponText(payload), inline: true },
      { name: "Konum", value: formatCoords(payload), inline: true },
      { name: "Detay", value: detailsText(payload, isHit ? "Oyuncu vuruldu." : "Silah ateşlendi."), inline: false },
      sourceField(payload)
    ]
  });

  return { ok: true, logged: true, eventType, channelId: config.logs.weaponChannelId };
}

async function logRobbery(client, config, payload) {
  await logAction(client, config, {
    channelId: config.logs.robberyChannelId,
    color: 0xf1c40f,
    title: "Soyma logu",
    fields: [
      { name: "Soyan", value: formatPlayer(playerFromPayload(payload)), inline: false },
      { name: "Soyulan", value: formatPlayer(targetFromPayload(payload)), inline: false },
      { name: "Konum", value: formatCoords(payload), inline: true },
      { name: "Detay", value: detailsText(payload, "Soyma olayı."), inline: false },
      sourceField(payload)
    ]
  });

  return { ok: true, logged: true, eventType: "robbery", channelId: config.logs.robberyChannelId };
}

async function logIcAction(client, config, payload) {
  await logAction(client, config, {
    channelId: config.logs.icCharacterChannelId,
    color: 0x3498db,
    title: "IC karakter logu",
    fields: [
      { name: "Karakter / Oyuncu", value: formatPlayer(playerFromPayload(payload)), inline: false },
      { name: "İşlem", value: firstText(payload.action, payload.step, payload.eventName, "ic_action"), inline: true },
      { name: "Tutar", value: firstText(payload.amount, payload.money, payload.price, "-"), inline: true },
      { name: "Eşya / Araç", value: firstText(payload.item, payload.vehicle, payload.product, "-"), inline: true },
      { name: "Yer", value: firstText(payload.place, payload.shop, payload.job, "-"), inline: true },
      { name: "Konum", value: formatCoords(payload), inline: true },
      { name: "Detay", value: detailsText(payload, "-"), inline: false },
      sourceField(payload)
    ]
  });

  return { ok: true, logged: true, eventType: "ic_action", channelId: config.logs.icCharacterChannelId };
}

async function handleRoutedLog(client, config, payload, eventType) {
  if (eventType === "player_join" || eventType === "player_drop") {
    return logPlayerJoinDrop(client, config, payload, eventType);
  }

  if (eventType === "weapon_fire" || eventType === "weapon_hit") {
    return logWeapon(client, config, payload, eventType);
  }

  if (eventType === "robbery") {
    return logRobbery(client, config, payload);
  }

  if (eventType === "ic_action") {
    return logIcAction(client, config, payload);
  }

  return { ok: false, error: "unknown_routed_event" };
}

async function handleGameAdminLog(client, config, payload) {
  const discordId = normalizeDiscordId(firstText(payload.discordId, payload.discord, payload.actorDiscordId));
  if (!discordId) {
    return { ok: true, skipped: "discord_id_missing" };
  }

  const guild = await getPrimaryGuild(client, config);
  if (!guild) {
    return { ok: false, error: "guild_not_found" };
  }

  const member = await guild.members.fetch(discordId).catch(() => null);
  if (!member || !member.roles.cache.has(config.roles.gameAdmin)) {
    return { ok: true, skipped: "not_game_admin_role" };
  }

  await logAction(client, config, {
    channelId: config.logs.gameAdminChannelId,
    color: 0x8e44ad,
    title: "Oyun içi admin log",
    fields: [
      { name: "Admin", value: `<@${member.id}> (${payload.playerName || member.user.tag})`, inline: false },
      { name: "Aksiyon", value: firstText(payload.action, "unknown"), inline: true },
      { name: "Hedef", value: formatPlayer(targetFromPayload(payload)) || firstText(payload.targetName, payload.target, "-"), inline: true },
      { name: "Detay", value: detailsText(payload, "-"), inline: false },
      { name: "FiveM ID", value: firstText(payload.source, payload.playerId, "-"), inline: true },
      sourceField(payload)
    ]
  });

  return { ok: true, logged: true };
}

async function handleAdminLog(client, config, payload) {
  const eventType = normalizeEventType(payload);

  if (routedEventTypes.has(eventType)) {
    return handleRoutedLog(client, config, payload, eventType);
  }

  return handleGameAdminLog(client, config, payload);
}

function startAdminLogServer(client, config) {
  if (!config.adminLog.enabled) {
    console.log("[admin-log] kapalı.");
    return null;
  }

  if (server) {
    return server;
  }

  server = http.createServer(async (request, response) => {
    if (request.method !== "POST" || request.url !== "/fivem/admin-log") {
      sendJson(response, 404, { ok: false, error: "not_found" });
      return;
    }

    const headerSecret = request.headers["x-creep-secret"];
    if (config.adminLog.secret && headerSecret !== config.adminLog.secret) {
      sendJson(response, 401, { ok: false, error: "unauthorized" });
      return;
    }

    try {
      const rawBody = await readBody(request);
      const payload = JSON.parse(rawBody || "{}");
      const result = await handleAdminLog(client, config, payload);
      sendJson(response, result.ok ? 200 : 400, result);
    } catch (error) {
      sendJson(response, 400, { ok: false, error: error.message });
    }
  });

  server.listen(config.adminLog.port, "0.0.0.0", () => {
    console.log(`[admin-log] http://0.0.0.0:${config.adminLog.port}/fivem/admin-log dinleniyor.`);
  });

  return server;
}

function stopAdminLogServer() {
  if (server) {
    server.close();
    server = null;
  }
}

module.exports = { startAdminLogServer, stopAdminLogServer };
