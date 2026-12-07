export type SkillNodeId =
  | 'single_finals'
  | 'initials_1'
  | 'initials_2'
  | 'tones'
  | 'compound_finals'
  | 'nasal_finals'
  | 'blending_2'
  | 'blending_3'
  | 'whole_syllables'
  | 'special_rules';

export interface SkillNode {
  id: SkillNodeId;
  title: string;
  shortTitle: string;
  icon: string;
  description: string;
  voiceIntro: string;
  prerequisites: SkillNodeId[];
  items: string[]; // 该节点涵盖的核心拼音项
  mnemonicTitle: string;
  mnemonic: string;
  confusableGroups?: string[][];
  unlocksPetId?: string;
}

export const SKILL_TREE: SkillNode[] = [
  {
    id: 'single_finals',
    title: '单韵母起航岛',
    shortTitle: '单韵母',
    icon: '🏝️',
    description: '认识 6 个单韵母：a o e i u ü',
    voiceIntro: '欢迎来到单韵母起航岛！我们先来认识六个最基础的韵母好朋友。',
    prerequisites: [],
    items: ['a', 'o', 'e', 'i', 'u', 'ü'],
    mnemonicTitle: '单韵母口诀',
    mnemonic: '张大嘴巴 a a a，圆圆嘴巴 o o o，扁扁嘴巴 e e e，牙齿对齐 i i i，嘴巴突出 u u u，嘴吹口哨 ü ü ü。',
    confusableGroups: [['u', 'ü'], ['o', 'e']],
  },
  {
    id: 'initials_1',
    title: '声母双胞胎谷',
    shortTitle: '易混声母',
    icon: '👯',
    description: '攻克 b/d/p/q、f/t、n/l、g/k/h',
    voiceIntro: '这里是声母双胞胎谷，专门帮我们分清长得像的 b d p q 还有 n 和 l！',
    prerequisites: ['single_finals'],
    items: ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h'],
    mnemonicTitle: '双胞胎口诀',
    mnemonic: '右下半圆 b b b，左下半圆 d d d；右上半圆 p p p，左上半圆 q q q；伞柄朝上 f f f，伞柄朝下 t t t；一个门洞 n n n，一根小棍 l l l。',
    confusableGroups: [
      ['b', 'd', 'p', 'q'],
      ['f', 't'],
      ['n', 'l'],
      ['f', 'h'],
      ['g', 'k', 'h'],
    ],
  },
  {
    id: 'initials_2',
    title: '平翘舌大峡谷',
    shortTitle: '平翘舌',
    icon: '🐍',
    description: '攻克 j q x、平舌 z c s、翘舌 zh ch sh r、y w',
    voiceIntro: '欢迎来到平翘舌大峡谷！听听看，哪些音要翘起小舌头，哪些音要平平地读。',
    prerequisites: ['initials_1'],
    items: ['j', 'q', 'x', 'z', 'c', 's', 'zh', 'ch', 'sh', 'r', 'y', 'w'],
    mnemonicTitle: '平翘舌口诀',
    mnemonic: 'z c s 舌头平，zh ch sh 后面背着小椅子 h，读的时候小舌头要向上翘起来！',
    confusableGroups: [
      ['z', 'zh'],
      ['c', 'ch'],
      ['s', 'sh'],
      ['j', 'q', 'x'],
      ['r', 'l'],
    ],
  },
  {
    id: 'tones',
    title: '声调过山车',
    shortTitle: '四声标调',
    icon: '🎢',
    description: '听辨一二三四声，学会给字母戴声调帽子',
    voiceIntro: '坐上声调过山车！一声平，二声扬，三声拐弯，四声降。点亮这一关就能解锁泡泡鲸哦！',
    prerequisites: ['single_finals'],
    items: ['tone_1', 'tone_2', 'tone_3', 'tone_4', 'tone_rule'],
    mnemonicTitle: '标调歌',
    mnemonic: '一声平，二声扬，三声拐弯，四声降。标调歌：有 a 不放过，无 a 找 o e，i u 并列标在后！',
    unlocksPetId: 'paopao',
  },
  {
    id: 'compound_finals',
    title: '复韵母彩虹桥',
    shortTitle: '复韵母',
    icon: '🌈',
    description: '掌握 ai ei ui ao ou iu ie üe er，分清 iu/ui 和 ie/ei',
    voiceIntro: '走上复韵母彩虹桥！两个韵母手拉手，特别是 iu 和 ui、ie 和 ei，要看清谁站前面哦。',
    prerequisites: ['initials_1', 'tones'],
    items: ['ai', 'ei', 'ui', 'ao', 'ou', 'iu', 'ie', 'üe', 'er'],
    mnemonicTitle: '复韵母辨别口诀',
    mnemonic: '谁站前面就先读谁：i 在前是 iu（优）和 ie（耶），u 在前是 ui（威），e 在前是 ei（诶）！',
    confusableGroups: [
      ['iu', 'ui'],
      ['ie', 'ei'],
      ['ao', 'ou'],
      ['ie', 'üe'],
    ],
  },
  {
    id: 'nasal_finals',
    title: '鼻韵母森林',
    shortTitle: '前后鼻音',
    icon: '🌲',
    description: '攻克前鼻音 an en in un ün 与后鼻音 ang eng ing ong',
    voiceIntro: '来到鼻韵母森林！尾巴是 n 的是前鼻音，尾巴是 ng 的是后鼻音。点亮这里就能解锁云朵兔！',
    prerequisites: ['compound_finals'],
    items: ['an', 'en', 'in', 'un', 'ün', 'ang', 'eng', 'ing', 'ong'],
    mnemonicTitle: '前后鼻音口诀',
    mnemonic: '前鼻音 n 舌尖轻轻抵上齿背；后鼻音 ng 嘴巴张大一点，声音从鼻子后面发出来，响亮又饱满！',
    confusableGroups: [
      ['an', 'ang'],
      ['en', 'eng'],
      ['in', 'ing'],
      ['un', 'ün'],
      ['eng', 'ong'],
    ],
    unlocksPetId: 'yunduo',
  },
  {
    id: 'blending_2',
    title: '两拼魔法工坊',
    shortTitle: '两拼音节',
    icon: '✨',
    description: '声母 + 韵母快速拼读：前音轻短后音重',
    voiceIntro: '欢迎来到两拼魔法工坊！记住口诀：前音轻短后音重，两音相连猛一碰！',
    prerequisites: ['initials_2', 'tones'],
    items: ['ba1', 'pa2', 'ma3', 'da4', 'tu4', 'lu4', 'nu3', 'ge1', 'he2', 'zi4', 'zhi1', 'sha1', 'chao3', 'pin1', 'ping2', 'fen1', 'feng1', 'shui3', 'liu2', 'bie2', 'bei3'],
    mnemonicTitle: '两拼口诀',
    mnemonic: '前音轻短后音重，两音相连猛一碰！声母轻轻带过，把韵母和声调读饱满。',
  },
  {
    id: 'blending_3',
    title: '三拼火箭基地',
    shortTitle: '三拼音节',
    icon: '🚀',
    description: '声母 + 介母（i/u/ü）+ 韵母三段连拼',
    voiceIntro: '准备发射三拼火箭！声轻介快韵母响，三音连读很顺当！',
    prerequisites: ['blending_2', 'nasal_finals'],
    items: ['hua1', 'gua1', 'kua4', 'jia1', 'qia4', 'xia4', 'tian1', 'mian4', 'bian1', 'dian4', 'chuan2', 'shuang1', 'guang1', 'huang2', 'xiang3', 'qiang2'],
    mnemonicTitle: '三拼口诀',
    mnemonic: '声轻介快韵母响，三音连读很顺当！中间的小介母 i、u、ü 要快速滑过去。',
  },
  {
    id: 'whole_syllables',
    title: '整体认读城堡',
    shortTitle: '整体认读',
    icon: '🏰',
    description: '一口直呼 16 个整体认读音节，不用拼直接读',
    voiceIntro: '来到整体认读城堡！这里住着十六个不能拆开拼的音节，要一口气直接读出来。点亮就能解锁星光狐！',
    prerequisites: ['blending_2'],
    items: ['zhi', 'chi', 'shi', 'ri', 'zi', 'ci', 'si', 'yi', 'wu', 'yu', 'ye', 'yue', 'yuan', 'yin', 'yun', 'ying'],
    mnemonicTitle: '整体认读口诀',
    mnemonic: 'zh ch sh r z c s 加上 i，还有 yi wu yu、ye yue yuan、yin yun ying，一共 16 个，不用拼直接读！',
    unlocksPetId: 'xingguang',
  },
  {
    id: 'special_rules',
    title: 'j q x 摘墨镜神殿',
    shortTitle: '特殊规则',
    icon: '🕶️',
    description: '掌握 j q x y 遇 ü 去两点、轻声等必考规则',
    voiceIntro: '欢迎来到摘墨镜神殿！小鱼 ü 很有礼貌，见到 j q x 和大 y 就会摘掉墨镜变成 u 的样子，但读音还是 ü！',
    prerequisites: ['blending_3', 'whole_syllables'],
    items: ['ju1', 'qu4', 'xu3', 'yu2', 'jue2', 'que4', 'xue3', 'yue4', 'juan3', 'quan2', 'xuan3', 'yuan2', 'jun1', 'qun2', 'xun2', 'yun2', 'nü3', 'lü4'],
    mnemonicTitle: '小鱼摘墨镜口诀',
    mnemonic: '小 ü 见了 j q x，摘掉墨镜行个礼（变成 ju qu xu，读音还是 ü）；见了 n 和 l，两点不能去（nü、lü）！',
  },
];

export function getSkillNode(id: SkillNodeId): SkillNode {
  const found = SKILL_TREE.find((n) => n.id === id);
  if (!found) throw new Error(`Unknown skill node: ${id}`);
  return found;
}
