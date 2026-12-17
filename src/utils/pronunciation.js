const NUMBER_WORDS = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  '11': 'eleven',
  '12': 'twelve',
  '15': 'fifteen',
  '20': 'twenty',
  '30': 'thirty',
  '40': 'forty',
  '50': 'fifty',
  '100': 'hundred'
};

const CONTRACTION_EXPANSIONS = {
  "im": ['i', 'am'],
  "i'm": ['i', 'am'],
  "youre": ['you', 'are'],
  "you're": ['you', 'are'],
  "hes": ['he', 'is'],
  "he's": ['he', 'is'],
  "shes": ['she', 'is'],
  "she's": ['she', 'is'],
  "its": ['it', 'is'],
  "it's": ['it', 'is'],
  "were": ['we', 'are'],
  "we're": ['we', 'are'],
  "theyre": ['they', 'are'],
  "they're": ['they', 'are'],
  "dont": ['do', 'not'],
  "don't": ['do', 'not'],
  "didnt": ['did', 'not'],
  "didn't": ['did', 'not'],
  "doesnt": ['does', 'not'],
  "doesn't": ['does', 'not'],
  "isnt": ['is', 'not'],
  "isn't": ['is', 'not'],
  "arent": ['are', 'not'],
  "aren't": ['are', 'not'],
  "cant": ['can', 'not'],
  "can't": ['can', 'not'],
  "couldnt": ['could', 'not'],
  "couldn't": ['could', 'not'],
  "wouldnt": ['would', 'not'],
  "wouldn't": ['would', 'not'],
  "whats": ['what', 'is'],
  "what's": ['what', 'is'],
  "wheres": ['where', 'is'],
  "where's": ['where', 'is'],
  "thats": ['that', 'is'],
  "that's": ['that', 'is'],
  "lets": ['let', 'us'],
  "let's": ['let', 'us'],
  "ill": ['i', 'will'],
  "i'll": ['i', 'will'],
  "id": ['i', 'would'],
  "i'd": ['i', 'would']
};

// Homophones that Web Speech API frequently substitutes even for native pronunciation
const HOMOPHONE_GROUPS = [
  ['to', 'too', 'two'],
  ['for', 'four'],
  ['meet', 'meat'],
  ['see', 'sea'],
  ['here', 'hear'],
  ['right', 'write'],
  ['know', 'no'],
  ['bye', 'buy', 'by'],
  ['hi', 'high'],
  ['there', 'their'],
  ['wait', 'weight'],
  ['sun', 'son'],
  ['one', 'won'],
  ['ate', 'eight'],
  ['wear', 'where'],
  ['hour', 'our']
];

const HOMOPHONE_MAP = new Map();
for (const group of HOMOPHONE_GROUPS) {
  for (const word of group) {
    HOMOPHONE_MAP.set(word, group[0]);
  }
}

export function cleanWord(raw) {
  return raw
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9']/g, '')
    .replace(/^'+|'+$/g, '');
}

