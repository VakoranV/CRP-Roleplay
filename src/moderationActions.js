const { EmbedBuilder } = require("discord.js");
const { logAction } = require("./logger");
const {
  canApproveCharacter,
  canMute,
  canUseVoiceReview,
  getBanLimit,
  getKickLimit,
  getRolePolicy,
  isDiscordAdmin,
  roleBelowBot,
  stripAuthority
} = require("./policy");
const { formatDuration, parseDuration, todayKey } = require("./time");

function memberLabel(userOrMember) {
  const user = userOrMember.user || userOrMember;
  return `<@${user.id}> (${user.tag || user.username || user.id})`;
}

function assertMemberTarget(interaction, targetMember) {
  if (!targetMember) {
    return "Kullanici bu sunucuda bulunamadi.";
  }

  if (targetMember.id === interaction.user.id) {
    return "Kendi uzerinde bu islemi yapamazsin.";
  }

  if (targetMember.id === interaction.client.user.id) {
    return "Bot uzerinde bu islemi yapamam.";
  }

  return null;
}

function assertActorCanAffect(interaction, targetMember, config) {
  if (!targetMember || isDiscordAdmin(interaction.member, config)) {
    return null;
  }

  if (targetMember.roles.highest.position >= interaction.member.roles.highest.position) {
    return "Kendi rolunle ayni seviyedeki veya ustundeki kullaniciya islem yapamazsin.";
  }

  return null;
}

async function punishLimitExceeded(interaction, config, action, limit) {
  const removed = await stripAuthority(
    interaction.member,
    config,
    `Gunluk ${action} limiti asildi`
  );

  await logAction(interaction.client, config, {
    color: 0xff4757,
    title: "Limit asimi - yetki alindi",
    content: config.ownerNotifyId ? `<@${config.ownerNotifyId}>` : undefined,
    fields: [
      { name: "Yetkili", value: memberLabel(interaction.member), inline: false },
      { name: "Islem", value: action, inline: true },
      { name: "Limit", value: String(limit), inline: true },
      {
        name: "Alinan roller",
        value: removed.length ? removed.map((roleId) => `<@&${roleId}>`).join(", ") : "Alinabilecek yetki rolu yoktu.",
        inline: false
      }
    ]
  });
}

function checkDailyQuota(storage, guildId, userId, action, limit) {
  if (limit === Infinity) {
    return { allowed: true, used: 0, remaining: "sinirsiz", dayKey: todayKey() };
  }

  if (limit === null) {
    return { allowed: false, used: 0, remaining: 0, dayKey: todayKey(), noPermission: true };
  }

  const dayKey = todayKey();
  const current = storage.getDailyAction(guildId, dayKey, userId);
  const used = Number(current[action] || 0);

  if (used >= limit) {
    return { allowed: false, used, remaining: 0, dayKey };
  }

  return { allowed: true, used, remaining: limit - used, dayKey };
}

function incrementQuota(storage, guildId, userId, action, quota) {
  if (quota.remaining === "sinirsiz") {
    return null;
  }

  return storage.incrementDailyAction(guildId, quota.dayKey, userId, action);
}

async function handleBan(interaction, storage, config) {
  const targetUser = interaction.options.getUser("kullanici", true);
  const reason = interaction.options.getString("sebep") || "Sebep girilmedi";
  const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  const targetError = targetMember ? assertMemberTarget(interaction, targetMember) : null;

  if (targetError) {
    await interaction.reply({ content: targetError, ephemeral: true });
    return true;
  }

  const hierarchyError = targetMember ? assertActorCanAffect(interaction, targetMember, config) : null;
  if (hierarchyError) {
    await interaction.reply({ content: hierarchyError, ephemeral: true });
    return true;
  }

  const limit = getBanLimit(interaction.member, config);
  const quota = checkDailyQuota(storage, interaction.guild.id, interaction.user.id, "ban", limit);

  if (quota.noPermission) {
    await interaction.reply({ content: "Ban yetkin yok.", ephemeral: true });
    return true;
  }

  if (!quota.allowed) {
    await punishLimitExceeded(interaction, config, "ban", limit);
    await interaction.reply({ content: "Gunluk ban limitini astigin icin yetkilerin alindi.", ephemeral: true });
    return true;
  }

  if (targetMember && !targetMember.bannable) {
    await interaction.reply({ content: "Bu kullanici bot tarafindan banlanamiyor. Rol hiyerarsisini kontrol et.", ephemeral: true });
    return true;
  }

  await interaction.guild.members.ban(targetUser.id, {
    reason: `${interaction.user.tag}: ${reason}`,
    deleteMessageSeconds: 0
  });
  incrementQuota(storage, interaction.guild.id, interaction.user.id, "ban", quota);

  await logAction(interaction.client, config, {
    color: 0xff4757,
    title: "Ban",
    fields: [
      { name: "Yetkili", value: memberLabel(interaction.member), inline: false },
      { name: "Oyuncu", value: memberLabel(targetUser), inline: false },
      { name: "Sebep", value: reason, inline: false },
      { name: "Kalan hak", value: quota.remaining === "sinirsiz" ? "Sinirsiz" : String(quota.remaining - 1), inline: true }
    ]
  });

  await interaction.reply({ content: `${targetUser.tag} banlandi.`, ephemeral: true });
  return true;
}

