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
        users: parsed.users || {}
      };
    } catch (error) {
      console.warn(`[storage] state okunamadi, temiz baslatiliyor: ${error.message}`);
      return this.empty();
    }
  }

  empty() {
    return {
      statusMessages: {},
      ticketPanels: {},
      tickets: {},
      users: {}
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
}

module.exports = { JsonStorage };
