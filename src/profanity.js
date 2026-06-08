const turkishMap = new Map([
  ["ı", "i"],
  ["İ", "i"],
  ["ğ", "g"],
  ["Ğ", "g"],
  ["ü", "u"],
  ["Ü", "u"],
  ["ş", "s"],
  ["Ş", "s"],
  ["ö", "o"],
  ["Ö", "o"],
  ["ç", "c"],
  ["Ç", "c"],
  ["@", "a"],
  ["4", "a"],
  ["0", "o"],
  ["1", "i"],
  ["!", "i"],
  ["3", "e"],
  ["5", "s"],
  ["7", "t"],
  ["$", "s"]
]);

const familyWords = new Set([
  "aile",
  "ailen",
  "aileni",
  "ana",
  "anan",
  "anani",
  "anne",
  "annen",
  "anneni",
  "baba",
  "baban",
  "babani",
  "baci",
  "bacini",
  "kardes",
  "kardesin",
  "kardesini",
  "sulale",
  "sulalen",
  "sulaleni"
]);

const exactProfanity = new Set([
  "amk",
  "amq",
  "aq",
  "mk",
  "oc",
  "orospu",
  "pic",
  "gavat",
  "yarrak",
  "yarak",
  "got",
  "gotveren",
  "amcik"
]);

const safeWords = new Set([
  "sikayet",
  "sikayeti",
  "sikayetci",
  "sikinti",
  "sikintili",
  "sikca"
]);

function normalizeText(input) {
  const lower = String(input || "").toLocaleLowerCase("tr-TR");
  let mapped = "";

  for (const char of lower) {
    mapped += turkishMap.get(char) || char;
  }

  const spaced = mapped
    .replace(/(.)\1{2,}/g, "$1$1")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

  return {
    spaced,
    compact: spaced.replace(/\s+/g, ""),
    words: spaced ? spaced.split(/\s+/g) : []
  };
}

function isProfaneWord(word) {
  if (!word || safeWords.has(word)) {
    return false;
  }

  if (exactProfanity.has(word)) {
    return true;
  }

  if (/^(sik|sk)(tir|er|eyim|eym|iyim|im|mek|ti|tin|ler|icem|icem|ersin|ersiniz)?$/.test(word)) {
    return true;
  }

  if (/^(orospu|pic|gavat|amcik|yarrak|yarak|gotveren)/.test(word)) {
    return true;
  }

  return false;
}

function hasCompactProfanity(compact) {
  return [
    /a+m+k+/,
    /a+q+/,
    /o+r+o+s+p+u+/,
    /g+o+t+v+e+r+e+n+/,
    /a+m+c+i+k+/,
    /y+a+r+r?a+k+/
  ].some((pattern) => pattern.test(compact));
}

function detectFamilyProfanity(normalized) {
  const { words, compact } = normalized;

  for (let index = 0; index < words.length; index += 1) {
    if (!familyWords.has(words[index])) {
      continue;
    }

    const start = Math.max(0, index - 4);
    const end = Math.min(words.length - 1, index + 4);

    for (let cursor = start; cursor <= end; cursor += 1) {
      if (cursor !== index && isProfaneWord(words[cursor])) {
        return true;
      }
    }
  }

  const familyNearProfanityPatterns = [
    /(anan|anani|annen|anneni|baban|babani|baci|bacini|ailen|aileni|sulalen|sulaleni).{0,24}(sik|sk|orospu|amcik|pic|got)/,
    /(sik|sk|orospu|amcik|pic|got).{0,24}(anan|anani|annen|anneni|baban|babani|baci|bacini|ailen|aileni|sulalen|sulaleni)/,
    /orospu.{0,12}cocugu/
  ];

  return familyNearProfanityPatterns.some((pattern) => pattern.test(compact));
}

function detectProfanity(input) {
  const normalized = normalizeText(input);
  const hasFamily = detectFamilyProfanity(normalized);
  const hasNormal = normalized.words.some(isProfaneWord) || hasCompactProfanity(normalized.compact);

  return {
    family: hasFamily,
    normal: hasNormal || hasFamily
  };
}

module.exports = { detectProfanity, normalizeText };
