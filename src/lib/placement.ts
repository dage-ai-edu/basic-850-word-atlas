import type { Atlas, WordRef } from "../atlas/types";
import { MEDIA } from "../atlas/types";
import { shuffle } from "./text";

export const CEFR_CODES = ["OP", "PT", "GT", "QG", "QO"] as const;
export const CEFR_NAMES = ["操作词", "可画事物", "一般事物", "一般性质", "对立性质"] as const;
export const CEFR_IELTS = ["100 核心运转", "200 具体事物", "400 抽象事物", "100 基础性质", "50 对立性质"] as const;
export const CEFR_SUMMARIES = [
  "建议从 OP 核心操作词起步，先把 100 个最常用的动作、方位与连接词意象吃透。",
  "基础操作词已上手，可以重点点亮 PT 200 个日常可画事物，建立丰富画面联想。",
  "具体词掌握扎实，接下来可以攻克 GT 400 个一般事物，把抽象概念也变成画面。",
  "词汇基础很稳固，精练 QG 100 个一般性质词能让表达更加生动细腻。",
  "你已经能驾驭大部分 Ogden 850 词，用 QO 对立性质词做双图对比精修即可全面通关。",
] as const;

export const WORDS_PER_LEVEL = 3;
export const PLACEMENT_TOTAL = CEFR_CODES.length * WORDS_PER_LEVEL;

export type PlacementAnswer = "know" | "fuzzy" | "unknown";

export interface PlacementItem {
  cefr: number;
  answer: PlacementAnswer;
}

export interface LevelScore {
  level: number;
  code: (typeof CEFR_CODES)[number];
  name: (typeof CEFR_NAMES)[number];
  mastery: number;
  count: number;
  know: number;
  fuzzy: number;
  unknown: number;
}

export interface PlacementResult {
  estimatedVocab: number;
  cefrLevel: number;
  cefrCode: (typeof CEFR_CODES)[number];
  cefrName: (typeof CEFR_NAMES)[number];
  ieltsBand: (typeof CEFR_IELTS)[number];
  summary: (typeof CEFR_SUMMARIES)[number];
  startLevel: number;
  startCode: (typeof CEFR_CODES)[number];
  startName: (typeof CEFR_NAMES)[number];
  overallMastery: number;
  levels: LevelScore[];
}

const ANSWER_WEIGHT: Record<PlacementAnswer, number> = {
  know: 1.0,
  fuzzy: 0.45,
  unknown: 0,
};

/** Relative vocabulary weight per Ogden band (OP, PT, GT, QG, QO), summing to 1.0. */
const BAND_WEIGHTS = [100 / 850, 200 / 850, 400 / 850, 100 / 850, 50 / 850] as const;

/** Mastery threshold required to consider a CEFR band already solid. */
const MASTERY_THRESHOLD = 0.7;

const CLEAN_HEADWORD = /^[A-Za-z]{3,14}$/;

const isCleanHeadword = (word: string) => CLEAN_HEADWORD.test(word.trim());
const isIllustrated = (w: WordRef) => (w.media & MEDIA.img) !== 0;

function pickBandWords(pool: WordRef[], count: number, seed: number): WordRef[] {
  if (pool.length <= count) return shuffle(pool, seed);

  const tier1: WordRef[] = [];
  const tier2: WordRef[] = [];
  const tier3: WordRef[] = [];
  const tier4: WordRef[] = [];

  for (const w of pool) {
    const clean = isCleanHeadword(w.word);
    const ill = isIllustrated(w);
    if (ill && clean && w.ipa.trim() && w.zh.trim()) tier1.push(w);
    else if (ill && clean) tier2.push(w);
    else if (clean) tier3.push(w);
    else tier4.push(w);
  }

  const orderedCandidates = [
    ...shuffle(tier1, seed + 17),
    ...shuffle(tier2, seed + 37),
    ...shuffle(tier3, seed + 73),
    ...shuffle(tier4, seed + 131),
  ];

  // Prefer distinct topics inside each band for broader diagnostic coverage.
  const picked: WordRef[] = [];
  const pickedIds = new Set<string>();
  const usedTopics = new Set<number>();

  for (const w of orderedCandidates) {
    if (picked.length >= count) break;
    if (pickedIds.has(w.id) || usedTopics.has(w.topic)) continue;
    picked.push(w);
    pickedIds.add(w.id);
    usedTopics.add(w.topic);
  }

  if (picked.length < count) {
    for (const w of orderedCandidates) {
      if (picked.length >= count) break;
      if (pickedIds.has(w.id)) continue;
      picked.push(w);
      pickedIds.add(w.id);
    }
  }

  return shuffle(picked, seed + 257);
}