async function handleKick(interaction, storage, config) {
  const targetUser = interaction.options.getUser("kullanici", true);
  const reason = interaction.options.getString("sebep") || "Sebep girilmedi";
  const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  const targetError = assertMemberTarget(interaction, targetMember);

  if (targetError) {
    await interaction.reply({ content: targetError, ephemeral: true });
    return true;
  }

  const hierarchyError = assertActorCanAffect(interaction, targetMember, config);
  if (hierarchyError) {
    await interaction.reply({ content: hierarchyError, ephemeral: true });
    return true;
  }

  const limit = getKickLimit(interaction.member, config);
  const quota = checkDailyQuota(storage, interaction.guild.id, interaction.user.id, "kick", limit);

  if (quota.noPermission) {
    await interaction.reply({ content: "Kick yetkin yok.", ephemeral: true });
    return true;
  }

  if (!quota.allowed) {
    await punishLimitExceeded(interaction, config, "kick", limit);
    await interaction.reply({ content: "Gunluk kick limitini astigin icin yetkilerin alindi.", ephemeral: true });
    return true;
  }

  if (!targetMember.kickable) {
    await interaction.reply({ content: "Bu kullanici bot tarafindan kicklenemiyor. Rol hiyerarsisini kontrol et.", ephemeral: true });
    return true;
  }

  await targetMember.kick(`${interaction.user.tag}: ${reason}`);
  incrementQuota(storage, interaction.guild.id, interaction.user.id, "kick", quota);

  await logAction(interaction.client, config, {
    color: 0xffb020,
    title: "Kick",
    fields: [
      { name: "Yetkili", value: memberLabel(interaction.member), inline: false },
      { name: "Oyuncu", value: memberLabel(targetUser), inline: false },
      { name: "Sebep", value: reason, inline: false },
      { name: "Kalan hak", value: quota.remaining === "sinirsiz" ? "Sinirsiz" : String(quota.remaining - 1), inline: true }
    ]
  });

  await interaction.reply({ content: `${targetUser.tag} kicklendi.`, ephemeral: true });
  return true;
}

async function handleMute(interaction, storage, config) {
  const targetUser = interaction.options.getUser("kullanici", true);
  const durationText = interaction.options.getString("sure", true);
  const reason = interaction.options.getString("sebep") || "Sebep girilmedi";
  const durationMs = parseDuration(durationText);
  const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  const targetError = assertMemberTarget(interaction, targetMember);

  if (!canMute(interaction.member, config)) {
    await interaction.reply({ content: "Susturma yetkin yok.", ephemeral: true });
    return true;
  }

  if (!durationMs) {
    await interaction.reply({ content: "Sure formati gecersiz. Ornek: 10m, 2h, 1d", ephemeral: true });
    return true;
  }

  if (targetError) {
    await interaction.reply({ content: targetError, ephemeral: true });
    return true;
  }

  const hierarchyError = assertActorCanAffect(interaction, targetMember, config);
  if (hierarchyError) {
    await interaction.reply({ content: hierarchyError, ephemeral: true });
    return true;
  }

  if (!targetMember.moderatable) {
    await interaction.reply({ content: "Bu kullanici bot tarafindan susturulamiyor. Rol hiyerarsisini kontrol et.", ephemeral: true });
    return true;
  }

  await targetMember.timeout(durationMs, `${interaction.user.tag}: ${reason}`);
  storage.incrementDailyAction(interaction.guild.id, todayKey(), interaction.user.id, "mute");

  await logAction(interaction.client, config, {
    color: 0x6c5ce7,
    title: "Susturma",
    fields: [
      { name: "Yetkili", value: memberLabel(interaction.member), inline: false },
      { name: "Oyuncu", value: memberLabel(targetMember), inline: false },
      { name: "Sure", value: formatDuration(durationMs), inline: true },
      { name: "Sebep", value: reason, inline: false }
    ]
  });

  await interaction.reply({ content: `${targetUser.tag} ${formatDuration(durationMs)} susturuldu.`, ephemeral: true });
  return true;
}

