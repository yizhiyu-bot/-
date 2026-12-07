import type { SkillNodeId } from '../data/skillTree';

export interface PlacementQuestion {
  id: string;
  nodeId: SkillNodeId;
  prompt: string;
  audioId: string;
  options: { id: string; label: string }[];
  correctId: string;
  hint: string;
}

/**
 * 精灵认主仪式（入岛小测）
 * 覆盖核心技能树的 8 道快速摸底题，带自适应跳过逻辑：
 * 如果高阶节点答对，自动推断前置基础已掌握，不让孩子重复刷已经会的简单题。
 */
export const PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'pl_1',
    nodeId: 'single_finals',
    prompt: '听一听，哪一个是发这个声音的单韵母？',
    audioId: 'v',
    options: [
      { id: 'u', label: 'u' },
      { id: 'v', label: 'ü' },
      { id: 'o', label: 'o' },
    ],
    correctId: 'v',
    hint: '嘴吹口哨 ü ü ü，头上有两个小泡泡！',
  },
  {
    id: 'pl_2',
    nodeId: 'initials_1',
    prompt: '双胞胎来啦！听听看这是哪一个声母？',
    audioId: 'd',
    options: [
      { id: 'b', label: 'b' },
      { id: 'd', label: 'd' },
      { id: 'p', label: 'p' },
      { id: 'q', label: 'q' },
    ],
    correctId: 'd',
    hint: '左下半圆 d d d，右下半圆 b b b！',
  },
  {
    id: 'pl_3',
    nodeId: 'initials_2',
    prompt: '听听小舌头有没有翘起来，选出正确的声母！',
    audioId: 'zh',
    options: [
      { id: 'z', label: 'z' },
      { id: 'zh', label: 'zh' },
      { id: 'c', label: 'c' },
      { id: 'ch', label: 'ch' },
    ],
    correctId: 'zh',
    hint: '翘舌音后面背着小椅子 h，是 zh！',
  },
  {
    id: 'pl_4',
    nodeId: 'tones',
    prompt: '听一听「小马」的读音，它是第几声？',
    audioId: 'ma3',
    options: [
      { id: '1', label: '一声 mā (—)' },
      { id: '2', label: '二声 má (/)' },
      { id: '3', label: '三声 mǎ (∨)' },
      { id: '4', label: '四声 mà (\\)' },
    ],
    correctId: '3',
    hint: '三声拐弯往下再往上：mǎ！',
  },
  {
    id: 'pl_5',
    nodeId: 'compound_finals',
    prompt: '彩虹桥复韵母！听听这是哪一个？',
    audioId: 'iu',
    options: [
      { id: 'iu', label: 'iu' },
      { id: 'ui', label: 'ui' },
      { id: 'ie', label: 'ie' },
      { id: 'ei', label: 'ei' },
    ],
    correctId: 'iu',
    hint: 'i 站前面是 iu（优），u 站前面是 ui（威）！',
  },
  {
    id: 'pl_6',
    nodeId: 'nasal_finals',
    prompt: '前后鼻音大挑战！听听这是哪一个？',
    audioId: 'ing',
    options: [
      { id: 'in', label: 'in' },
      { id: 'ing', label: 'ing' },
      { id: 'en', label: 'en' },
      { id: 'eng', label: 'eng' },
    ],
    correctId: 'ing',
    hint: '老鹰的英是后鼻音 ing，尾巴有 g！',
  },
  {
    id: 'pl_7',
    nodeId: 'blending_2',
    prompt: '听一听「苹果」的「苹」，选出正确拼音！',
    audioId: 'ping2',
    options: [
      { id: 'pin2', label: 'pín' },
      { id: 'ping2', label: 'píng' },
      { id: 'bing2', label: 'bíng' },
      { id: 'qin2', label: 'qín' },
    ],
    correctId: 'ping2',
    hint: '苹果的苹是 p 和后鼻音 ing，二声 píng！',
  },
  {
    id: 'pl_8',
    nodeId: 'whole_syllables',
    prompt: '听一听「月亮」的「月」，选出正确写法！',
    audioId: 'yue4',
    options: [
      { id: 'yue4', label: 'yuè' },
      { id: 'yve4', label: 'yüè' },
      { id: 'ye4', label: 'yè' },
      { id: 'yuan4', label: 'yuàn' },
    ],
    correctId: 'yue4',
    hint: '小 ü 见了大 y 摘掉两点，写成 yuè！',
  },
];

/**
 * 根据入岛小测结果，计算自动点亮的技能树节点（自适应推断）
 */
export function evaluatePlacement(
  answers: Record<string, boolean>
): {
  masteredNodes: SkillNodeId[];
  recommendedStartNode: SkillNodeId;
  score: number;
} {
  const mastered = new Set<SkillNodeId>();
  let score = 0;

  for (const q of PLACEMENT_QUESTIONS) {
    if (answers[q.id]) {
      score++;
      mastered.add(q.nodeId);
    }
  }

  // 自适应推断：如果两拼答对且声母1答对，单韵母即使手滑也能点亮；
  // 但为了稳妥，只有答对的节点直接点亮，若 blending_2 对则确保前置 single_finals 点亮
  if (mastered.has('blending_2')) {
    mastered.add('single_finals');
  }

  // 找到第一个未掌握的节点作为推荐起点
  const order: SkillNodeId[] = [
    'single_finals',
    'initials_1',
    'tones',
    'initials_2',
    'compound_finals',
    'nasal_finals',
    'blending_2',
    'blending_3',
    'whole_syllables',
    'special_rules',
  ];

  const recommendedStartNode =
    order.find((id) => !mastered.has(id)) ?? 'blending_3';

  return {
    masteredNodes: Array.from(mastered),
    recommendedStartNode,
    score,
  };
}
