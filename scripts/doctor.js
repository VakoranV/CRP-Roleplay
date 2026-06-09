const { config } = require("../src/config");

const snowflake = /^\d{17,20}$/;
const problems = [];
const warnings = [];

function requireSnowflake(name, value) {
  if (!snowflake.test(String(value || ""))) {
    problems.push(`${name} gecersiz: ${value || "(bos)"}`);
  }
}

if (!config.discordToken || config.discordToken === "BOT_TOKEN_BURAYA") {
  problems.push("DISCORD_TOKEN eksik.");
}

for (const channelId of config.status.channelIds) {
  requireSnowflake("STATUS_CHANNEL_IDS", channelId);
}

requireSnowflake("STATUS_NOTIFY_ROLE_ID", config.status.notifyRoleId);
requireSnowflake("PROFANITY_RULE_ROLE_ID", config.moderation.ruleRoleId);
requireSnowflake("WARNING_ROLE_1_ID", config.moderation.warningRoleIds[1]);
requireSnowflake("WARNING_ROLE_2_ID", config.moderation.warningRoleIds[2]);
requireSnowflake("WARNING_ROLE_3_ID", config.moderation.warningRoleIds[3]);
requireSnowflake("TICKET_CHANNEL_ID", config.ticket.channelId);
requireSnowflake("OWNER_NOTIFY_ID", config.ownerNotifyId);
requireSnowflake("MAIN_LOG_CHANNEL_ID", config.logs.mainChannelId);
requireSnowflake("GAME_ADMIN_LOG_CHANNEL_ID", config.logs.gameAdminChannelId);
requireSnowflake("FIVEM_JOIN_LOG_CHANNEL_ID", config.logs.fivemJoinChannelId);
requireSnowflake("FIVEM_WEAPON_LOG_CHANNEL_ID", config.logs.weaponChannelId);
requireSnowflake("FIVEM_ROBBERY_LOG_CHANNEL_ID", config.logs.robberyChannelId);
requireSnowflake("FIVEM_IC_LOG_CHANNEL_ID", config.logs.icCharacterChannelId);
requireSnowflake("VOICE_CHANNEL_ID", config.voice.channelId);

for (const [name, roleId] of Object.entries(config.roles)) {
  if (Array.isArray(roleId)) {
    for (const item of roleId) {
      requireSnowflake(`${name}[]`, item);
    }
  } else {
    requireSnowflake(name, roleId);
  }
}

for (const roleId of config.voice.reviewRoleIds) {
  requireSnowflake("VOICE_REVIEW_ROLE_IDS", roleId);
}

if (!config.fivem.host && !config.fivem.statusUrl) {
  warnings.push("FIVEM_HOST veya FIVEM_STATUS_URL bos. Durum mesaji kapali gorunebilir.");
}

if (!config.fivem.connect || config.fivem.connect.includes("BURAYA")) {
  warnings.push("FIVEM_CONNECT guncellenmeli.");
}

if (config.status.updateMs < 60000) {
  warnings.push("STATUS_UPDATE_SECONDS 60 altinda. Discord rate limit icin 60 onerilir.");
}

if (config.adminLog.enabled && config.adminLog.secret === "degistir-beni") {
  warnings.push("FIVEM_LOG_SECRET varsayilan degerde. VDS ve FiveM server.cfg icin ozel bir gizli anahtar gir.");
}

if (config.voice.recordingEnabled) {
  warnings.push("VOICE_RECORDING_ENABLED acik gorunuyor. Bu surum surekli ses arsivi kaydetmez; izinli kayit tasarimi gerekir.");
}

for (const warning of warnings) {
  console.warn(`WARN ${warning}`);
}

if (problems.length) {
  for (const problem of problems) {
    console.error(`FAIL ${problem}`);
  }

  process.exit(1);
}

console.log("OK Ayarlar temel olarak dogru gorunuyor.");
