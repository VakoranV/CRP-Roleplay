const http = require("node:http");
const { logAction } = require("./logger");

let server = null;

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

function normalizeDiscordId(value) {
  const text = String(value || "").trim();
  return text.replace(/^discord:/i, "");
}

async function handleAdminLog(client, config, payload) {
  const discordId = normalizeDiscordId(payload.discordId || payload.discord || payload.actorDiscordId);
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

  const target = payload.targetDiscordId
    ? `<@${normalizeDiscordId(payload.targetDiscordId)}>`
    : String(payload.targetName || payload.target || "-");

  await logAction(client, config, {
    channelId: config.logs.gameAdminChannelId,
    color: 0x8e44ad,
    title: "Oyun ici admin log",
    fields: [
      { name: "Admin", value: `<@${member.id}> (${payload.playerName || member.user.tag})`, inline: false },
      { name: "Aksiyon", value: String(payload.action || "unknown"), inline: true },
      { name: "Hedef", value: target, inline: true },
      { name: "Detay", value: String(payload.details || payload.message || "-"), inline: false },
      { name: "FiveM ID", value: String(payload.source || payload.playerId || "-"), inline: true },
      { name: "Kaynak", value: String(payload.resource || "creep-admin-logger"), inline: true }
    ]
  });

  return { ok: true, logged: true };
}

function startAdminLogServer(client, config) {
  if (!config.adminLog.enabled) {
    console.log("[admin-log] kapali.");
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