function normalizeToken(raw) {
  const cleaned = cleanWord(raw);
  if (!cleaned) return '';
  if (NUMBER_WORDS[cleaned]) return NUMBER_WORDS[cleaned];
  return cleaned.replace(/'/g, '');
}

function expandSpokenTokens(transcript) {
  const rawTokens = transcript
    .replace(/[’‘]/g, "'")
    .replace(/-/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const out = [];
  for (const raw of rawTokens) {
    const cleaned = cleanWord(raw);
    if (!cleaned) continue;
    if (NUMBER_WORDS[cleaned]) {
      out.push(NUMBER_WORDS[cleaned]);
      continue;
    }
    const expanded = CONTRACTION_EXPANSIONS[cleaned];
    if (expanded) {
      out.push(...expanded);
    } else {
      out.push(cleaned.replace(/'/g, ''));
    }
  }
  return out;
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

// Lightweight phonetic key to catch similar-sounding pronunciations
function phoneticKey(word) {
  if (!word) return '';
  let w = word.toLowerCase();
  w = w
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/ck/g, 'k')
    .replace(/qu/g, 'kw')
    .replace(/x/g, 'ks')
    .replace(/z/g, 's')
    .replace(/v/g, 'f')
    .replace(/w/g, 'u')
    .replace(/y/g, 'i')
    .replace(/([a-z])\1+/g, '$1');

  // Keep leading char + consonant skeleton
  const first = w[0] || '';
  const rest = w.slice(1).replace(/[aeiou]/g, '');
  return first + rest;
}

function wordSimilarity(targetWord, spokenWord) {
  if (!targetWord || !spokenWord) return 0;
  if (targetWord === spokenWord) return 1.0;

  const h1 = HOMOPHONE_MAP.get(targetWord);
  const h2 = HOMOPHONE_MAP.get(spokenWord);
  if (h1 && h2 && h1 === h2) return 1.0;

  const maxLen = Math.max(targetWord.length, spokenWord.length);
  const editDist = levenshtein(targetWord, spokenWord);
  const orthoSim = 1 - editDist / maxLen;

  const p1 = phoneticKey(targetWord);
  const p2 = phoneticKey(spokenWord);
  const pMax = Math.max(p1.length, p2.length, 1);
  const pSim = 1 - levenshtein(p1, p2) / pMax;

  if (p1 === p2 && p1.length >= 2) {
    return Math.max(orthoSim, 0.78);
  }
  return Math.max(orthoSim, pSim * 0.88);
}

/**
 * Evaluates spoken transcript against target sentence word-by-word.
 * Returns { score, overallStatus, words: [{ display, clean, spoken, status, similarity, tip }] }
 * status: 'correct' (Hijau) | 'close' (Kuning) | 'wrong' (Merah)
 */
export function evaluatePronunciation(targetSentence, spokenTranscript) {
  const displayTokens = targetSentence
    .replace(/-/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  // Build target units (preserving original display token, handling contractions like "I'm")
  const targetUnits = displayTokens.map((display) => {
    const cleaned = cleanWord(display);
    const expanded = CONTRACTION_EXPANSIONS[cleaned];
    return {
      display,
      norm: normalizeToken(display),
      expanded: expanded || [normalizeToken(display)]
    };
  });

  const spokenWords = expandSpokenTokens(spokenTranscript || '');

  // Expand target for DP alignment while remembering parent target index
  const flatTarget = [];
  targetUnits.forEach((unit, idx) => {
    unit.expanded.forEach((w) => {
      if (w) flatTarget.push({ word: w, unitIndex: idx });
    });
  });

  const m = flatTarget.length;
  const n = spokenWords.length;

  // Needleman-Wunsch alignment
  const GAP = -0.35;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  const trace = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0)); // 1:diag, 2:up(miss), 3:left(extra)

  for (let i = 1; i <= m; i++) {
    dp[i][0] = i * GAP;
    trace[i][0] = 2;
  }
  for (let j = 1; j <= n; j++) {
    dp[0][j] = j * GAP;
    trace[0][j] = 3;
  }

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const sim = wordSimilarity(flatTarget[i - 1].word, spokenWords[j - 1]);
      const matchScore = sim >= 0.5 ? sim : -0.5;

      const diag = dp[i - 1][j - 1] + matchScore;
      const up = dp[i - 1][j] + GAP;
      const left = dp[i][j - 1] + GAP;

      if (diag >= up && diag >= left) {
        dp[i][j] = diag;
        trace[i][j] = 1;
      } else if (up >= left) {
        dp[i][j] = up;
        trace[i][j] = 2;
      } else {
        dp[i][j] = left;
        trace[i][j] = 3;
      }
    }
  }

  // Backtrack
  const unitMatches = targetUnits.map(() => ({ sims: [], spokens: [] }));
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    const dir = trace[i][j];
    if (i > 0 && j > 0 && dir === 1) {
      const tItem = flatTarget[i - 1];
      const sWord = spokenWords[j - 1];
      const sim = wordSimilarity(tItem.word, sWord);
      unitMatches[tItem.unitIndex].sims.push(sim);
      unitMatches[tItem.unitIndex].spokens.unshift(sWord);
      i--;
      j--;
    } else if (i > 0 && (j === 0 || dir === 2)) {
      const tItem = flatTarget[i - 1];
      unitMatches[tItem.unitIndex].sims.push(0);
      i--;
    } else {
      j--;
    }
  }

  let totalPoints = 0;
  const words = targetUnits.map((unit, idx) => {
    const match = unitMatches[idx];
    const avgSim =
      match.sims.length > 0
        ? match.sims.reduce((a, b) => a + b, 0) / match.sims.length
        : 0;
    const spokenText = match.spokens.join(' ');

    let status = 'wrong';
    let tip = 'Terlewat atau pelafalan jauh berbeda. Ketuk kata ini untuk dengar bunyinya.';

    if (avgSim >= 0.92) {
      status = 'correct';
      tip = 'Tepat! Pelafalan sangat jelas.';
      totalPoints += 1;
    } else if (avgSim >= 0.52) {
      status = 'close';
      tip = spokenText
        ? `Hampir benar! Terdengar "${spokenText}", seharusnya "${unit.display}".`
        : 'Hampir benar! Coba perjelas pengucapan ujung katanya.';
      totalPoints += 0.6;
    } else {
      status = 'wrong';
      tip = spokenText
        ? `Kurang tepat: terdengar "${spokenText}", seharusnya "${unit.display}".`
        : `Kata "${unit.display}" tidak terdengar. Coba ucapkan lebih jelas.`;
    }

    return {
      display: unit.display,
      clean: cleanWord(unit.display),
      spoken: spokenText || null,
      status,
      similarity: Math.round(avgSim * 100),
      tip
    };
  });

  const score = targetUnits.length > 0 ? Math.round((totalPoints / targetUnits.length) * 100) : 0;
  let overallStatus = 'wrong';
  if (score >= 80) overallStatus = 'correct';
  else if (score >= 50) overallStatus = 'close';

  return {
    score,
    overallStatus,
    transcript: spokenTranscript || '',
    words
  };
}
