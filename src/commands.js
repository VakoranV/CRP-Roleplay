const {
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");

function getCommandData() {
  return [
    new SlashCommandBuilder()
      .setName("durum-yenile")
      .setDescription("FiveM durum mesajlarini hemen gunceller.")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    new SlashCommandBuilder()
      .setName("ticket-panel")
      .setDescription("Ticket kanalina panel mesajini kurar veya gunceller.")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    new SlashCommandBuilder()
      .setName("uyari-sorgu")
      .setDescription("Bir oyuncunun uyari kaydini gosterir.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Kontrol edilecek oyuncu")
          .setRequired(true)
      )
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    new SlashCommandBuilder()
      .setName("uyari-sifirla")
      .setDescription("Bir oyuncunun uyari kaydini ve uyari rollerini sifirlar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Sifirlanacak oyuncu")
          .setRequired(true)
      )
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
  ].map((command) => command.toJSON());
}

async function registerCommands(client, config) {
  const commands = getCommandData();

  if (config.guildId) {
    const guild = await client.guilds.fetch(config.guildId);
    await guild.commands.set(commands);
    return `Sunucu komutlari kaydedildi: ${guild.name}`;
  }

  await client.application.commands.set(commands);
  return "Global komutlar kaydedildi.";
}

module.exports = { getCommandData, registerCommands };
