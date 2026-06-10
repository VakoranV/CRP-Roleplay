const {
  ActivityType,
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  Partials
} = require("discord.js");
const { startAdminLogServer, stopAdminLogServer } = require("./adminLogServer");
const { config } = require("./config");
const { registerCommands } = require("./commands");
const { JsonStorage } = require("./storage");
const { formatWarningRecord, clearWarningRoles, handleModerationMessage } = require("./moderation");
const { handleModerationCommand } = require("./moderationActions");
const { handleUnauthorizedRoleAdd } = require("./roleAudit");
const { handleTicketButton, sendOrUpdateTicketPanel } = require("./ticket");
const { upsertStatusMessages } = require("./status");
const { connectVoice, destroyVoice } = require("./voicePresence");
const { logBotEvent, logBotError } = require("./botLog");

if (!config.discordToken) {
  throw new Error("DISCORD_TOKEN eksik. .env dosyasini doldur.");
}

const storage = new JsonStorage(config.storagePath);
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

let statusTimer = null;

async function updateStatusNow(reason = "manual") {
  const result = await upsertStatusMessages(client, storage, config);
  const onlineText = result.status.online ? "aktif" : "kapalı";
  console.log(`[status] ${reason}: ${onlineText}, kanal=${result.results.length}`);
  return result;
}

async function ensureTicketPanelOnStartup() {
  const channel = await client.channels.fetch(config.ticket.channelId).catch(() => null);

  if (!channel?.guild) {
    throw new Error("Ticket kanalı bulunamadı.");
  }

  const message = await sendOrUpdateTicketPanel(client, storage, config, channel.guild);
  console.log(`[ticket] panel hazır: ${message.id}`);
}

async function assignAutoJoinRole(member, reason = "Sunucuya katilan oyuncuya otomatik rol") {
  if (member.user.bot || !config.roles.autoJoinRole || member.roles.cache.has(config.roles.autoJoinRole)) {
    return;
  }

  await member.roles.add(config.roles.autoJoinRole, reason).catch((error) => {
    console.error(`[auto-role] ${member.user.tag} rol alamadi: ${error.message}`);
  });
}

async function handleSlashCommand(interaction) {
  if (!interaction.isChatInputCommand() || !interaction.guild) {
    return false;
  }

  const moderationHandled = await handleModerationCommand(interaction, storage, config);
  if (moderationHandled) {
    return true;
  }

  if (interaction.commandName === "durum-yenile") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const result = await updateStatusNow("slash");
    const okCount = result.results.filter((item) => item.ok).length;
    await interaction.editReply(`Durum güncellendi. Başarılı kanal: ${okCount}/${result.results.length}`);
    return true;
  }

  if (interaction.commandName === "ticket-panel") {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const message = await sendOrUpdateTicketPanel(client, storage, config, interaction.guild);
    await interaction.editReply(`Ticket paneli hazır: <#${config.ticket.channelId}> / mesaj ${message.id}`);
    return true;
  }

  if (interaction.commandName === "uyari-sorgu") {
    const user = interaction.options.getUser("kullanici", true);
    const record = storage.getUser(interaction.guild.id, user.id);
    await interaction.reply({
      content: `**${user.tag}**\n\`\`\`\n${formatWarningRecord(record)}\n\`\`\``,
      flags: MessageFlags.Ephemeral
    });
    return true;
  }

  if (interaction.commandName === "uyari-sifirla") {
    const user = interaction.options.getUser("kullanici", true);
    const member = await interaction.guild.members.fetch(user.id).catch(() => null);

    if (member) {
      await clearWarningRoles(member, config);
    }

    storage.resetUser(interaction.guild.id, user.id);
    await interaction.reply({ content: `${user.tag} için uyarı kaydı sıfırlandı.`, flags: MessageFlags.Ephemeral });
    return true;
  }

  return false;
}

client.once(Events.ClientReady, async () => {
  console.log(`[ready] ${client.user.tag} aktif.`);
  client.user.setPresence({
    activities: [{ name: config.bot.activityText, type: ActivityType.Watching }],
    status: "online"
  });
  await logBotEvent(client, config, "Bot aktif", `${client.user.tag} yeniden basladi ve log sistemi aktif.`, 0x3bd674);

  try {
    const commandResult = await registerCommands(client, config);
    console.log(`[commands] ${commandResult}`);
  } catch (error) {
    console.error(`[commands] Komut kaydı başarısız: ${error.message}`);
    await logBotError(client, config, "commands", error);
  }

  try {
    await updateStatusNow("startup");
  } catch (error) {
    console.error(`[status] İlk güncelleme başarısız: ${error.message}`);
    await logBotError(client, config, "status startup", error);
  }

  try {
    await ensureTicketPanelOnStartup();
  } catch (error) {
    console.error(`[ticket] Panel kurulumu başarısız: ${error.message}`);
    await logBotError(client, config, "ticket startup", error);
  }

  try {
    await connectVoice(client, config);
  } catch (error) {
    console.error(`[voice] İlk bağlantı başarısız: ${error.message}`);
    await logBotError(client, config, "voice startup", error);
  }

  startAdminLogServer(client, config);

  statusTimer = setInterval(() => {
    updateStatusNow("interval").catch((error) => {
      console.error(`[status] Güncelleme hatası: ${error.message}`);
      logBotError(client, config, "status interval", error).catch(() => null);
    });
  }, config.status.updateMs);
});

client.on(Events.Error, (error) => {
  console.error(`[client] ${error.message}`);
  logBotError(client, config, "discord client", error).catch(() => null);
});

client.on(Events.MessageCreate, (message) => {
  handleModerationMessage(message, storage, config).catch((error) => {
    console.error(`[moderation] ${error.message}`);
  });
});

client.on(Events.GuildMemberUpdate, (oldMember, newMember) => {
  handleUnauthorizedRoleAdd(oldMember, newMember, config).catch((error) => {
    console.error(`[role-audit] ${error.message}`);
  });

  if (oldMember.pending && !newMember.pending) {
    assignAutoJoinRole(newMember, "Uyelik taramasi tamamlandi, otomatik rol").catch((error) => {
      console.error(`[auto-role] ${error.message}`);
    });
  }
});

client.on(Events.GuildMemberAdd, (member) => {
  assignAutoJoinRole(member).catch((error) => {
    console.error(`[auto-role] ${error.message}`);
  });
});

client.on(Events.InteractionCreate, (interaction) => {
  Promise.resolve()
    .then(() => handleTicketButton(interaction, storage, config))
    .then((handled) => handled || handleSlashCommand(interaction))
    .catch(async (error) => {
      console.error(`[interaction] ${error.message}`);
      await logBotError(client, config, "interaction", error).catch(() => null);
      const payload = { content: "İşlem sırasında hata oldu." };

      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(payload).catch(() => null);
      } else {
        await interaction.reply({ ...payload, flags: MessageFlags.Ephemeral }).catch(() => null);
      }
    });
});

process.on("unhandledRejection", (error) => {
  console.error("[process] unhandledRejection", error);
  logBotError(client, config, "unhandledRejection", error).catch(() => null);
});

process.on("uncaughtException", (error) => {
  console.error("[process] uncaughtException", error);
  logBotError(client, config, "uncaughtException", error).catch(() => null);
});

process.on("SIGINT", () => {
  if (statusTimer) {
    clearInterval(statusTimer);
  }

  destroyVoice();
  stopAdminLogServer();
  client.destroy();
  process.exit(0);
});

client.login(config.discordToken);
