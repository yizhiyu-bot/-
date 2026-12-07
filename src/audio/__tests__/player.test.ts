import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { playPinyinAudio, playVoiceLine } from '../player';

vi.mock('../recorder', () => ({
  getParentOverrideAudio: vi.fn().mockResolvedValue(null),
}));

vi.mock('../sfx', () => ({
  unlockAudioContext: vi.fn(),
}));

describe('player 连点防竞态回归测试', () => {
  const speakSpy = vi.fn();
  const cancelSpy = vi.fn();

  beforeEach(() => {
    speakSpy.mockReset();
    cancelSpy.mockReset();

    // Mock window.speechSynthesis
    vi.stubGlobal('window', {
      speechSynthesis: {
        speak: speakSpy,
        cancel: cancelSpy,
        getVoices: () => [],
      },
    });
    vi.stubGlobal(
      'SpeechSynthesisUtterance',
      class {
        text: string;
        constructor(t: string) {
          this.text = t;
        }
      }
    );

    // Mock HTMLAudioElement：被 pause() 中止时模拟浏览器抛出 AbortError / onerror
    vi.stubGlobal(
      'Audio',
      class MockAudio {
        src: string;
        playbackRate = 1;
        onended: (() => void) | null = null;
        onerror: (() => void) | null = null;
        private rejectPlay: ((err: Error) => void) | null = null;

        constructor(src: string) {
          this.src = src;
        }

        play() {
          return new Promise<void>((_resolve, reject) => {
            this.rejectPlay = reject;
          });
        }

        pause() {
          if (this.rejectPlay) {
            const err = new Error('The play() request was interrupted');
            err.name = 'AbortError';
            this.rejectPlay(err);
            this.rejectPlay = null;
          }
        }

        removeAttribute() {
          if (this.onerror) {
            this.onerror();
          }
        }
      }
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('快速连点 5 次 playPinyinAudio 绝不会触发浏览器机器人朗读', async () => {
    const calls = [
      playPinyinAudio('a', '啊'),
      playPinyinAudio('a', '啊'),
      playPinyinAudio('a', '啊', true),
      playPinyinAudio('a', '啊'),
      playPinyinAudio('a', '啊'),
    ];
    // 等待前 4 次被中断的 Promise 结算
    await Promise.all(calls.slice(0, 4));
    expect(speakSpy).not.toHaveBeenCalled();
  });

  it('快速连点 5 次 playVoiceLine 绝不会触发浏览器机器人朗读', async () => {
    const calls = [
      playVoiceLine('intro_welcome', '欢迎来到拼音精灵岛'),
      playVoiceLine('intro_welcome', '欢迎来到拼音精灵岛'),
      playVoiceLine('cheer_victory', '太棒啦'),
      playVoiceLine('cheer_victory', '太棒啦'),
      playVoiceLine('sleep_eyecare', '睡着啦'),
    ];
    await Promise.all(calls.slice(0, 4));
    expect(speakSpy).not.toHaveBeenCalled();
  });
});
