import { SKILL_TREE, type SkillNodeId } from '../data/skillTree';

export interface ItemMastery {
  itemId: string;
  nodeId: SkillNodeId;
  history: boolean[]; // 保留最近 10 次正误
  totalAttempts: number;
  totalCorrect: number;
  leitnerBox: 1 | 2 | 3; // 1: 1天, 2: 3天, 3: 7天
  nextReviewAt: number; // timestamp ms
  lastAttemptAt: number;
}

export type MasteryMap = Record<string, ItemMastery>;

const DAY_MS = 24 * 60 * 60 * 1000;
const LEITNER_INTERVALS: Record<1 | 2 | 3, number> = {
  1: 1 * DAY_MS,
  2: 3 * DAY_MS,
  3: 7 * DAY_MS,
};

/** 更新单个知识点的掌握度记录 */
export function recordItemAttempt(
  map: MasteryMap,
  itemId: string,
  nodeId: SkillNodeId,
  correct: boolean,
  now = Date.now()
): MasteryMap {
  const prev = map[itemId];
  const history = [...(prev?.history ?? []), correct].slice(-10);
  const prevBox = prev?.leitnerBox ?? 1;
  const nextBox: 1 | 2 | 3 = correct
    ? (Math.min(3, prevBox + 1) as 1 | 2 | 3)
    : 1;

  return {
    ...map,
    [itemId]: {
      itemId,
      nodeId,
      history,
      totalAttempts: (prev?.totalAttempts ?? 0) + 1,
      totalCorrect: (prev?.totalCorrect ?? 0) + (correct ? 1 : 0),
      leitnerBox: nextBox,
      nextReviewAt: now + LEITNER_INTERVALS[nextBox],
      lastAttemptAt: now,
    },
  };
}

/** 单个知识点是否算已掌握：最近 5 次答对 >= 4 次（或入岛小测直接判定通过） */
export function isItemMastered(record?: ItemMastery): boolean {
  if (!record) return false;
  const recent = record.history.slice(-5);
  if (recent.length < 3) return false;
  const correctCount = recent.filter(Boolean).length;
  if (recent.length >= 5) return correctCount >= 4;
  // 入岛小测直接注入 3 次 true 时也视为已掌握
  return correctCount === recent.length;
}

/** 计算某个技能节点的掌握进度（0~1） */
export function getNodeProgress(
  nodeId: SkillNodeId,
  mastery: MasteryMap,
  manuallyMasteredNodes: SkillNodeId[] = []
): { mastered: boolean; ratio: number; accuracy: number; attempts: number } {
  const node = SKILL_TREE.find((n) => n.id === nodeId);
  if (!node) return { mastered: false, ratio: 0, accuracy: 0, attempts: 0 };

  if (manuallyMasteredNodes.includes(nodeId)) {
    return { mastered: true, ratio: 1, accuracy: 1, attempts: 0 };
  }

  let masteredCount = 0;
  let totalAttempts = 0;
  let totalCorrect = 0;

  for (const item of node.items) {
    const rec = mastery[item];
    if (rec) {
      totalAttempts += rec.totalAttempts;
      totalCorrect += rec.totalCorrect;
      if (isItemMastered(rec)) masteredCount++;
    }
  }

  const itemRatio = node.items.length > 0 ? masteredCount / node.items.length : 0;
  const accuracy = totalAttempts > 0 ? totalCorrect / totalAttempts : 0;
  // 节点内 >= 70% 的知识点掌握，或者累计答对 >= 12 次且正确率 >= 80%，即点亮该节点
  const mastered =
    itemRatio >= 0.7 || (totalAttempts >= 12 && accuracy >= 0.8);

  // 让每次闯关都能直观看到进度增长（未点亮前最高展示到 95%）
  const attemptRatio = Math.min(0.95, totalCorrect / 12);
  const ratio = mastered ? 1 : Math.max(itemRatio, attemptRatio);

  return { mastered, ratio, accuracy, attempts: totalAttempts };
}

/** 判断某个节点当前状态 */
export type NodeStatus = 'mastered' | 'unlocked' | 'locked';

export function getNodeStatus(
  nodeId: SkillNodeId,
  mastery: MasteryMap,
  placedMasteredNodes: SkillNodeId[]
): NodeStatus {
  const prog = getNodeProgress(nodeId, mastery, placedMasteredNodes);
  if (prog.mastered) return 'mastered';

  const node = SKILL_TREE.find((n) => n.id === nodeId);
  if (!node) return 'locked';
  if (node.prerequisites.length === 0) return 'unlocked';

  const allPrereqDone = node.prerequisites.every(
    (pre) => getNodeProgress(pre, mastery, placedMasteredNodes).mastered
  );
  return allPrereqDone ? 'unlocked' : 'locked';
}

/** 推荐“今天最该练的节点” */
export function recommendNextNode(
  mastery: MasteryMap,
  placedMasteredNodes: SkillNodeId[]
): SkillNodeId {
  for (const node of SKILL_TREE) {
    const status = getNodeStatus(node.id, mastery, placedMasteredNodes);
    if (status === 'unlocked') return node.id;
  }
  return SKILL_TREE[0].id;
}

/** 找出到期需要复习或正确率低的薄弱知识点 */
export function getDueReviewItems(
  mastery: MasteryMap,
  nodeId?: SkillNodeId,
  now = Date.now()
): ItemMastery[] {
  return Object.values(mastery)
    .filter((rec) => {
      if (nodeId && rec.nodeId !== nodeId) return false;
      const recent = rec.history.slice(-5);
      const wrongRecently = recent.includes(false);
      return wrongRecently || rec.nextReviewAt <= now;
    })
    .sort((a, b) => {
      const accA = a.totalAttempts ? a.totalCorrect / a.totalAttempts : 0;
      const accB = b.totalAttempts ? b.totalCorrect / b.totalAttempts : 0;
      return accA - accB;
    });
}

/** 按难度自适应决定选项数量（保持约 80% 正确率，避免挫败） */
export function computeOptionCount(recentCorrectStreak: number, recentWrongStreak: number): number {
  if (recentWrongStreak >= 2) return 2;
  if (recentWrongStreak === 1) return 3;
  if (recentCorrectStreak >= 3) return 4;
  return 3;
}
