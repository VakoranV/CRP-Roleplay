const { AuditLogEvent } = require("discord.js");
const { logAction } = require("./logger");
const { isOwner, stripAuthority } = require("./policy");
const { memberLabel } = require("./moderationActions");

function roleDiff(oldMember, newMember) {
  const oldIds = new Set(oldMember.roles.cache.keys());
  const newIds = new Set(newMember.roles.cache.keys());
  const added = [];
  const removed = [];

  for (const [roleId, role] of newMember.roles.cache) {
    if (!oldIds.has(roleId)) {
      added.push(role);
    }
  }

  for (const [roleId, role] of oldMember.roles.cache) {
    if (!newIds.has(roleId)) {
      removed.push(role);
    }
  }

  return { added, removed };
}

async function findRoleUpdateExecutor(oldMember, newMember) {
  const logs = await newMember.guild.fetchAuditLogs({
    type: AuditLogEvent.MemberRoleUpdate,
    limit: 5
  }).catch(() => null);

  if (!logs) {
    return null;
  }

  const now = Date.now();
  return logs.entries.find((entry) => {
    return entry.target?.id === newMember.id
      && now - entry.createdTimestamp < 10000;
  }) || null;
}

async function logGameAdminRoleChange(oldMember, newMember, config, changes, auditEntry) {
  const gameAdminRoleId = config.roles.gameAdmin;
  if (!gameAdminRoleId) {
    return;
  }

  const addedGameAdmin = changes.added.find((role) => role.id === gameAdminRoleId);
  const removedGameAdmin = changes.removed.find((role) => role.id === gameAdminRoleId);

  if (!addedGameAdmin && !removedGameAdmin) {
    return;
  }

  const executor = auditEntry?.executor;
  const executorMember = executor
    ? await newMember.guild.members.fetch(executor.id).catch(() => null)
    : null;
  const added = Boolean(addedGameAdmin);
  const role = addedGameAdmin || removedGameAdmin;

  await logAction(newMember.client, config, {
    channelId: config.logs.gameAdminChannelId || config.logs.mainChannelId,
    color: added ? 0x3bd674 : 0xffb020,
    title: added ? "Yetkili rolü verildi" : "Yetkili rolü alındı",
    fields: [
      { name: added ? "Rol verilen" : "Rol alınan", value: memberLabel(newMember), inline: false },
      {
        name: "İşlem yapan",
        value: executorMember ? memberLabel(executorMember) : (executor ? `${executor.tag} (${executor.id})` : "Audit log bulunamadı."),
        inline: false
      },
      { name: "Rol", value: `<@&${role.id}>`, inline: false }
    ]
  });
}

async function handleUnauthorizedRoleAdd(oldMember, newMember, config) {
  if (oldMember.partial || newMember.partial || oldMember.user.bot) {
    return;
  }

  const changes = roleDiff(oldMember, newMember);
  const addedRoles = changes.added;
  if (!addedRoles.length && !changes.removed.length) {
    return;
  }

  const auditEntry = await findRoleUpdateExecutor(oldMember, newMember);
  await logGameAdminRoleChange(oldMember, newMember, config, changes, auditEntry);

  if (!addedRoles.length) {
    return;
  }

  const executor = auditEntry?.executor;

  if (!executor || executor.bot || executor.id === newMember.client.user.id) {
    return;
  }

  const executorMember = await newMember.guild.members.fetch(executor.id).catch(() => null);
  if (!executorMember || isOwner(executorMember, config)) {
    return;
  }

  const removed = await stripAuthority(
    executorMember,
    config,
    `Komutsuz rol verme yakalandı: ${newMember.user.tag}`
  );

  await logAction(newMember.client, config, {
    color: 0xff4757,
    title: "Komutsuz rol verme yakalandı",
    content: config.ownerNotifyId ? `<@${config.ownerNotifyId}>` : undefined,
    fields: [
      { name: "Rol veren", value: memberLabel(executorMember), inline: false },
      { name: "Rol verilen", value: memberLabel(newMember), inline: false },
      { name: "Eklenen roller", value: addedRoles.map((role) => `<@&${role.id}>`).join(", "), inline: false },
      {
        name: "Alınan yetki rolleri",
        value: removed.length ? removed.map((roleId) => `<@&${roleId}>`).join(", ") : "Alınabilecek yetki rolü yoktu.",
        inline: false
      }
    ]
  });
}

module.exports = { handleUnauthorizedRoleAdd };
