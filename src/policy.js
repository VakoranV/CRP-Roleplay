const { PermissionsBitField } = require("discord.js");

function hasRole(member, roleId) {
  return Boolean(roleId && member?.roles?.cache?.has(roleId));
}

function hasAnyRole(member, roleIds) {
  return roleIds.some((roleId) => hasRole(member, roleId));
}

function isOwner(member, config) {
  return Boolean(member && config.ownerIds.includes(member.id));
}

function isDiscordAdmin(member, config) {
  return isOwner(member, config) || member?.permissions?.has(PermissionsBitField.Flags.Administrator);
}

function maxFinite(values) {
  const finite = values.filter((value) => Number.isFinite(value));
  return finite.length ? Math.max(...finite) : null;
}

function getBanLimit(member, config) {
  if (isDiscordAdmin(member, config) || hasRole(member, config.roles.unlimitedBan)) {
    return Infinity;
  }

  const limits = [];
  if (hasRole(member, config.roles.staff)) limits.push(10);
  if (hasRole(member, config.roles.limitedMod)) limits.push(5);
  if (hasRole(member, config.roles.dailyBan3)) limits.push(3);

  return maxFinite(limits);
}

function getKickLimit(member, config) {
  if (isDiscordAdmin(member, config) || hasRole(member, config.roles.staff)) {
    return Infinity;
  }

  const limits = [];
  if (hasRole(member, config.roles.limitedMod)) limits.push(5);
  if (hasRole(member, config.roles.dailyKick3)) limits.push(3);

  return maxFinite(limits);
}

function canMute(member, config) {
  return isDiscordAdmin(member, config)
    || hasAnyRole(member, [
      config.roles.staff,
      config.roles.limitedMod,
      config.roles.muteMod
    ]);
}

function canApproveCharacter(member, config) {
  return isDiscordAdmin(member, config) || hasRole(member, config.roles.characterApprover);
}

function canUseVoiceReview(member, config) {
  return isDiscordAdmin(member, config) || hasAnyRole(member, config.voice.reviewRoleIds);
}

function isProtectedRole(roleId, config) {
  return config.roles.protectedRoleIds.includes(roleId);
}

function roleBelowMember(member, role) {
  return role.position < member.roles.highest.position;
}

function roleBelowBot(guild, role) {
  const botMember = guild.members.me;
  return botMember && role.position < botMember.roles.highest.position;
}

function getRolePolicy(member, targetRole, action, config) {
  if (!member || !targetRole) {
    return { allowed: false, reason: "Uye veya rol bulunamadi." };
  }

  if (isDiscordAdmin(member, config)) {
    return { allowed: true, reason: "Owner/Admin" };
  }

  if (action === "add" && hasRole(member, config.roles.whitelistManager) && targetRole.id === config.roles.basePlayer) {
    return { allowed: true, reason: "Whitelist yetkilisi" };
  }

  if (hasRole(member, config.roles.specialRoleManager)) {
    if (action === "add" && targetRole.id === config.roles.basePlayer) {
      return { allowed: true, reason: "Ozel rol yetkilisi" };
    }

    if (action === "remove" && targetRole.id === config.roles.specialRemovable) {
      return { allowed: true, reason: "Ozel rol alma yetkilisi" };
    }
  }

  if (hasRole(member, config.roles.roleManager) || hasRole(member, config.roles.illegalManager)) {
    if (isProtectedRole(targetRole.id, config)) {
      return { allowed: false, reason: "Bu rol korumali listede." };
    }

    if (!roleBelowMember(member, targetRole)) {
      return { allowed: false, reason: "Kendi rolunun ustundeki veya ayni seviyedeki rol verilemez/alinamaz." };
    }

    return {
      allowed: true,
      reason: hasRole(member, config.roles.illegalManager) ? "Illegal sorumlusu" : "Rol yoneticisi"
    };
  }

  return { allowed: false, reason: "Bu rol icin yetkin yok." };
}

function getAuthorityRoleIds(config) {
  return Array.from(new Set([
    config.roles.staff,
    config.roles.whitelistManager,
    config.roles.characterApprover,
    config.roles.illegalManager,
    config.roles.unlimitedBan,
    config.roles.gameAdmin,
    config.roles.limitedMod,
    config.roles.muteMod,
    config.roles.specialRoleManager,
    config.roles.roleManager,
    config.roles.dailyBan3,
    config.roles.dailyKick3,
    ...Object.values(config.moderation.warningRoleIds)
  ].filter(Boolean)));
}

async function stripAuthority(member, config, reason) {
  const removed = [];

  for (const roleId of getAuthorityRoleIds(config)) {
    if (member.roles.cache.has(roleId)) {
      await member.roles.remove(roleId, reason).catch(() => null);
      removed.push(roleId);
    }
  }

  if (config.roles.basePlayer && !member.roles.cache.has(config.roles.basePlayer)) {
    await member.roles.add(config.roles.basePlayer, reason).catch(() => null);
  }

  return removed;
}

module.exports = {
  canApproveCharacter,
  canMute,
  canUseVoiceReview,
  getAuthorityRoleIds,
  getBanLimit,
  getKickLimit,
  getRolePolicy,
  hasAnyRole,
  hasRole,
  isDiscordAdmin,
  isOwner,
  roleBelowBot,
  stripAuthority
};
