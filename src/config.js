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

function parsePort(value) {
  const port = Number(value || 30120);
  return Number.isInteger(port) && port > 0 ? port : 30120;
}

function cleanText(value, fallback = "") {
  const text = String(value || "").trim();
  return text || fallback;
}

const defaultStatusChannelIds = [
  "1512781671135576266",
  "1512423949437243462"
];

const config = {
  discordToken: cleanText(process.env.DISCORD_TOKEN),
  guildId: cleanText(process.env.GUILD_ID),
  ownerIds: parseCsv(process.env.OWNER_IDS),
  storagePath: path.join(__dirname, "..", "data", "state.json"),
  status: {
    channelIds: parseCsv(process.env.STATUS_CHANNEL_IDS).length
      ? parseCsv(process.env.STATUS_CHANNEL_IDS)
      : defaultStatusChannelIds,
    updateMs: parseMsFromSeconds(process.env.STATUS_UPDATE_SECONDS, 60),
    title: cleanText(process.env.STATUS_TITLE, "Creep Roleplay"),
    bannerUrl: cleanText(process.env.STATUS_BANNER_URL)
  },
  fivem: {
    host: cleanText(process.env.FIVEM_HOST, "46.203.182.7"),
    port: parsePort(process.env.FIVEM_PORT),
    connect: cleanText(process.env.FIVEM_CONNECT, "connect 46.203.182.7"),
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
  ticket: {
    channelId: cleanText(process.env.TICKET_CHANNEL_ID, "1513523938947239936")
  }
};

module.exports = { config, parseCsv };
