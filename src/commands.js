const {
  PermissionFlagsBits,
  SlashCommandBuilder
} = require("discord.js");

function getCommandData() {
  return [
    new SlashCommandBuilder()
      .setName("yardim")
      .setDescription("GuardBot komutlarını ve yetki düzenini gösterir."),
    new SlashCommandBuilder()
      .setName("ban")
      .setDescription("Limitine göre bir kullanıcıyı banlar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Banlanacak kullanıcı")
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
      .setDescription("Limitine göre bir kullanıcıyı sunucudan atar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Kicklenecek kullanıcı")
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
      .setDescription("Bir kullanıcıyı süreli susturur. Örnek süre: 10m, 2h, 1d")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Susturulacak kullanıcı")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sure")
          .setDescription("Süre: 10m, 2h, 1d")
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
      .setDescription("Bir kullanıcının susturmasını kaldırır.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Susturması kaldırılacak kullanıcı")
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
      .setDescription("Yetki politikasına göre rol verir ve loglar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Rol verilecek kullanıcı")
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
      .setDescription("Yetki politikasına göre rol alır ve loglar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Rol alınacak kullanıcı")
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
      .setName("whitelist-ver")
      .setDescription("Oyuncuya whitelist rol├╝ verir ve loglar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Whitelist verilecek kullan─▒c─▒")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sebep")
          .setDescription("Whitelist verme sebebi")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("whitelist-al")
      .setDescription("Oyuncudan whitelist rol├╝n├╝ al─▒r ve loglar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Whitelist al─▒nacak kullan─▒c─▒")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("sebep")
          .setDescription("Whitelist alma sebebi")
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
      .setDescription("Oyun içi karakter değişimini onaylar ve loglar.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Karakter değişimi yapacak oyuncu")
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
      .setDescription("Bugünkü ban/kick/mute kullanımını gösterir."),
    new SlashCommandBuilder()
      .setName("ses-durum")
      .setDescription("Botun ses kanalı ve kayıt modu durumunu gösterir."),
    new SlashCommandBuilder()
      .setName("kayit-al")
      .setDescription("Ses kanalında isteğe bağlı kayıt başlatır. En fazla 10 dakika.")
      .addStringOption((option) =>
        option
          .setName("sure")
          .setDescription("Süre: 1m, 5m, 10m. Boş bırakılırsa 10m.")
          .setRequired(false)
      ),
    new SlashCommandBuilder()
      .setName("durum-yenile")
      .setDescription("FiveM durum mesajlarını hemen günceller.")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    new SlashCommandBuilder()
      .setName("ticket-panel")
      .setDescription("Ticket kanalına panel mesajını kurar veya günceller.")
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    new SlashCommandBuilder()
      .setName("uyari-sorgu")
      .setDescription("Bir oyuncunun uyarı kaydını gösterir.")
      .addUserOption((option) =>
        option
          .setName("kullanici")
          .setDescription("Kontrol edilecek oyuncu")
          .setRequired(true)
      )
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    new SlashCommandBuilder()
      .setName("uyari-sifirla")
      .setDescription("Bir oyuncunun uyarı kaydını ve uyarı rollerini sıfırlar.")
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
    return `Sunucu komutları kaydedildi: ${guild.name}`;
  }

  await client.application.commands.set(commands);
  return "Global komutlar kaydedildi.";
}

module.exports = { getCommandData, registerCommands };
