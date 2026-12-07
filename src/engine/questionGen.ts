import syllablesRaw from '../data/syllables.json';
import { getSkillNode, type SkillNodeId } from '../data/skillTree';
import { applyToneMark, stripToneMark, toAudioKey, type ToneNumber } from './toneMark';
import { getDueReviewItems, type MasteryMap } from './mastery';

export interface SyllableEntry {
  id: string;
  display: string;
  category: string;
  ttsText: string;
  wordHint?: string;
  needsParentCheck?: boolean;
  parts?: {
    initial?: string;
    medial?: string;
    final: string;
    tone: ToneNumber;
  };
}

export const SYLLABLES: SyllableEntry[] = syllablesRaw as SyllableEntry[];

export const SYLLABLE_BY_ID: Record<string, SyllableEntry> = Object.fromEntries(
  SYLLABLES.map((s) => [s.id, s])
);

export type QuestionType = 'listen_pick' | 'tone_coaster' | 'build_spell' | 'read_aloud';

export interface BaseQuestion {
  id: string;
  type: QuestionType;
  nodeId: SkillNodeId;
  itemId: string;
  prompt: string;
  audioId: string;
  ttsFallbackText: string;
  wordHint?: string;
  mnemonic: string;
}

export interface ListenPickQuestion extends BaseQuestion {
  type: 'listen_pick';
  options: { id: string; label: string; audioId?: string }[];
  correctId: string;
}

export interface ToneCoasterQuestion extends BaseQuestion {
  type: 'tone_coaster';
  mode: 'pick_tone' | 'place_mark';
  plainSyllable: string; // 如 "ma" / "shui" / "liu"
  targetTone: ToneNumber;
  displayMarked: string; // 如 "mǎ" / "shuǐ"
}

export interface BuildSpellQuestion extends BaseQuestion {
  type: 'build_spell';
  targetInitial: string;
  targetMedial?: string;
  targetFinal: string;
  targetTone: ToneNumber;
  targetDisplay: string;
  initialPool: string[];
  medialPool?: string[];
  finalPool: string[];
  hasJqxDotDrop: boolean;
}

export interface ReadAloudQuestion extends BaseQuestion {
  type: 'read_aloud';
  displayText: string;
}

export type GameQuestion =
  | ListenPickQuestion
  | ToneCoasterQuestion
  | BuildSpellQuestion
  | ReadAloudQuestion;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function findConfusables(item: string, nodeId: SkillNodeId): string[] {
  const node = getSkillNode(nodeId);
  const res = new Set<string>();
  if (node.confusableGroups) {
    for (const grp of node.confusableGroups) {
      if (grp.includes(item)) {
        grp.forEach((g) => {
          if (g !== item) res.add(g);
        });
      }
    }
  }
  return Array.from(res);
}

function lookupEntry(item: string): SyllableEntry | undefined {
  const key = toAudioKey(item);
  return SYLLABLE_BY_ID[key] ?? SYLLABLES.find((s) => s.display === item);
}

/** 为指定技能节点生成一关（6 题），涵盖听音辨析、声调过山车、听音自己拼、家长裁判大声读 */
export function generateRoundQuestions(
  nodeId: SkillNodeId,
  mastery: MasteryMap,
  optionCount = 3,
  count = 6
): GameQuestion[] {
  const node = getSkillNode(nodeId);
  const dueItems = getDueReviewItems(mastery, nodeId).map((r) => r.itemId);

  // 节点专属的声调过山车处理
  if (nodeId === 'tones') {
    return generateToneRound(count);
  }

  // 构建候选池：优先放入到期错题
  const uniquePool = Array.from(new Set([...dueItems, ...shuffle(node.items)]));
  const chosenItems: string[] = [];
  for (let i = 0; i < count; i++) {
    chosenItems.push(uniquePool[i % uniquePool.length]);
  }

  const questions: GameQuestion[] = [];
  const hasBlendableParts = chosenItems.some((item) => lookupEntry(item)?.parts);

  chosenItems.forEach((item, idx) => {
    const entry = lookupEntry(item);
    if (!entry) return;

    // 题型编排：
    // 第 6 题（最后一题）固定为「大声读给家长听」（练读 + 录音对比）
    if (idx === count - 1) {
      questions.push({
        id: `${nodeId}_read_${idx}_${entry.id}`,
        type: 'read_aloud',
        nodeId,
        itemId: item,
        prompt: '大声读出来！录下自己的声音和标准音比一比，请爸爸妈妈当小裁判吧！',
        audioId: entry.id,
        ttsFallbackText: entry.ttsText,
        wordHint: entry.wordHint,
        displayText: entry.display,
        mnemonic: node.mnemonic,
      });
      return;
    }

    // 如果是有拆解结构的音节（两拼/三拼/特殊规则），安排 2 道「听音自己拼」
    if (hasBlendableParts && entry.parts && (idx === 1 || idx === 3)) {
      questions.push(makeBuildSpellQuestion(nodeId, item, entry, idx, node.mnemonic));
      return;
    }

    // 否则生成「听音捉精灵」（优先混入易混干扰项）
    questions.push(
      makeListenPickQuestion(nodeId, item, entry, idx, optionCount, node.items, node.mnemonic)
    );
  });

  return questions;
}

