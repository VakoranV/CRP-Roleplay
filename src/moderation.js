const { PermissionsBitField } = require("discord.js");
const { detectProfanity } = require("./profanity");

function hasModeratorPermission(member, config) {
  if (!member) {
    return false;
  }

  if (config.ownerIds.includes(member.id)) {
    return true;
  }

  return member.permissions.has(PermissionsBitField.Flags.ManageMessages)
    || member.permissions.has(PermissionsBitField.Flags.Administrator);
}

async function setWarningRole(member, config, level) {
  const roleIds = Object.values(config.moderation.warningRoleIds).filter(Boolean);
  const targetRoleId = config.moderation.warningRoleIds[level];

  for (const roleId of roleIds) {
    if (member.roles.cache.has(roleId) && roleId !== targetRoleId) {
      await member.roles.remove(roleId, "Creep Roleplay uyarı seviyesi güncellendi").catch(() => null);
    }
  }

  if (targetRoleId && !member.roles.cache.has(targetRoleId)) {
      await member.roles.add(targetRoleId, `Creep Roleplay uyarı ${level}`).catch(() => null);
  }
}

async function clearWarningRoles(member, config) {
  const roleIds = Object.values(config.moderation.warningRoleIds).filter(Boolean);

  for (const roleId of roleIds) {
    if (member.roles.cache.has(roleId)) {
      await member.roles.remove(roleId, "Creep Roleplay uyarı sıfırlama").catch(() => null);
    }
  }
}

async function sendTemporaryWarning(channel, content) {
  const reply = await channel.send({ content, allowedMentions: { users: [], roles: [] } }).catch(() => null);
  if (reply) {
    setTimeout(() => reply.delete().catch(() => null), 12000);
  }
}

async function handleModerationMessage(message, storage, config) {
  if (!message.guild || message.author.bot || !message.member) {
    return;
  }

  if (hasModeratorPermission(message.member, config)) {
    return;
  }

  if (!message.member.roles.cache.has(config.moderation.ruleRoleId)) {
    return;
  }

  const detection = detectProfanity(message.content);
  const record = storage.getUser(message.guild.id, message.author.id);
  const shouldAct = detection.family || (record.warningLevel >= 1 && detection.normal);

  if (!shouldAct) {
    return;
  }

  await message.delete().catch(() => null);

  record.totalViolations += 1;
  record.lastViolationAt = new Date().toISOString();

  let text = "";

  if (record.warningLevel < 1) {
    record.familyStrikes += 1;
    const remaining = Math.max(0, config.moderation.strikesBeforeFirstWarning - record.familyStrikes);

    if (record.familyStrikes >= config.moderation.strikesBeforeFirstWarning) {
      record.warningLevel = 1;
      await setWarningRole(message.member, config, 1);
      text = `<@${message.author.id}> ailevi küfür yasağı sebebiyle 1. uyarı rolünü aldı.`;
    } else {
      text = `<@${message.author.id}> ailevi küfür yasak. İlk uyarıya kalan hak: ${remaining}.`;
    }
  } else if (record.warningLevel < 3) {
    record.warningLevel += 1;
    await setWarningRole(message.member, config, record.warningLevel);
    text = `<@${message.author.id}> küfür ihlali sebebiyle ${record.warningLevel}. uyarı rolünü aldı.`;
  } else {
    text = `<@${message.author.id}> zaten 3. uyarı seviyesinde. Mesaj silindi.`;
  }

  storage.setUser(message.guild.id, message.author.id, record);
  await sendTemporaryWarning(message.channel, text);
}

function formatWarningRecord(record) {
  if (!record) {
    return "Kayit yok.";
  }

  return [
    `Uyarı seviyesi: ${record.warningLevel || 0}`,
    `Ailevi küfür ihlali: ${record.familyStrikes || 0}`,
    `Toplam ihlal: ${record.totalViolations || 0}`,
    `Son ihlal: ${record.lastViolationAt || "Yok"}`
  ].join("\n");
}

module.exports = {
  clearWarningRoles,
  formatWarningRecord,
  handleModerationMessage,
  hasModeratorPermission,
  setWarningRole
};
