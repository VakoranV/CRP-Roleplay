const path = require("node:path");
const dotenv = require("dotenv");

dotenv.config();

function parseCsv(value) {
  return String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseMsFromSeconds(value, fallbackSeconds) {
  const seconds = Number(value || fallbackSeconds);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return fallbackSeconds * 1000;
  }

  return Math.max(30, seconds) * 1000;
}

function parseStatusUpdateMs(value) {
  const seconds = Number(value || 600);
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 600 * 1000;
  }

  return Math.max(600, seconds) * 1000;
}

function parsePort(value) {
  const port = Number(value || 30120);
  return Number.isInteger(port) && port > 0 ? port : 30120;
}

function parsePositiveInt(value, fallback) {
  const number = Number(value || fallback);
  return Number.isInteger(number) && number > 0 ? number : fallback;
}

function cleanText(value, fallback = "") {
  const text = String(value || "").trim();
  return text || fallback;
}

const defaultStatusChannelIds = [
  "1512781671135576266"
];

const ownerNotifyId = cleanText(process.env.OWNER_NOTIFY_ID, "905510931709165639");
const ownerIds = Array.from(new Set([...parseCsv(process.env.OWNER_IDS), ownerNotifyId].filter(Boolean)));
const protectedRoleIds = parseCsv(process.env.PROTECTED_ROLE_IDS).length
  ? parseCsv(process.env.PROTECTED_ROLE_IDS)
  : ["1512414646550794290", "1512432903777157130"];

