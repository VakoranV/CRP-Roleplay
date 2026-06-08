const fs = require("node:fs");
const path = require("node:path");
const { pipeline } = require("node:stream/promises");
const { EndBehaviorType, getVoiceConnection } = require("@discordjs/voice");
const { MessageFlags } = require("discord.js");
const prism = require("prism-media");
const { formatDuration, parseDuration } = require("./time");

const activeRecordings = new Map();

function safePart(value) {
  return String(value || "user")
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32) || "user";
}

function timestampPart() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

function getRecordingDir() {
  const dir = path.join(__dirname, "..", "recordings");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function getAttachableFiles(files) {
  const attachable = [];
  let totalBytes = 0;
  const maxTotalBytes = 22 * 1024 * 1024;

  for (const file of files) {
    if (!fs.existsSync(file.path)) {
      continue;
    }

    const stat = fs.statSync(file.path);
    if (stat.size < 512 || stat.size > maxTotalBytes) {
      continue;
    }

    if (totalBytes + stat.size > maxTotalBytes || attachable.length >= 8) {
      break;
    }

    attachable.push({ attachment: file.path, name: file.name });
    totalBytes += stat.size;
  }

  return attachable;
}

async function startVoiceRecording(interaction, config, durationInput) {
  if (activeRecordings.has(interaction.guildId)) {
    await interaction.reply({ content: "Bu sunucuda zaten aktif bir ses kaydı var.", flags: MessageFlags.Ephemeral });
    return true;
  }

  const durationMs = parseDuration(durationInput || "10m");
  if (!durationMs || durationMs > config.voice.recordingMaxMs) {
    await interaction.reply({
      content: `Süre geçersiz. En fazla ${formatDuration(config.voice.recordingMaxMs)} kayıt alabilirsin. Örnek: 5m`,
      flags: MessageFlags.Ephemeral
    });
    return true;
  }

  const connection = getVoiceConnection(interaction.guildId);
  if (!connection) {
    await interaction.reply({ content: "Bot şu anda ses kanalına bağlı değil.", flags: MessageFlags.Ephemeral });
    return true;
  }

  const voiceChannel = interaction.guild.members.me?.voice?.channel;
  if (!voiceChannel) {
    await interaction.reply({ content: "Botun bağlı olduğu ses kanalı bulunamadı.", flags: MessageFlags.Ephemeral });
    return true;
  }

  const recordingDir = getRecordingDir();
  const startedAt = timestampPart();
  const files = [];
  const streams = new Map();
  const promises = [];
  const receiver = connection.receiver;
  let stopped = false;
  let segmentCount = 0;

  function startUserStream(userId) {
    if (stopped || streams.has(userId)) {
      return;
    }

    const member = voiceChannel.members.get(userId);
    if (!member || member.user.bot) {
      return;
    }

    segmentCount += 1;
    const fileName = `${startedAt}-${safePart(member.user.username)}-${userId}-${segmentCount}.ogg`;
    const filePath = path.join(recordingDir, fileName);
    const opusStream = receiver.subscribe(userId, {
      end: {
        behavior: EndBehaviorType.AfterSilence,
        duration: 2000
      }
    });
    const oggStream = new prism.opus.OggLogicalBitstream({
      opusHead: new prism.opus.OpusHead({
        channelCount: 2,
        sampleRate: 48000
      }),
      pageSizeControl: {
        maxPackets: 10
      }
    });
    const output = fs.createWriteStream(filePath);

    streams.set(userId, opusStream);
    files.push({ path: filePath, name: fileName, userId });

    const promise = pipeline(opusStream, oggStream, output)
      .catch(() => null)
      .finally(() => {
        streams.delete(userId);
      });
    promises.push(promise);
  }

  const onSpeakingStart = (userId) => startUserStream(userId);
  receiver.speaking.on("start", onSpeakingStart);
  activeRecordings.set(interaction.guildId, { startedAt, files });

  await interaction.reply({
    content: `Ses kaydı başladı. Kanal: <#${voiceChannel.id}> Süre: ${formatDuration(durationMs)}`,
    flags: MessageFlags.Ephemeral
  });

  setTimeout(async () => {
    stopped = true;
    receiver.speaking.off("start", onSpeakingStart);

    for (const stream of streams.values()) {
      stream.destroy();
    }

    await Promise.allSettled(promises);
    activeRecordings.delete(interaction.guildId);

    const attachable = getAttachableFiles(files);
    const savedFiles = files
      .filter((file) => fs.existsSync(file.path) && fs.statSync(file.path).size >= 512)
      .map((file) => file.path);

    if (!savedFiles.length) {
      await interaction.followUp({
        content: "Ses kaydı bitti ama konuşma algılanmadı.",
        flags: MessageFlags.Ephemeral
      }).catch(() => null);
      return;
    }

    const content = [
      `Ses kaydı bitti. Dosya sayısı: ${savedFiles.length}`,
      attachable.length < savedFiles.length
        ? "Bazı dosyalar büyük olduğu için Discord'a eklenmedi; VDS recordings klasöründe duruyor."
        : ""
    ].filter(Boolean).join("\n");

    await interaction.followUp({
      content,
      files: attachable,
      flags: MessageFlags.Ephemeral
    }).catch(async () => {
      await interaction.channel?.send({
        content: `<@${interaction.user.id}> ses kaydı bitti fakat dosya gönderilemedi. VDS klasörü: \`C:\\bots\\CRP-Roleplay\\recordings\``,
        allowedMentions: { users: [interaction.user.id] }
      }).catch(() => null);
    });
  }, durationMs);

  return true;
}

module.exports = { startVoiceRecording };
