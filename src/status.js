const fs = require("node:fs");
const path = require("node:path");
const { AttachmentBuilder, EmbedBuilder } = require("discord.js");

const ASSET_DIR = path.join(__dirname, "..", "assets");
const STATUS_BANNER_FILES = ["status-banner.gif", "status-banner.png"];
const STATUS_LOGO_FILES = ["status-logo.gif", "status-logo.png"];
const DISCORD_ATTACHMENT_LIMIT_BYTES = 9.5 * 1024 * 1024;
const USE_LOCAL_STATUS_ATTACHMENTS = String(process.env.STATUS_ATTACH_LOCAL_ASSETS || "").toLowerCase() === "true";

function findAsset(fileNames) {
  for (const fileName of fileNames) {
    const filePath = path.join(ASSET_DIR, fileName);
    if (fs.existsSync(filePath) && fs.statSync(filePath).size <= DISCORD_ATTACHMENT_LIMIT_BYTES) {
      return { fileName, filePath };
    }
  }

  return null;
}

function getLocalStatusAssets() {
  if (!USE_LOCAL_STATUS_ATTACHMENTS) {
    return { banner: null, logo: null };
  }

  return {
    banner: findAsset(STATUS_BANNER_FILES),
    logo: findAsset(STATUS_LOGO_FILES)
  };
}

function buildAssetAttachments(assets) {
  return [assets.banner, assets.logo]
    .filter(Boolean)
    .map((asset) => new AttachmentBuilder(asset.filePath, { name: asset.fileName }));
}

function messageHasLocalAssets(message, assets) {
  const expectedNames = [assets.banner?.fileName, assets.logo?.fileName].filter(Boolean);
  return expectedNames.every((name) => message?.attachments?.some((attachment) => attachment.name === name));
}

function applyStatusMedia(embed, config, assets) {
  if (assets.banner) {
    embed.setImage(`attachment://${assets.banner.fileName}`);
  } else if (config.status.bannerUrl) {
    embed.setImage(config.status.bannerUrl);
  }

  if (assets.logo) {
    embed.setThumbnail(`attachment://${assets.logo.fileName}`);
  } else if (config.status.logoUrl) {
    embed.setThumbnail(config.status.logoUrl);
  }
}

function attachAssetFiles(payload, assets, includeFiles) {
  const files = includeFiles ? buildAssetAttachments(assets) : [];
  return files.length ? { ...payload, files } : { ...payload, attachments: [] };
}

function buildBaseUrl(config) {
  if (config.fivem.statusUrl) {
    return config.fivem.statusUrl.replace(/\/dynamic\.json$/i, "").replace(/\/players\.json$/i, "");
  }

  if (!config.fivem.host) {
    return "";
  }

  if (/^https?:\/\//i.test(config.fivem.host)) {
    return config.fivem.host.replace(/\/+$/g, "");
  }

  return `http://${config.fivem.host}:${config.fivem.port}`;
}

async function fetchJson(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "CreepRoleplayGuardBot/0.1" }
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchFiveMStatus(config) {
  const baseUrl = buildBaseUrl(config);
  const dynamicUrl = config.fivem.statusUrl || `${baseUrl}/dynamic.json`;

  if (!baseUrl && !config.fivem.statusUrl) {
    return {
      online: false,
      reason: "FiveM endpoint ayarlanmadi."
    };
  }

  try {
    const dynamic = await fetchJson(dynamicUrl);
    let players = [];

    try {
      players = await fetchJson(`${baseUrl}/players.json`, 5000);
    } catch {
      players = [];
    }

    return {
      online: true,
      dynamic,
      players: Array.isArray(players) ? players : [],
      checkedAt: new Date()
    };
  } catch (error) {
    return {
      online: false,
      reason: error.name === "AbortError" ? "Sunucu zaman asimina dustu." : error.message,
      checkedAt: new Date()
    };
  }
}