function makeListenPickQuestion(
  nodeId: SkillNodeId,
  item: string,
  entry: SyllableEntry,
  idx: number,
  optionCount: number,
  nodeItems: string[],
  mnemonic: string
): ListenPickQuestion {
  const targetCount = Math.max(2, Math.min(4, optionCount));
  const confusables = shuffle(findConfusables(item, nodeId));
  const others = shuffle(nodeItems.filter((x) => x !== item && !confusables.includes(x)));

  const distractors: SyllableEntry[] = [];
  for (const cand of [...confusables, ...others]) {
    if (distractors.length >= targetCount - 1) break;
    const e = lookupEntry(cand);
    if (e && e.id !== entry.id && !distractors.some((d) => d.id === e.id)) {
      distractors.push(e);
    }
  }

  const options = shuffle([entry, ...distractors]).map((e) => ({
    id: e.id,
    label: e.display,
    audioId: e.id,
  }));

  return {
    id: `${nodeId}_pick_${idx}_${entry.id}`,
    type: 'listen_pick',
    nodeId,
    itemId: item,
    prompt: '仔细听声音，点击正确的拼音卡片！',
    audioId: entry.id,
    ttsFallbackText: entry.ttsText,
    wordHint: entry.wordHint,
    options,
    correctId: entry.id,
    mnemonic,
  };
}

function makeBuildSpellQuestion(
  nodeId: SkillNodeId,
  item: string,
  entry: SyllableEntry,
  idx: number,
  mnemonic: string
): BuildSpellQuestion {
  const parts = entry.parts!;
  const targetInitial = parts.initial ?? '';
  const targetMedial = parts.medial;
  const targetFinal = parts.final;
  const targetTone = parts.tone;

  // 生成精简的字母块键盘（避免 26 字母太多让二年级眼花）
  const initialDistractors: Record<string, string[]> = {
    b: ['d', 'p', 'm'],
    p: ['b', 'q', 'f'],
    d: ['b', 't', 'l'],
    t: ['d', 'f', 'n'],
    n: ['l', 'm', 'd'],
    l: ['n', 'r', 't'],
    g: ['k', 'h', 'q'],
    k: ['g', 'h', 't'],
    h: ['f', 'k', 'g'],
    j: ['q', 'x', 'z'],
    q: ['j', 'x', 'p'],
    x: ['j', 'q', 'sh'],
    z: ['zh', 'c', 's'],
    zh: ['z', 'ch', 'sh'],
    ch: ['c', 'zh', 'sh'],
    sh: ['s', 'zh', 'ch'],
    f: ['h', 'p', 't'],
    m: ['n', 'b', 'p'],
    y: ['j', 'q', 'w'],
  };

  const finalDistractors: Record<string, string[]> = {
    a: ['o', 'e', 'ai'],
    e: ['o', 'a', 'ei'],
    i: ['u', 'ü', 'ie'],
    u: ['ü', 'i', 'ou'],
    ü: ['u', 'i', 'üe'],
    ao: ['ou', 'ai', 'an'],
    in: ['ing', 'en', 'un'],
    ing: ['in', 'eng', 'ong'],
    en: ['eng', 'in', 'an'],
    eng: ['en', 'ing', 'ong'],
    an: ['ang', 'en', 'ai'],
    ang: ['an', 'eng', 'ong'],
    ui: ['iu', 'ei', 'u'],
    iu: ['ui', 'ou', 'ie'],
    ie: ['ei', 'üe', 'iu'],
    ei: ['ie', 'ai', 'ui'],
    üe: ['ie', 'ü', 'ui'],
    ün: ['un', 'in', 'ü'],
  };

  const iPool = shuffle(
    Array.from(
      new Set([targetInitial, ...(initialDistractors[targetInitial] ?? ['b', 'd', 'm'])])
    ).slice(0, 4)
  );
  const fPool = shuffle(
    Array.from(
      new Set([targetFinal, ...(finalDistractors[targetFinal] ?? ['a', 'o', 'e'])])
    ).slice(0, 4)
  );
  const mPool = targetMedial ? ['i', 'u', 'ü'] : undefined;

  const hasJqxDotDrop =
    ['j', 'q', 'x', 'y'].includes(targetInitial) &&
    (targetFinal.startsWith('ü') || targetMedial === 'ü');

  return {
    id: `${nodeId}_spell_${idx}_${entry.id}`,
    type: 'build_spell',
    nodeId,
    itemId: item,
    prompt: '听一听读音，自己点出声母、韵母和声调，拼出这个音节！',
    audioId: entry.id,
    ttsFallbackText: entry.ttsText,
    wordHint: entry.wordHint,
    targetInitial,
    targetMedial,
    targetFinal,
    targetTone,
    targetDisplay: entry.display,
    initialPool: iPool,
    medialPool: mPool,
    finalPool: fPool,
    hasJqxDotDrop,
    mnemonic,
  };
}