const config = {
  discordToken: cleanText(process.env.DISCORD_TOKEN),
  guildId: cleanText(process.env.GUILD_ID),
  ownerIds,
  ownerNotifyId,
  storagePath: path.join(__dirname, "..", "data", "state.json"),
  logs: {
    mainChannelId: cleanText(process.env.MAIN_LOG_CHANNEL_ID, "1512775704507580526"),
    gameAdminChannelId: cleanText(process.env.GAME_ADMIN_LOG_CHANNEL_ID, "1512775704507580526"),
    fivemJoinChannelId: cleanText(process.env.FIVEM_JOIN_LOG_CHANNEL_ID, "1513837571862433902"),
    weaponChannelId: cleanText(process.env.FIVEM_WEAPON_LOG_CHANNEL_ID, "1513837727856988221"),
    robberyChannelId: cleanText(process.env.FIVEM_ROBBERY_LOG_CHANNEL_ID, "1513837798019305513"),
    icCharacterChannelId: cleanText(process.env.FIVEM_IC_LOG_CHANNEL_ID, "1513837819297005779")
  },
  bot: {
    activityText: "Creep Roleplay"
  },
  status: {
    channelIds: parseCsv(process.env.STATUS_CHANNEL_IDS).length
      ? parseCsv(process.env.STATUS_CHANNEL_IDS)
      : defaultStatusChannelIds,
    updateMs: parseStatusUpdateMs(process.env.STATUS_UPDATE_SECONDS),
    title: cleanText(process.env.STATUS_TITLE, "Creep Roleplay"),
    bannerUrl: cleanText(
      process.env.STATUS_BANNER_URL,
      "https://raw.githubusercontent.com/VakoranV/CRP-Roleplay/main/assets/status-banner.gif"
    ),
    logoUrl: cleanText(
      process.env.STATUS_LOGO_URL,
      "https://raw.githubusercontent.com/VakoranV/CRP-Roleplay/main/assets/status-logo.gif"
    ),
    notifyRoleId: cleanText(process.env.STATUS_NOTIFY_ROLE_ID, "1512415466436432003"),
    cleanupBotMessages: cleanText(process.env.STATUS_CLEANUP_BOT_MESSAGES, "true").toLowerCase() !== "false"
  },
  fivem: {
    host: cleanText(process.env.FIVEM_HOST, "45.147.47.211"),
    port: parsePort(process.env.FIVEM_PORT),
    connect: cleanText(process.env.FIVEM_CONNECT, "connect 45.147.47.211"),
    statusUrl: cleanText(process.env.FIVEM_STATUS_URL)
  },
  moderation: {
    ruleRoleId: cleanText(process.env.PROFANITY_RULE_ROLE_ID, "1512415466436432003"),
    strikesBeforeFirstWarning: 3,
    warningRoleIds: {
      1: cleanText(process.env.WARNING_ROLE_1_ID, "1513121176317202623"),
      2: cleanText(process.env.WARNING_ROLE_2_ID, "1513121179450343545"),
      3: cleanText(process.env.WARNING_ROLE_3_ID, "1513121184601084095")
    }
  },
  roles: {
    autoJoinRole: cleanText(process.env.AUTO_JOIN_ROLE_ID, "1512414646550794290"),
    basePlayer: cleanText(process.env.WHITELIST_ROLE_ID, cleanText(process.env.PROFANITY_RULE_ROLE_ID, "1512415466436432003")),
    staff: cleanText(process.env.STAFF_ROLE_ID, "1512443972159803524"),
    whitelistManager: cleanText(process.env.WHITELIST_MANAGER_ROLE_ID, "1513117878185099334"),
    characterApprover: cleanText(process.env.CHARACTER_APPROVER_ROLE_ID, "1512444156922822696"),
    illegalManager: cleanText(process.env.ILLEGAL_MANAGER_ROLE_ID, "1513121413941432360"),
    unlimitedBan: cleanText(process.env.UNLIMITED_BAN_ROLE_ID, "1513117879963353239"),
    gameAdmin: cleanText(process.env.GAME_ADMIN_ROLE_ID, "1512428916134907995"),
    limitedMod: cleanText(process.env.LIMITED_MOD_ROLE_ID, "1512429014973943928"),
    muteMod: cleanText(process.env.MUTE_MOD_ROLE_ID, "1512429189637345480"),
    specialRoleManager: cleanText(process.env.SPECIAL_ROLE_MANAGER_ROLE_ID, "1512429409666207813"),
    roleManager: cleanText(process.env.ROLE_MANAGER_ROLE_ID, "1512429620430110780"),
    dailyBan3: cleanText(process.env.DAILY_BAN_3_ROLE_ID, "1512432472749637752"),
    dailyKick3: cleanText(process.env.DAILY_KICK_3_ROLE_ID, "1512432536385748992"),
    specialRemovable: cleanText(process.env.SPECIAL_REMOVABLE_ROLE_ID, "1512414646550794290"),
    protectedRoleIds
  },
  adminLog: {
    enabled: cleanText(process.env.FIVEM_LOG_ENABLED, "true").toLowerCase() !== "false",
    port: parsePositiveInt(process.env.FIVEM_LOG_PORT, 3117),
    secret: cleanText(process.env.FIVEM_LOG_SECRET, "degistir-beni")
  },
  voice: {
    channelId: cleanText(process.env.VOICE_CHANNEL_ID, "1512465438976639247"),
    reviewRoleIds: parseCsv(process.env.VOICE_REVIEW_ROLE_IDS).length
      ? parseCsv(process.env.VOICE_REVIEW_ROLE_IDS)
      : ["1512427745508855960", "1512427476909818007", "1512427393933901845"],
    recordingEnabled: cleanText(process.env.VOICE_RECORDING_ENABLED, "false").toLowerCase() === "true",
    recordingMaxMs: parsePositiveInt(process.env.VOICE_RECORDING_MAX_SECONDS, 600) * 1000,
    selfMute: cleanText(process.env.VOICE_SELF_MUTE, "false").toLowerCase() === "true",
    selfDeaf: cleanText(process.env.VOICE_SELF_DEAF, "false").toLowerCase() === "true"
  },
  ticket: {
    channelId: cleanText(process.env.TICKET_CHANNEL_ID, "1513523938947239936")
  }
};

module.exports = { config, parseCsv };
