const fs = require("node:fs");
const path = require("node:path");

class JsonStorage {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = this.load();
  }

  load() {
    try {
      if (!fs.existsSync(this.filePath)) {
        return this.empty();
      }

      const parsed = JSON.parse(fs.readFileSync(this.filePath, "utf8"));
      return {
        ...this.empty(),
        ...parsed,
        statusMessages: parsed.statusMessages || {},
        ticketPanels: parsed.ticketPanels || {},
        tickets: parsed.tickets || {},
        users: parsed.users || {},
        dailyActions: parsed.dailyActions || {},
        statusState: parsed.statusState || {}
      };
    } catch (error) {
      console.warn(`[storage] state okunamadı, temiz başlatılıyor: ${error.message}`);
      return this.empty();
    }
  }

  empty() {
    return {
      statusMessages: {},
      ticketPanels: {},
      tickets: {},
      users: {},
      dailyActions: {},
      statusState: {}
    };
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tempPath, `${JSON.stringify(this.data, null, 2)}\n`, "utf8");
    fs.renameSync(tempPath, this.filePath);
  }

  getGuildBucket(bucket, guildId) {
    if (!this.data[bucket][guildId]) {
      this.data[bucket][guildId] = {};
    }

    return this.data[bucket][guildId];
  }

  getStatusMessage(guildId, channelId) {
    return this.getGuildBucket("statusMessages", guildId)[channelId];
  }

  setStatusMessage(guildId, channelId, messageId) {
    this.getGuildBucket("statusMessages", guildId)[channelId] = messageId;
    this.save();
  }

  getTicketPanel(guildId) {
    return this.getGuildBucket("ticketPanels", guildId).messageId;
  }

  setTicketPanel(guildId, messageId) {
    this.getGuildBucket("ticketPanels", guildId).messageId = messageId;
    this.save();
  }

  getTicket(guildId, userId) {
    return this.getGuildBucket("tickets", guildId)[userId];
  }

  setTicket(guildId, userId, threadId) {
    this.getGuildBucket("tickets", guildId)[userId] = threadId;
    this.save();
  }

  clearTicket(guildId, userId) {
    delete this.getGuildBucket("tickets", guildId)[userId];
    this.save();
  }

  getUser(guildId, userId) {
    const users = this.getGuildBucket("users", guildId);
    if (!users[userId]) {
      users[userId] = {
        familyStrikes: 0,
        warningLevel: 0,
        totalViolations: 0,
        lastViolationAt: null
      };
    }

    return users[userId];
  }

  setUser(guildId, userId, record) {
    this.getGuildBucket("users", guildId)[userId] = record;
    this.save();
  }

  resetUser(guildId, userId) {
    delete this.getGuildBucket("users", guildId)[userId];
    this.save();
  }

  getDailyAction(guildId, dayKey, userId) {
    const guildActions = this.getGuildBucket("dailyActions", guildId);
    if (!guildActions[dayKey]) {
      guildActions[dayKey] = {};
    }

    if (!guildActions[dayKey][userId]) {
      guildActions[dayKey][userId] = {
        ban: 0,
        kick: 0,
        mute: 0
      };
    }

    return guildActions[dayKey][userId];
  }

  incrementDailyAction(guildId, dayKey, userId, action) {
    const record = this.getDailyAction(guildId, dayKey, userId);
    record[action] = Number(record[action] || 0) + 1;
    this.save();
    return record;
  }

  getStatusState(guildId) {
    return this.getGuildBucket("statusState", guildId).state;
  }

  setStatusState(guildId, state) {
    this.getGuildBucket("statusState", guildId).state = state;
    this.save();
  }
}

module.exports = { JsonStorage };
