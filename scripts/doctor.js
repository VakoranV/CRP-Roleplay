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

requireSnowflake("PROFANITY_RULE_ROLE_ID", config.moderation.ruleRoleId);
requireSnowflake("WARNING_ROLE_1_ID", config.moderation.warningRoleIds[1]);
requireSnowflake("WARNING_ROLE_2_ID", config.moderation.warningRoleIds[2]);
requireSnowflake("WARNING_ROLE_3_ID", config.moderation.warningRoleIds[3]);
requireSnowflake("TICKET_CHANNEL_ID", config.ticket.channelId);

if (!config.fivem.host && !config.fivem.statusUrl) {
  warnings.push("FIVEM_HOST veya FIVEM_STATUS_URL bos. Durum mesaji kapali gorunebilir.");
}

if (!config.fivem.connect || config.fivem.connect.includes("BURAYA")) {
  warnings.push("FIVEM_CONNECT guncellenmeli.");
}

if (config.status.updateMs < 60000) {
  warnings.push("STATUS_UPDATE_SECONDS 60 altinda. Discord rate limit icin 60 onerilir.");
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
