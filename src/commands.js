const {
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");

function getCommandData() {
  return [
    new SlashCommandBuilder()
      .setName("yardim")
      .setDescription("GuardBot komutlarini ve yetki duzenini gosterir."),
    new SlashCommandBuilder()
      .setName("ban")
      .setDescription("Limitine gore bir kullaniciyi banlar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Banlanacak kullanici")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sebep")
          .setDescription("Ban sebebi")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("kick")
      .setDescription("Limitine gore bir kullaniciyi sunucudan atar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Kicklenecek kullanici")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sebep")
          .setDescription("Kick sebebi")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("sustur")
      .setDescription("Bir kullaniciyi sureli susturur. Ornek sure: 10m, 2h, 1d")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Susturulacak kullanici")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sure")
          .setDescription("Sure: 10m, 2h, 1d")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sebep")
          .setDescription("Susturma sebebi")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("susturma-kaldir")
      .setDescription("Bir kullanicinin susturmasini kaldirir.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Susturmasi kaldirilacak kullanici")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sebep")
          .setDescription("Kaldirma sebebi")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("rol-ver")
      .setDescription("Yetki politikasina gore rol verir ve loglar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Rol verilecek kullanici")
          .setRequired(true)
      )
      .addRoleOption((option) =>
        option
          .setName("rol")
          .setDescription("Verilecek rol")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sebep")
          .setDescription("Rol verme sebebi")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("rol-al")
      .setDescription("Yetki politikasina gore rol alir ve loglar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Rol alinacak kullanici")
          .setRequired(true)
      )
      .addRoleOption((option) =>
        option
          .setName("rol")
          .setDescription("Alinacak rol")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sebep")
          .setDescription("Rol alma sebebi")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("karakter-onay")
      .setDescription("Bir oyuncunun karakterini onaylar ve loglar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Karakteri onaylanan oyuncu")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("karakter")
          .setDescription("Karakter adi")
          .setRequired(false)
      )
      .addStringOption((option) =>
        option
          .setName("not")
          .setDescription("Yetkili notu")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("karakter-degisim")
      .setDescription("Oyun ici karakter degisimini onaylar ve loglar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Karakter degisimi yapacak oyuncu")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("eski-karakter")
          .setDescription("Eski karakter")
          .setRequired(false)
      )
      .addStringOption((option) =>
        option
          .setName("yeni-karakter")
          .setDescription("Yeni karakter")
          .setRequired(false)
      )
      .addStringOption((option) =>
        option
          .setName("not")
          .setDescription("Yetkili notu")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("limit-durum")
      .setDescription("Bugunku ban/kick/mute kullanimini gosterir."),
    new SlashCommandBuilder()
      .setName("ses-durum")
      .setDescription("Botun ses kanali ve kayit modu durumunu gosterir."),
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