/**
 * Deterministically pick 18 representative words across all 6 CEFR levels (3 per level),
 * preferring illustrated clean single headwords and ordered smoothly from A1 -> C2.
 */
export function pickPlacementWords(atlas: Atlas, seed = 202604): WordRef[] {
  const byLevel: WordRef[][] = Array.from({ length: CEFR_CODES.length }, () => []);
  for (const w of atlas.words) {
    if (w.cefr >= 0 && w.cefr < CEFR_CODES.length) {
      byLevel[w.cefr].push(w);
    }
  }

  const out: WordRef[] = [];
  for (let level = 0; level < CEFR_CODES.length; level++) {
    const bandSeed = seed + (level + 1) * 7919;
    out.push(...pickBandWords(byLevel[level], WORDS_PER_LEVEL, bandSeed));
  }
  return out;
}

const clampLevel = (n: number) => Math.max(0, Math.min(CEFR_CODES.length - 1, n));

/**
 * Score a completed placement test:
 * - Per-level mastery (know=1.0, fuzzy=0.45, unknown=0)
 * - Calibrated estimated vocabulary count scaled cleanly across CEFR bands
 * - Recommended startLevel: first CEFR band whose mastery drops below 70% (clamped 0..5)
 */
export function scorePlacement(items: PlacementItem[], totalWords: number): PlacementResult {
  const buckets = Array.from({ length: CEFR_CODES.length }, () => ({
    sum: 0,
    count: 0,
    know: 0,
    fuzzy: 0,
    unknown: 0,
  }));

  for (const item of items) {
    const lv = clampLevel(Math.round(item.cefr));
    const b = buckets[lv];
    const w = ANSWER_WEIGHT[item.answer] ?? 0;
    b.sum += w;
    b.count += 1;
    if (item.answer === "know") b.know += 1;
    else if (item.answer === "fuzzy") b.fuzzy += 1;
    else b.unknown += 1;
  }

  const levels: LevelScore[] = buckets.map((b, level) => ({
    level,
    code: CEFR_CODES[level],
    name: CEFR_NAMES[level],
    mastery: b.count > 0 ? b.sum / b.count : 0,
    count: b.count,
    know: b.know,
    fuzzy: b.fuzzy,
    unknown: b.unknown,
  }));

  let weightedMastery = 0;
  let masterySum = 0;
  for (let i = 0; i < levels.length; i++) {
    weightedMastery += levels[i].mastery * BAND_WEIGHTS[i];
    masterySum += levels[i].mastery;
  }
  const overallMastery = masterySum / levels.length;

  // Calibrate ceiling up to totalWords (or ~8500 for default/large corpora) with sensible floor.
  const ceiling = totalWords > 0 ? Math.min(8500, Math.max(600, Math.round(totalWords))) : 8500;
  const floor = Math.min(300, Math.max(50, Math.round(ceiling * 0.04)));
  const rawVocab = floor + weightedMastery * (ceiling - floor);
  const roundedVocab =
    weightedMastery <= 0
      ? floor
      : weightedMastery >= 1
        ? ceiling
        : Math.max(floor, Math.min(ceiling, Math.round(rawVocab / 50) * 50));

  // Recommended startLevel: first CEFR band where mastery drops below 70%, clamped 0..5.
  const firstWeak = levels.findIndex((l) => l.mastery < MASTERY_THRESHOLD);
  const startLevel = firstWeak === -1 ? CEFR_CODES.length - 1 : clampLevel(firstWeak);

  // Estimated current CEFR level: resilient to an isolated slip while cleanly matching A1..C2.
  const cefrLevel = clampLevel(Math.floor(masterySum - 0.25));

  return {
    estimatedVocab: roundedVocab,
    cefrLevel,
    cefrCode: CEFR_CODES[cefrLevel],
    cefrName: CEFR_NAMES[cefrLevel],
    ieltsBand: CEFR_IELTS[cefrLevel],
    summary: CEFR_SUMMARIES[cefrLevel],
    startLevel,
    startCode: CEFR_CODES[startLevel],
    startName: CEFR_NAMES[startLevel],
    overallMastery,
    levels,
  };
}
