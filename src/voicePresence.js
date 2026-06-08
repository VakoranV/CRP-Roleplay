const {
  VoiceConnectionStatus,
  entersState,
  getVoiceConnection,
  joinVoiceChannel
} = require("@discordjs/voice");

let connection = null;
let reconnectTimer = null;

async function connectVoice(client, config) {
  if (!config.voice.channelId) {
    return null;
  }

  const channel = await client.channels.fetch(config.voice.channelId).catch(() => null);
  if (!channel || !channel.isVoiceBased() || !channel.guild) {
    throw new Error("Ses kanalı bulunamadı veya voice kanalı değil.");
  }

  const existing = getVoiceConnection(channel.guild.id);
  if (existing) {
    connection = existing;
    return connection;
  }

  connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: channel.guild.id,
    adapterCreator: channel.guild.voiceAdapterCreator,
    selfDeaf: config.voice.selfDeaf,
    selfMute: config.voice.selfMute
  });

  connection.on(VoiceConnectionStatus.Disconnected, () => {
    scheduleReconnect(client, config);
  });

  connection.on(VoiceConnectionStatus.Destroyed, () => {
    scheduleReconnect(client, config);
  });

  await entersState(connection, VoiceConnectionStatus.Ready, 20000);
  console.log(`[voice] ${channel.name} kanalına girildi.`);
  return connection;
}

function scheduleReconnect(client, config) {
  if (reconnectTimer) {
    return;
  }

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectVoice(client, config).catch((error) => {
      console.error(`[voice] yeniden bağlantı başarısız: ${error.message}`);
      scheduleReconnect(client, config);
    });
  }, 15000);
}

function destroyVoice() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  if (connection) {
    connection.destroy();
    connection = null;
  }
}

module.exports = { connectVoice, destroyVoice };
