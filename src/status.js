const fs = require("node:fs");
const path = require("node:path");
const { AttachmentBuilder, EmbedBuilder } = require("discord.js");

const STATUS_BANNER_FILE_NAME = "status-banner.png";
const STATUS_BANNER_PATH = path.join(__dirname, "..", "assets", STATUS_BANNER_FILE_NAME);

function hasLocalStatusBanner() {
  return fs.existsSync(STATUS_BANNER_PATH);
}

function buildBannerAttachment() {
  if (!hasLocalStatusBanner()) {
    return null;
  }

  return new AttachmentBuilder(STATUS_BANNER_PATH, { name: STATUS_BANNER_FILE_NAME });
}

function messageHasLocalBanner(message) {
  return message?.attachments?.some((attachment) => attachment.name === STATUS_BANNER_FILE_NAME);
}

function applyStatusImage(embed, config, useLocalBanner) {
  if (useLocalBanner && hasLocalStatusBanner()) {
    embed.setImage(`attachment://${STATUS_BANNER_FILE_NAME}`);
    return;
  }

  if (config.status.bannerUrl) {
    embed.setImage(config.status.bannerUrl);
  }
}

function attachBannerFile(payload, includeBannerFile) {
  const attachment = includeBannerFile ? buildBannerAttachment() : null;
  return attachment ? { ...payload, files: [attachment] } : payload;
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
      reason: "FiveM endpoint ayarlanmadı."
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
      reason: error.name === "AbortError" ? "Sunucu zaman aşımına düştü." : error.message,
      checkedAt: new Date()
    };
  }
}

function buildLinksText(config) {
  return config.status.links.length ? `\n${config.status.links.join("\n")}` : "";
}

function buildStatusPayload(config, status, options = {}) {
  const clients = Number(status.dynamic?.clients || status.players?.length || 0);
  const maxClients = Number(status.dynamic?.sv_maxclients || status.dynamic?.vars?.sv_maxclients || 0);
  const hostname = status.dynamic?.hostname || config.status.title;
  const color = status.online ? 0x3bd674 : 0xff4757;
  const title = status.online ? "Sunucu Aktif!" : "Sunucu Kapalı!";
  const emoji = status.online ? "🟢" : "🔴";

  const embed = new EmbedBuilder()
    .setColor(color)
    .setAuthor({ name: config.status.title })
    .setTitle(`${emoji} ${title}`)
    .setDescription(`\`\`\`\n${config.fivem.connect}\n\`\`\`${buildLinksText(config)}`)
    .setTimestamp(status.checkedAt || new Date())
    .setFooter({ text: "Creep Roleplay GuardBot" });

  if (status.online) {
    embed.addFields(
      {
        name: "Oyuncu Sayısı",
        value: maxClients > 0 ? `${clients}/${maxClients}` : String(clients),
        inline: true
      },
      {
        name: "Sunucu Adı",
        value: String(hostname).slice(0, 1024),
        inline: true
      }
    );
  } else {
    embed.addFields({
      name: "Durum",
      value: `Bağlantı yok${status.reason ? `: ${status.reason}` : ""}`.slice(0, 1024),
      inline: false
    });
  }

  applyStatusImage(embed, config, options.useLocalBanner);

  return attachBannerFile({ embeds: [embed] }, options.includeBannerFile);
}

async function fetchTextChannel(client, channelId) {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel || !channel.isTextBased()) {
    return null;
  }

  return channel;
}

function buildStatusChangePayload(config, status, options = {}) {
  const title = status.online ? "Sunucu yeniden aktif!" : "Sunucu kapandı!";
  const color = status.online ? 0x3bd674 : 0xff4757;
  const description = status.online
    ? `Creep Roleplay tekrar aktif. \`${config.fivem.connect}\`${buildLinksText(config)}`
    : `Creep Roleplay şu anda kapalı görünüyor. Durum değişince tekrar bildireceğim.${buildLinksText(config)}`;

  const embed = new EmbedBuilder()
    .setColor(color)
    .setTitle(status.online ? "🟢 Sunucu Aktif!" : "🔴 Sunucu Kapalı!")
    .setDescription(description)
    .setTimestamp(status.checkedAt || new Date())
    .setFooter({ text: "Creep Roleplay GuardBot" });

  applyStatusImage(embed, config, options.useLocalBanner);

  return attachBannerFile({
    content: `<@&${config.status.notifyRoleId}> ${title}`,
    embeds: [embed],
    allowedMentions: { roles: [config.status.notifyRoleId] }
  }, options.includeBannerFile);
}

async function upsertStatusMessages(client, storage, config) {
  const status = await fetchFiveMStatus(config);
  const useLocalBanner = hasLocalStatusBanner();
  const results = [];
  const channels = [];

  for (const channelId of config.status.channelIds) {
    const channel = await fetchTextChannel(client, channelId);

    if (!channel) {
      results.push({ channelId, ok: false, reason: "Kanal bulunamadı veya yazılabilir değil." });
      continue;
    }

    const guildId = channel.guild?.id || "global";
    channels.push({ channel, guildId, channelId });
    const savedMessageId = storage.getStatusMessage(guildId, channelId);
    let message = null;

    if (savedMessageId) {
      message = await channel.messages.fetch(savedMessageId).catch(() => null);
    }

    if (message && useLocalBanner && !messageHasLocalBanner(message)) {
      await message.delete().catch(() => null);
      message = null;
    }

    const payload = buildStatusPayload(config, status, {
      useLocalBanner,
      includeBannerFile: useLocalBanner && !message
    });

    if (message) {
      await message.edit(payload);
    } else {
      message = await channel.send(payload);
    }

    storage.setStatusMessage(guildId, channelId, message.id);
    results.push({ channelId, ok: true, messageId: message.id, online: status.online });
  }

  const guildIds = Array.from(new Set(channels.map((item) => item.guildId)));
  for (const guildId of guildIds) {
    const previous = storage.getStatusState(guildId);
    const changed = previous && previous.online !== status.online;

    if (changed) {
      const notification = buildStatusChangePayload(config, status, {
        useLocalBanner,
        includeBannerFile: useLocalBanner
      });
      const guildChannels = channels.filter((item) => item.guildId === guildId);

      for (const item of guildChannels) {
        await item.channel.send(notification).catch((error) => {
          results.push({ channelId: item.channelId, ok: false, reason: `Bildirim gönderilemedi: ${error.message}` });
        });
      }
    }

    storage.setStatusState(guildId, {
      online: status.online,
      checkedAt: new Date().toISOString()
    });
  }

  return { status, results };
}

module.exports = { fetchFiveMStatus, buildStatusChangePayload, buildStatusPayload, upsertStatusMessages };
