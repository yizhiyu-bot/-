import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  applyJqxRule,
  applyToneMark,
  checkTonePlacement,
  convertNumberedPinyin,
  findToneMarkIndex,
  stripToneMark,
} from '../toneMark';
import {
  getNodeProgress,
  getNodeStatus,
  isItemMastered,
  recordItemAttempt,
  type MasteryMap,
} from '../mastery';
import { evaluatePlacement } from '../placement';
import { generateRoundQuestions, SYLLABLES } from '../questionGen';
import voiceLines from '../../data/voiceLines.json';
import { SKILL_TREE } from '../../data/skillTree';

describe('toneMark 标调与拼写规则引擎', () => {
  it('遵循“有 a 不放过，无 a 找 o e，i u 并列标在后”', () => {
    expect(findToneMarkIndex('hua')).toBe(2); // a
    expect(findToneMarkIndex('chao')).toBe(2); // a
    expect(findToneMarkIndex('gou')).toBe(1); // o
    expect(findToneMarkIndex('bie')).toBe(2); // e
    expect(findToneMarkIndex('shui')).toBe(3); // i
    expect(findToneMarkIndex('liu')).toBe(2); // u
  });

  it('正确加调和去调', () => {
    expect(applyToneMark('shui', 3)).toBe('shuǐ');
    expect(applyToneMark('liu', 2)).toBe('liú');
    expect(applyToneMark('lü', 4)).toBe('lǜ');
    expect(stripToneMark('shuǐ')).toEqual({ plain: 'shui', tone: 3 });
    expect(stripToneMark('lǜ')).toEqual({ plain: 'lü', tone: 4 });
  });

  it('支持数字声调转换（含 v / u: 转 ü）', () => {
    expect(convertNumberedPinyin('lv4')).toBe('lǜ');
    expect(convertNumberedPinyin('shui3 guo3')).toBe('shuǐ guǒ');
    expect(convertNumberedPinyin('pin1 yin1')).toBe('pīn yīn');
  });

  it('正确处理 j q x y 遇 ü 去两点规则，且保留 n l 的两点', () => {
    expect(applyJqxRule('j', 'ü')).toEqual({ combined: 'ju', removedDots: true });
    expect(applyJqxRule('q', 'üe')).toEqual({ combined: 'que', removedDots: true });
    expect(applyJqxRule('x', 'ün')).toEqual({ combined: 'xun', removedDots: true });
    expect(applyJqxRule('y', 'üan')).toEqual({ combined: 'yuan', removedDots: true });
    expect(applyJqxRule('l', 'ü')).toEqual({ combined: 'lü', removedDots: false });
    expect(applyJqxRule('n', 'ü')).toEqual({ combined: 'nü', removedDots: false });
  });

  it('checkTonePlacement 给出正确判断和口诀提示', () => {
    expect(checkTonePlacement('shui', 3).correct).toBe(true);
    const wrong = checkTonePlacement('shui', 2);
    expect(wrong.correct).toBe(false);
    expect(wrong.expectedIndex).toBe(3);
    expect(wrong.hint).toContain('并列标在后');
  });
});

describe('mastery & placement 掌握度与入岛小测', () => {
  it('最近 5 次答对 4 次即视为已掌握', () => {
    let map: MasteryMap = {};
    map = recordItemAttempt(map, 'b', 'initials_1', true);
    map = recordItemAttempt(map, 'b', 'initials_1', false);
    map = recordItemAttempt(map, 'b', 'initials_1', true);
    map = recordItemAttempt(map, 'b', 'initials_1', true);
    map = recordItemAttempt(map, 'b', 'initials_1', true);
    expect(isItemMastered(map['b'])).toBe(true);
  });

  it('入岛小测自适应点亮节点并推荐起点', () => {
    const res = evaluatePlacement({
      pl_1: true,
      pl_2: true,
      pl_3: false,
      pl_4: false,
    });
    expect(res.masteredNodes).toContain('single_finals');
    expect(res.masteredNodes).toContain('initials_1');
    expect(res.recommendedStartNode).toBe('tones');
    expect(getNodeStatus('tones', {}, res.masteredNodes)).toBe('unlocked');
    expect(getNodeProgress('single_finals', {}, res.masteredNodes).mastered).toBe(true);
  });
});

describe('questionGen 题库与离线音频完整性', () => {
  it('技能树所有 10 个节点均能稳定生成 6 道合法题目', () => {
    for (const node of SKILL_TREE) {
      const qs = generateRoundQuestions(node.id, {}, 3, 6);
      expect(qs.length).toBe(6);

      for (const q of qs) {
        if (q.type === 'listen_pick') {
          const ids = q.options.map((o) => o.id);
          expect(new Set(ids).size).toBe(ids.length); // 选项无重复
          expect(ids).toContain(q.correctId); // 包含正确答案
        }
      }
      // 最后一题固定为大声读给家长听
      expect(qs[qs.length - 1].type).toBe('read_aloud');
    }
  });

  it('syllables.json 中每个条目都有对应的离线 MP3 音频文件', () => {
    const audioDir = path.resolve(__dirname, '../../../public/audio');
    const missing: string[] = [];
    for (const s of SYLLABLES) {
      const mp3Path = path.join(audioDir, `${s.id}.mp3`);
      if (!fs.existsSync(mp3Path) || fs.statSync(mp3Path).size < 200) {
        missing.push(s.id);
      }
    }
    expect(missing).toEqual([]);
  });

  it('voiceLines.json 中每条精灵与口诀配音都有对应的离线 MP3', () => {
    const linesDir = path.resolve(__dirname, '../../../public/audio/lines');
    const missing: string[] = [];
    for (const line of voiceLines) {
      const mp3Path = path.join(linesDir, `${line.id}.mp3`);
      if (!fs.existsSync(mp3Path) || fs.statSync(mp3Path).size < 200) {
        missing.push(line.id);
      }
    }
    expect(missing).toEqual([]);
  });
});