function generateToneRound(count: number): GameQuestion[] {
  const node = getSkillNode('tones');
  const toneDemos = shuffle([
    'ma1', 'ma2', 'ma3', 'ma4',
    'ba1', 'ba2', 'ba3', 'ba4',
  ]);
  const placeMarkDemos = shuffle([
    'shui3', 'liu2', 'bie2', 'bei3', 'hua1', 'chao3', 'pin1', 'ping2',
  ]);

  const questions: GameQuestion[] = [];

  for (let i = 0; i < count; i++) {
    if (i === count - 1) {
      const entry = SYLLABLE_BY_ID[toneDemos[0]];
      questions.push({
        id: `tones_read_${i}_${entry.id}`,
        type: 'read_aloud',
        nodeId: 'tones',
        itemId: `tone_${entry.parts?.tone ?? 1}`,
        prompt: '大声把声调读准确，请爸爸妈妈来听一听吧！',
        audioId: entry.id,
        ttsFallbackText: entry.ttsText,
        wordHint: entry.wordHint,
        displayText: entry.display,
        mnemonic: node.mnemonic,
      });
    } else if (i % 2 === 0) {
      // 听音选声调
      const entry = SYLLABLE_BY_ID[toneDemos[i % toneDemos.length]];
      const { plain, tone } = stripToneMark(entry.display);
      questions.push({
        id: `tones_pick_${i}_${entry.id}`,
        type: 'tone_coaster',
        mode: 'pick_tone',
        nodeId: 'tones',
        itemId: `tone_${tone}`,
        prompt: '听一听声音坐上了哪条声调过山车？',
        audioId: entry.id,
        ttsFallbackText: entry.ttsText,
        wordHint: entry.wordHint,
        plainSyllable: plain,
        targetTone: tone,
        displayMarked: entry.display,
        mnemonic: node.mnemonic,
      });
    } else {
      // 标调帽子：点击应该戴声调的字母
      const entry = SYLLABLE_BY_ID[placeMarkDemos[i % placeMarkDemos.length]];
      const { plain, tone } = stripToneMark(entry.display);
      questions.push({
        id: `tones_mark_${i}_${entry.id}`,
        type: 'tone_coaster',
        mode: 'place_mark',
        nodeId: 'tones',
        itemId: 'tone_rule',
        prompt: '声调帽子该戴在哪个字母头上？点一点那个字母！',
        audioId: entry.id,
        ttsFallbackText: entry.ttsText,
        wordHint: entry.wordHint,
        plainSyllable: plain,
        targetTone: tone,
        displayMarked: applyToneMark(plain, tone),
        mnemonic: node.mnemonic,
      });
    }
  }

  return questions;
}
