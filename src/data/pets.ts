export interface PetDefinition {
  id: string;
  name: string;
  element: string;
  colorFrom: string;
  colorTo: string;
  accentColor: string;
  unlockNodeId: string; // 固定里程碑：点亮哪个技能节点解锁（starter 表示初始伙伴）
  unlockLabel: string;
  stages: [
    { name: string; minXp: number; desc: string },
    { name: string; minXp: number; desc: string },
    { name: string; minXp: number; desc: string },
  ];
  cheers: string[];
}

/** 第一期 4 只原创拼音精灵（每点亮关键里程碑必得，无抽卡随机） */
export const PETS: PetDefinition[] = [
  {
    id: 'huoya',
    name: '火芽龙',
    element: '火焰',
    colorFrom: '#fb923c',
    colorTo: '#f97316',
    accentColor: '#fef08a',
    unlockNodeId: 'starter',
    unlockLabel: '完成入岛认主仪式即可领养',
    stages: [
      { name: '火芽蛋龙', minXp: 0, desc: '刚破壳的小火龙，最喜欢大声念 a o e！' },
      { name: '烈焰龙宝', minXp: 60, desc: '头顶长出小火苗，能喷出拼音小火花！' },
      { name: '太阳神龙', minXp: 150, desc: '张开金色翅膀，是拼音岛最勇敢的守护龙！' },
    ],
    cheers: [
      '哇！你读得真响亮，我的小火苗都变旺啦！',
      '太棒了！我们再去闯一关收集星星吧！',
      '别怕读错，我陪你一起慢慢拼！',
    ],
  },
  {
    id: 'paopao',
    name: '泡泡鲸',
    element: '海洋',
    colorFrom: '#38bdf8',
    colorTo: '#0284c7',
    accentColor: '#bae6fd',
    unlockNodeId: 'tones',
    unlockLabel: '点亮「声调过山车」节点解锁',
    stages: [
      { name: '小水滴鲸', minXp: 0, desc: '会吐出四个声调波浪的小鲸鱼。' },
      { name: '浪花泡泡鲸', minXp: 60, desc: '乘着声调海浪跳跃，听音超级准！' },
      { name: '星海巨鲸', minXp: 150, desc: '背着彩虹瀑布，在拼音星海里自由翱翔！' },
    ],
    cheers: [
      '咕噜咕噜，一二三四声像海浪一样好玩！',
      '你的耳朵真灵，一下子就听出来啦！',
      '给你吹一个大大的彩虹泡泡！',
    ],
  },
  {
    id: 'yunduo',
    name: '云朵兔',
    element: '微风',
    colorFrom: '#f472b6',
    colorTo: '#ec4899',
    accentColor: '#fce7f3',
    unlockNodeId: 'nasal_finals',
    unlockLabel: '点亮「鼻韵母森林」节点解锁',
    stages: [
      { name: '棉花小兔', minXp: 0, desc: '软绵绵的小兔子，最擅长分辨前后鼻音。' },
      { name: '飞云跳跳兔', minXp: 60, desc: '踩着软云跳高高，复韵母全都能拼准！' },
      { name: '月光仙兔', minXp: 150, desc: '带着星光长耳，能听见风里每一个音节！' },
    ],
    cheers: [
      '蹦蹦跳跳！前鼻音和后鼻音都难不倒你！',
      '摸摸我的长耳朵，我们继续出发吧！',
      '你越来越厉害啦，真为你骄傲！',
    ],
  },
  {
    id: 'xingguang',
    name: '星光狐',
    element: '星辰',
    colorFrom: '#a78bfa',
    colorTo: '#7c3aed',
    accentColor: '#ede9fe',
    unlockNodeId: 'whole_syllables',
    unlockLabel: '点亮「整体认读城堡」节点解锁',
    stages: [
      { name: '流星小狐', minXp: 0, desc: '眼睛闪闪发光，记得住所有整体认读音节！' },
      { name: '极光魔法狐', minXp: 60, desc: '挥挥大尾巴，两拼三拼瞬间变魔法！' },
      { name: '九尾星辰狐', minXp: 150, desc: '拼音岛的智慧大师，所有规则都了如指掌！' },
    ],
    cheers: [
      '闪耀星光！j q x 遇见小鱼要摘墨镜哦！',
      '整整 16 个整体认读音节，你都能一口读出来！',
      '真聪明，已经离拼音大师越来越近啦！',
    ],
  },
];

export function getPetStage(pet: PetDefinition, xp: number): {
  stageIndex: 0 | 1 | 2;
  stage: PetDefinition['stages'][number];
  nextStageXp: number | null;
} {
  if (xp >= pet.stages[2].minXp) {
    return { stageIndex: 2, stage: pet.stages[2], nextStageXp: null };
  }
  if (xp >= pet.stages[1].minXp) {
    return { stageIndex: 1, stage: pet.stages[1], nextStageXp: pet.stages[2].minXp };
  }
  return { stageIndex: 0, stage: pet.stages[0], nextStageXp: pet.stages[1].minXp };
}
