const MAX_TIMEOUT_MS = 28 * 24 * 60 * 60 * 1000;

function todayKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

function parseDuration(input) {
  const raw = String(input || "").trim().toLowerCase();
  const match = raw.match(/^(\d{1,4})(s|sn|m|dk|h|sa|d|g)$/);

  if (!match) {
    return null;
  }

  const amount = Number(match[1]);
  const unit = match[2];
  const multiplier = {
    s: 1000,
    sn: 1000,
    m: 60 * 1000,
    dk: 60 * 1000,
    h: 60 * 60 * 1000,
    sa: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    g: 24 * 60 * 60 * 1000
  }[unit];

  const value = amount * multiplier;
  if (!Number.isFinite(value) || value <= 0 || value > MAX_TIMEOUT_MS) {
    return null;
  }

  return value;
}

function formatDuration(ms) {
  if (ms % (24 * 60 * 60 * 1000) === 0) {
    return `${ms / (24 * 60 * 60 * 1000)} gün`;
  }

  if (ms % (60 * 60 * 1000) === 0) {
    return `${ms / (60 * 60 * 1000)} saat`;
  }

  if (ms % (60 * 1000) === 0) {
    return `${ms / (60 * 1000)} dakika`;
  }

  return `${Math.round(ms / 1000)} saniye`;
}

module.exports = { MAX_TIMEOUT_MS, formatDuration, parseDuration, todayKey };
