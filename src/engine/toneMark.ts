/**
 * 汉语拼音标调规则引擎
 * 口诀：有 a 不放过，无 a 找 o e，i u 并列标在后，单个韵母不用说；
 *       i 上标调点去掉，j q x 见 ü 摘墨镜（去两点）。
 */

export type ToneNumber = 0 | 1 | 2 | 3 | 4;

const TONE_MAP: Record<string, [string, string, string, string, string]> = {
  a: ['a', 'ā', 'á', 'ǎ', 'à'],
  o: ['o', 'ō', 'ó', 'ǒ', 'ò'],
  e: ['e', 'ē', 'é', 'ě', 'è'],
  i: ['i', 'ī', 'í', 'ǐ', 'ì'],
  u: ['u', 'ū', 'ú', 'ǔ', 'ù'],
  ü: ['ü', 'ǖ', 'ǘ', 'ǚ', 'ǜ'],
};

const REVERSE_TONE_MAP: Record<string, { base: string; tone: ToneNumber }> = {};
for (const [base, forms] of Object.entries(TONE_MAP)) {
  forms.forEach((char, idx) => {
    REVERSE_TONE_MAP[char] = { base, tone: idx as ToneNumber };
  });
}

/** 找出一个无调拼音音节中，声调应该标在第几个字符索引上 */
export function findToneMarkIndex(plainSyllable: string): number {
  const s = plainSyllable.toLowerCase().replace(/v/g, 'ü');
  // 1. 有 a 找 a
  const idxA = s.indexOf('a');
  if (idxA !== -1) return idxA;
  // 2. 无 a 找 o 或 e
  const idxO = s.indexOf('o');
  if (idxO !== -1) return idxO;
  const idxE = s.indexOf('e');
  if (idxE !== -1) return idxE;
  // 3. i u 并列标在后
  const idxIU = s.indexOf('iu');
  if (idxIU !== -1) return idxIU + 1;
  const idxUI = s.indexOf('ui');
  if (idxUI !== -1) return idxUI + 1;
  // 4. 其余单个韵母 i / u / ü
  for (let i = 0; i < s.length; i++) {
    if (s[i] === 'i' || s[i] === 'u' || s[i] === 'ü') {
      return i;
    }
  }
  return -1;
}

/** j / q / x / y 与 ü 相拼时去两点规则 */
export function applyJqxRule(initial: string, final: string): {
  combined: string;
  removedDots: boolean;
} {
  const ini = initial.toLowerCase();
  const fin = final.toLowerCase().replace(/v/g, 'ü');
  if ((ini === 'j' || ini === 'q' || ini === 'x' || ini === 'y') && fin.startsWith('ü')) {
    return {
      combined: ini + 'u' + fin.slice(1),
      removedDots: true,
    };
  }
  return {
    combined: ini + fin,
    removedDots: false,
  };
}

/** 给无调拼音加上声调（1-4，0 表示轻声） */
export function applyToneMark(plainSyllable: string, tone: ToneNumber): string {
  const normalized = plainSyllable.toLowerCase().replace(/v/g, 'ü');
  if (tone === 0) return normalized;
  const idx = findToneMarkIndex(normalized);
  if (idx === -1) return normalized;
  const vowel = normalized[idx];
  const forms = TONE_MAP[vowel];
  if (!forms) return normalized;
  return normalized.slice(0, idx) + forms[tone] + normalized.slice(idx + 1);
}

/** 将数字声调字符串（如 "pin1 yin1" / "lv4" / "shui3"）转换为标准带调拼音 */
export function convertNumberedPinyin(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .map((token) => {
      const cleaned = token.replace(/u:/gi, 'ü').replace(/v/gi, 'ü');
      const match = cleaned.match(/^([a-zü]+)([0-5]?)$/i);
      if (!match) return token;
      const [, base, toneStr] = match;
      const num = toneStr ? parseInt(toneStr, 10) : 0;
      const tone: ToneNumber = num >= 1 && num <= 4 ? (num as ToneNumber) : 0;
      return applyToneMark(base, tone);
    })
    .join(' ');
}

/** 去除声调，返回无调拼音和原声调 */
export function stripToneMark(markedSyllable: string): {
  plain: string;
  tone: ToneNumber;
} {
  let plain = '';
  let tone: ToneNumber = 0;
  for (const ch of markedSyllable) {
    const info = REVERSE_TONE_MAP[ch];
    if (info) {
      plain += info.base;
      if (info.tone !== 0) tone = info.tone;
    } else {
      plain += ch;
    }
  }
  return { plain, tone };
}

/** 判断点击某个字母索引标调是否正确，并返回口诀反馈 */
export function checkTonePlacement(
  plainSyllable: string,
  clickedIndex: number
): { correct: boolean; expectedIndex: number; hint: string } {
  const expectedIndex = findToneMarkIndex(plainSyllable);
  const correct = clickedIndex === expectedIndex;
  const s = plainSyllable.toLowerCase();
  let hint = '记住标调歌：有 a 不放过，无 a 找 o e，i u 并列标在后！';
  if (s.includes('a')) {
    hint = '有老大 a 在，声调帽子一定要戴在 a 的头上哦！';
  } else if (s.includes('o')) {
    hint = '没有 a 就找 o，声调帽子要戴在 o 的头上！';
  } else if (s.includes('e')) {
    hint = '没有 a 和 o，就找 e，声调帽子要戴在 e 的头上！';
  } else if (s.includes('iu') || s.includes('ui')) {
    hint = 'i 和 u 并排站在一起，谁在后面就戴在谁头上（i u 并列标在后）！';
  } else {
    hint = '只有一个单韵母，声调帽子直接戴在它头上就可以啦！';
  }
  return { correct, expectedIndex, hint };
}

/** 把拼音转为安全的音频文件名 key（不含特殊字符） */
export function toAudioKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ü/g, 'v')
    .replace(/[^a-z0-9_-]/g, '');
}
