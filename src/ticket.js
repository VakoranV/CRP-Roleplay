const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  MessageFlags,
  PermissionsBitField
} = require("discord.js");

const OPEN_TICKET_ID = "ticket:open";
const CLOSE_TICKET_ID = "ticket:close";

function buildTicketPanel(config) {
  const embed = new EmbedBuilder()
    .setColor(0x2f80ed)
    .setTitle("Creep Roleplay Ticket")
    .setDescription("Destek, şikayet veya oyuncu bildirimi için ticket aç.")
    .setFooter({ text: "Creep Roleplay GuardBot" });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(OPEN_TICKET_ID)
      .setLabel("Ticket Aç")
      .setStyle(ButtonStyle.Primary)
  );

  return { embeds: [embed], components: [row] };
}

function buildCloseButton() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(CLOSE_TICKET_ID)
      .setLabel("Ticket Kapat")
      .setStyle(ButtonStyle.Danger)
  );
}

function canManageTickets(member, config) {
  if (!member) {
    return false;
  }

  if (config.ownerIds.includes(member.id)) {
    return true;
  }

  return member.permissions.has(PermissionsBitField.Flags.ManageChannels)
    || member.permissions.has(PermissionsBitField.Flags.ManageMessages)
    || member.permissions.has(PermissionsBitField.Flags.Administrator);
}

function ticketName(user) {
  const baseName = String(user.username || user.id)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);

  return `ticket-${baseName || user.id}`;
}

async function sendOrUpdateTicketPanel(client, storage, config, guild) {
  const channel = await client.channels.fetch(config.ticket.channelId).catch(() => null);

  if (!channel || !channel.isTextBased()) {
    throw new Error("Ticket kanalı bulunamadı veya yazılabilir değil.");
  }

  const panel = buildTicketPanel(config);
  const savedMessageId = storage.getTicketPanel(guild.id);
  let message = savedMessageId
    ? await channel.messages.fetch(savedMessageId).catch(() => null)
    : null;

  if (message) {
    await message.edit(panel);
  } else {
    message = await channel.send(panel);
  }

  storage.setTicketPanel(guild.id, message.id);
  return message;
}

async function fetchExistingThread(guild, threadId) {
  if (!threadId) {
    return null;
  }

  return guild.channels.fetch(threadId).catch(() => null);
}

async function createTicketThread(channel, interaction) {
  try {
    return await channel.threads.create({
      name: ticketName(interaction.user),
      type: ChannelType.PrivateThread,
      invitable: false,
      autoArchiveDuration: 1440,
      reason: `Ticket açan: ${interaction.user.tag}`
    });
  } catch {
    const starter = await channel.send({
      content: `Ticket: <@${interaction.user.id}>`,
      allowedMentions: { users: [interaction.user.id] }
    });

    return starter.startThread({
      name: ticketName(interaction.user),
      autoArchiveDuration: 1440,
      reason: `Ticket açan: ${interaction.user.tag}`
    });
  }
}

async function handleTicketButton(interaction, storage, config) {
  if (!interaction.isButton() || !interaction.guild) {
    return false;
  }

  if (interaction.customId === OPEN_TICKET_ID) {
    if (interaction.channelId !== config.ticket.channelId) {
      await interaction.reply({ content: "Ticket sadece ayarlı ticket kanalından açılır.", flags: MessageFlags.Ephemeral });
      return true;
    }

    const existing = await fetchExistingThread(
      interaction.guild,
      storage.getTicket(interaction.guild.id, interaction.user.id)
    );

    if (existing && !existing.archived) {
      await interaction.reply({ content: `Açık ticketin var: <#${existing.id}>`, flags: MessageFlags.Ephemeral });
      return true;
    }

    const thread = await createTicketThread(interaction.channel, interaction);
    await thread.members.add(interaction.user.id).catch(() => null);
    storage.setTicket(interaction.guild.id, interaction.user.id, thread.id);

    await thread.send({
      content: `<@${interaction.user.id}> ticket açıldı. Yetkililer birazdan ilgilenecek.`,
      components: [buildCloseButton()],
      allowedMentions: { users: [interaction.user.id] }
    });

    await interaction.reply({ content: `Ticket açıldı: <#${thread.id}>`, flags: MessageFlags.Ephemeral });
    return true;
  }

  if (interaction.customId === CLOSE_TICKET_ID) {
    if (!canManageTickets(interaction.member, config)) {
      await interaction.reply({ content: "Ticket kapatmak için yetkin yok.", flags: MessageFlags.Ephemeral });
      return true;
    }

    await interaction.reply({ content: "Ticket kapatılıyor.", flags: MessageFlags.Ephemeral });
    await interaction.channel.send("Ticket kapatıldı.").catch(() => null);
    await interaction.channel.setLocked(true).catch(() => null);
    await interaction.channel.setArchived(true).catch(() => null);
    return true;
  }

  return false;
}

module.exports = {
  buildTicketPanel,
  handleTicketButton,
  sendOrUpdateTicketPanel
};
