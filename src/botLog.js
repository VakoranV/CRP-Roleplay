const { logAction } = require("./logger");

async function logBotEvent(client, config, title, description, color = 0x2f80ed) {
  if (!client?.isReady?.()) {
    return null;
  }

  return logAction(client, config, {
    channelId: config.logs.mainChannelId,
    color,
    title,
    description
  });
}

async function logBotError(client, config, scope, error) {
  const message = error?.stack || error?.message || String(error);
  return logBotEvent(client, config, `Bot hata: ${scope}`, message.slice(0, 3900), 0xff4757);
}

module.exports = { logBotEvent, logBotError };