async function handleUnmute(interaction, storage, config) {
  const targetUser = interaction.options.getUser("kullanici", true);
  const reason = interaction.options.getString("sebep") || "Sebep girilmedi";
  const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  const targetError = assertMemberTarget(interaction, targetMember);

  if (!canMute(interaction.member, config)) {
    await interaction.reply({ content: "Susturma kaldirma yetkin yok.", ephemeral: true });
    return true;
  }

  if (targetError) {
    await interaction.reply({ content: targetError, ephemeral: true });
    return true;
  }

  const hierarchyError = assertActorCanAffect(interaction, targetMember, config);
  if (hierarchyError) {
    await interaction.reply({ content: hierarchyError, ephemeral: true });
    return true;
  }

  await targetMember.timeout(null, `${interaction.user.tag}: ${reason}`);

  await logAction(interaction.client, config, {
    color: 0x00b894,
    title: "Susturma kaldirildi",
    fields: [
      { name: "Yetkili", value: memberLabel(interaction.member), inline: false },
      { name: "Oyuncu", value: memberLabel(targetMember), inline: false },
      { name: "Sebep", value: reason, inline: false }
    ]
  });

  await interaction.reply({ content: `${targetUser.tag} susturmasi kaldirildi.`, ephemeral: true });
  return true;
}

async function handleRoleChange(interaction, config, action) {
  const targetUser = interaction.options.getUser("kullanici", true);
  const role = interaction.options.getRole("rol", true);
  const reason = interaction.options.getString("sebep") || "Sebep girilmedi";
  const targetMember = await interaction.guild.members.fetch(targetUser.id).catch(() => null);
  const targetError = assertMemberTarget(interaction, targetMember);

  if (targetError) {
    await interaction.reply({ content: targetError, ephemeral: true });
    return true;
  }

  const hierarchyError = assertActorCanAffect(interaction, targetMember, config);
  if (hierarchyError) {
    await interaction.reply({ content: hierarchyError, ephemeral: true });
    return true;
  }

  if (!roleBelowBot(interaction.guild, role)) {
    await interaction.reply({ content: "Botun rolu bu rolun ustunde olmadigi icin islem yapamam.", ephemeral: true });
    return true;
  }

  const policy = getRolePolicy(interaction.member, role, action, config);
  if (!policy.allowed) {
    await interaction.reply({ content: policy.reason, ephemeral: true });
    return true;
  }

  if (action === "add") {
    await targetMember.roles.add(role, `${interaction.user.tag}: ${reason}`);
  } else {
    await targetMember.roles.remove(role, `${interaction.user.tag}: ${reason}`);
  }

  const title = action === "add" ? "Rol verildi" : "Rol alindi";
  await logAction(interaction.client, config, {
    color: action === "add" ? 0x00b894 : 0xffb020,
    title,
    fields: [
      { name: "Yetkili", value: memberLabel(interaction.member), inline: false },
      { name: "Oyuncu", value: memberLabel(targetMember), inline: false },
      { name: "Rol", value: `<@&${role.id}>`, inline: true },
      { name: "Yetki tipi", value: policy.reason, inline: true },
      { name: "Sebep", value: reason, inline: false }
    ]
  });

  await interaction.reply({
    content: `${targetUser.tag} icin ${role.name} rolu ${action === "add" ? "verildi" : "alindi"}.`,
    ephemeral: true
  });
  return true;
}