function buildStatusPayload(config, status, options = {}) {
  const assets = options.assets || getLocalStatusAssets();
  const clients = Number(status.dynamic?.clients || status.players?.length || 0);
  const maxClients = Number(status.dynamic?.sv_maxclients || status.dynamic?.vars?.sv_maxclients || 0);
  const hostname = status.dynamic?.hostname || config.status.title;
  const color = status.online ? 0x3bd674 : 0xff4757;
  const title = status.online ? "Sunucu Aktif!" : "Sunucu Kapali!";
  const marker = status.online ? "ONLINE" : "OFFLINE";

  const embed = new EmbedBuilder()
    .setColor(color)
    .setAuthor({ name: config.status.title })
    .setTitle(`${marker} | ${title}`)
    .setDescription(`\`\`\`\n${config.fivem.connect}\n\`\`\``)
    .setTimestamp(status.checkedAt || new Date())
    .setFooter({ text: "Creep Roleplay GuardBot" });

  if (status.online) {
    embed.addFields(
      {
        name: "Oyuncu Sayisi",
        value: maxClients > 0 ? `${clients}/${maxClients}` : String(clients),
        inline: true
      },
      {
        name: "Sunucu Adi",
        value: String(hostname).slice(0, 1024),
        inline: true
      }
    );
  } else {
    embed.addFields({
      name: "Durum",
      value: `Baglanti yok${status.reason ? `: ${status.reason}` : ""}`.slice(0, 1024),
      inline: false
    });
  }

  applyStatusMedia(embed, config, assets);

  return attachAssetFiles({ embeds: [embed] }, assets, options.includeFiles);
}

async function fetchTextChannel(client, channelId) {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isTextBased()) {
    return null;
  }

  return channel;
}

async function cleanupBotStatusMessages(channel, keepMessageId) {
  if (!channel || !keepMessageId) {
    return;
  }

  const messages = await channel.messages.fetch({ limit: 50 }).catch(() => null);
  if (!messages) {
    return;
  }

  const staleMessages = messages.filter((message) => {
    return message.author?.id === channel.client.user?.id && message.id !== keepMessageId;
  });

  for (const message of staleMessages.values()) {
    await message.delete().catch(() => null);
  }
}

function buildStatusChangePayload(config, status, options = {}) {
  const assets = options.assets || getLocalStatusAssets();
  const title = status.online ? "Sunucu yeniden aktif!" : "Sunucu kapandi!";
  const color = status.online ? 0x3bd674 : 0xff4757;
  const description = status.online
    ? `Creep Roleplay tekrar aktif. \`${config.fivem.connect}\``
    : "Creep Roleplay su anda kapali gorunuyor. Durum degisince tekrar bildirecegim.";

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(status.online ? "ONLINE | Sunucu Aktif!" : "OFFLINE | Sunucu Kapali!")
    .setDescription(description)
    .setTimestamp(status.checkedAt || new Date())
    .setFooter({ text: "Creep Roleplay GuardBot" });

  applyStatusMedia(embed, config, assets);

  return attachAssetFiles({
    content: `<@&${config.status.notifyRoleId}> ${title}`,
    embeds: [embed],
    allowedMentions: { roles: [config.status.notifyRoleId] }
  }, assets, options.includeFiles);
}

async function upsertStatusMessages(client, storage, config) {
  const status = await fetchFiveMStatus(config);
  const assets = getLocalStatusAssets();
  const hasLocalAssets = Boolean(assets.banner || assets.logo);
  const results = [];
  const channels = [];

  for (const channelId of config.status.channelIds) {
    const channel = await fetchTextChannel(client, channelId);

    if (!channel) {
      results.push({ channelId, ok: false, reason: "Kanal bulunamadi veya yazilabilir degil." });
      continue;
    }

    const guildId = channel.guild?.id || "global";
    channels.push({ channel, guildId, channelId });
    const savedMessageId = storage.getStatusMessage(guildId, channelId);
    let message = null;

    if (savedMessageId) {
      message = await channel.messages.fetch(savedMessageId).catch(() => null);
    }

    if (message && hasLocalAssets && !messageHasLocalAssets(message, assets)) {
      await message.delete().catch(() => null);
      message = null;
    }

    const payload = buildStatusPayload(config, status, {
      assets,
      includeFiles: hasLocalAssets
    });

    if (message) {
      await message.edit(payload);
    } else {
      message = await channel.send(payload);
    }

    storage.setStatusMessage(guildId, channelId, message.id);
    if (config.status.cleanupBotMessages) {
      await cleanupBotStatusMessages(channel, message.id);
    }
    results.push({ channelId, ok: true, messageId: message.id, online: status.online });
  }

  const guildIds = Array.from(new Set(channels.map((item) => item.guildId)));
  for (const guildId of guildIds) {
    storage.setStatusState(guildId, {
      online: status.online,
      checkedAt: new Date().toISOString()
    });
  }

  return { status, results };
}

module.exports = { fetchFiveMStatus, buildStatusChangePayload, buildStatusPayload, upsertStatusMessages };
