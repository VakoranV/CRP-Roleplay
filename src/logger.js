const { EmbedBuilder } = require("discord.js");

function nowText() {
  return new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    dateStyle: "short",
    timeStyle: "medium"
  }).format(new Date());
}

function trimField(value, fallback = "-") {
  const text = String(value || fallback);
  return text.length > 1024 ? `${text.slice(0, 1018)}...` : text;
}

async function sendLog(client, channelId, payload) {
  if (!channelId) {
    return null;
  }

  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel?.isTextBased()) {
    return null;
  }

  return channel.send(payload).catch((error) => {
    console.warn(`[log] ${channelId} log gonderilemedi: ${error.message}`);
    return null;
  });
}

async function logAction(client, config, options) {
  const embed = new EmbedBuilder()
    .setColor(options.color || 0x2f80ed)
    .setTitle(options.title || "Creep Roleplay Log")
    .setTimestamp(new Date())
    .setFooter({ text: `Creep Roleplay GuardBot | ${nowText()}` });

  if (options.description) {
    embed.setDescription(trimField(options.description, ""));
  }

  for (const field of options.fields || []) {
    embed.addFields({
      name: field.name,
      value: trimField(field.value),
      inline: Boolean(field.inline)
    });
  }

  return sendLog(client, options.channelId || config.logs.mainChannelId, {
    content: options.content || undefined,
    embeds: [embed],
    allowedMentions: { users: [config.ownerNotifyId].filter(Boolean), roles: [] }
  });
}

module.exports = { logAction, sendLog, trimField };