async function handleCharacterApproval(interaction, config, type) {
  if (!canApproveCharacter(interaction.member, config)) {
    await interaction.reply({ content: "Karakter onay yetkin yok.", ephemeral: true });
    return true;
  }

  const targetUser = interaction.options.getUser("kullanici", true);
  const note = interaction.options.getString("not") || "Not girilmedi";
  const character = interaction.options.getString("karakter");
  const oldCharacter = interaction.options.getString("eski-karakter");
  const newCharacter = interaction.options.getString("yeni-karakter");

  await logAction(interaction.client, config, {
    color: 0x2f80ed,
    title: type === "change" ? "Karakter degisim onayi" : "Karakter onayi",
    fields: [
      { name: "Yetkili", value: memberLabel(interaction.member), inline: false },
      { name: "Oyuncu", value: memberLabel(targetUser), inline: false },
      {
        name: "Karakter",
        value: type === "change"
          ? `${oldCharacter || "Eski girilmedi"} -> ${newCharacter || "Yeni girilmedi"}`
          : (character || "Karakter adi girilmedi"),
        inline: false
      },
      { name: "Not", value: note, inline: false }
    ]
  });

  await interaction.reply({ content: `${targetUser.tag} icin karakter islemi loglandi.`, ephemeral: true });
  return true;
}

async function handleLimitStatus(interaction, storage, config) {
  const dayKey = todayKey();
  const record = storage.getDailyAction(interaction.guild.id, dayKey, interaction.user.id);
  const banLimit = getBanLimit(interaction.member, config);
  const kickLimit = getKickLimit(interaction.member, config);

  await interaction.reply({
    content: [
      `Gun: ${dayKey}`,
      `Ban: ${record.ban || 0}/${banLimit === Infinity ? "sinirsiz" : banLimit || 0}`,
      `Kick: ${record.kick || 0}/${kickLimit === Infinity ? "sinirsiz" : kickLimit || 0}`,
      `Mute: ${record.mute || 0}`
    ].join("\n"),
    ephemeral: true
  });
  return true;
}

async function handleVoiceStatus(interaction, config) {
  if (!canUseVoiceReview(interaction.member, config)) {
    await interaction.reply({ content: "Ses kayit/arsiv durumunu gorme yetkin yok.", ephemeral: true });
    return true;
  }

  const recordingText = config.voice.recordingEnabled
    ? "Kayit modu acik"
    : "Surekli ses kaydi kapali. Izinli/kayit bildirimi olan tasarimla acilmali.";

  await interaction.reply({
    content: [
      `Ses kanali: <#${config.voice.channelId}>`,
      `Durum: Bot kanalda bekler.`,
      `Kayit: ${recordingText}`
    ].join("\n"),
    ephemeral: true
  });
  return true;
}

function buildHelpEmbed(config) {
  return new EmbedBuilder()
    .setColor(0x111827)
    .setTitle("Creep Roleplay GuardBot Yardim")
    .setDescription("Yetki sistemi komutla calisir; kritik rol ve moderasyon islemleri log kanalina yazilir.")
    .addFields(
      {
        name: "Moderasyon",
        value: "`/ban`, `/kick`, `/sustur`, `/susturma-kaldir`, `/limit-durum`"
      },
      {
        name: "Rol ve karakter",
        value: "`/rol-ver`, `/rol-al`, `/karakter-onay`, `/karakter-degisim`"
      },
      {
        name: "Sistem",
        value: "`/durum-yenile`, `/ticket-panel`, `/uyari-sorgu`, `/uyari-sifirla`, `/ses-durum`"
      },
      {
        name: "Log kanallari",
        value: `Moderasyon: <#${config.logs.mainChannelId}>\nOyun ici admin: <#${config.logs.gameAdminChannelId}>`
      }
    )
    .setFooter({ text: "Komutsuz rol verme yakalanir ve yetki alma sistemi devreye girer." });
}

async function handleModerationCommand(interaction, storage, config) {
  switch (interaction.commandName) {
    case "ban":
      return handleBan(interaction, storage, config);
    case "kick":
      return handleKick(interaction, storage, config);
    case "sustur":
      return handleMute(interaction, storage, config);
    case "susturma-kaldir":
      return handleUnmute(interaction, storage, config);
    case "rol-ver":
      return handleRoleChange(interaction, config, "add");
    case "rol-al":
      return handleRoleChange(interaction, config, "remove");
    case "karakter-onay":
      return handleCharacterApproval(interaction, config, "approve");
    case "karakter-degisim":
      return handleCharacterApproval(interaction, config, "change");
    case "limit-durum":
      return handleLimitStatus(interaction, storage, config);
    case "ses-durum":
      return handleVoiceStatus(interaction, config);
    case "yardim":
      await interaction.reply({ embeds: [buildHelpEmbed(config)], ephemeral: true });
      return true;
    default:
      return false;
  }
}

module.exports = { handleModerationCommand, memberLabel };
