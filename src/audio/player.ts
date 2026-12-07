import voiceLinesRaw from '../data/voiceLines.json';
import { getParentOverrideAudio } from './recorder';
import { unlockAudioContext } from './sfx';

/**
 * 全离线高清双音色播放器：
 * 1. 拼音单音：家长录音覆盖 -> 高清 96kbps 原速晓晓 MP3 -> 仅在资源真实缺失时兜底
 * 2. 精灵说话 / 口诀 / 引导语：高清 96kbps 原速晓伊 MP3 -> 仅在资源真实缺失时兜底
 *
 * 使用递增代次号（playbackSeq）防止连点「再听一遍」时旧音频的中止错误误触发浏览器机械朗读。
 */

const VOICE_LINES = voiceLinesRaw as { id: string; text: string }[];
const LINE_ID_BY_TEXT = new Map<string, string>(
  VOICE_LINES.map((item) => [item.text, item.id])
);

let playbackSeq = 0;
let currentAudio: HTMLAudioElement | null = null;
let currentObjectUrl: string | null = null;
let cancelCurrentResolve: (() => void) | null = null;

function getAudioBase(): string {
  const base = import.meta.env.BASE_URL || './';
  return base.endsWith('/') ? base : `${base}/`;
}

function isBenignInterruptError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = 'name' in err ? String((err as { name?: unknown }).name) : '';
  return name === 'AbortError' || name === 'NotAllowedError';
}

function stopCurrentPlayback() {
  if (cancelCurrentResolve) {
    const done = cancelCurrentResolve;
    cancelCurrentResolve = null;
    done();
  }
  if (currentAudio) {
    // 先解绑事件再停止，避免置空 src 触发伪 onerror
    currentAudio.onended = null;
    currentAudio.onerror = null;
    currentAudio.pause();
    currentAudio.removeAttribute('src');
    currentAudio = null;
  }
  if (currentObjectUrl) {
    URL.revokeObjectURL(currentObjectUrl);
    currentObjectUrl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function playAudioElement(url: string, rate: number, seq: number, isObjectUrl = false): Promise<void> {
  return new Promise((resolve, reject) => {
    if (seq !== playbackSeq) {
      if (isObjectUrl) URL.revokeObjectURL(url);
      resolve();
      return;
    }

    stopCurrentPlayback();

    if (isObjectUrl) {
      currentObjectUrl = url;
    }

    const audio = new Audio(url);
    audio.playbackRate = rate;
    currentAudio = audio;

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (currentAudio === audio) {
        currentAudio = null;
      }
      if (cancelCurrentResolve === finish) {
        cancelCurrentResolve = null;
      }
      resolve();
    };

    cancelCurrentResolve = finish;

    audio.onended = finish;
    audio.onerror = () => {
      if (settled) return;
      settled = true;
      if (currentAudio === audio) {
        currentAudio = null;
      }
      if (cancelCurrentResolve === finish) {
        cancelCurrentResolve = null;
      }
      // 如果已经被新一轮点击取代，安静结束，绝不抛错回退到机器人朗读
      if (seq !== playbackSeq) {
        resolve();
      } else {
        reject(new Error(`Audio failed: ${url}`));
      }
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if (settled) return;
        settled = true;
        if (currentAudio === audio) {
          currentAudio = null;
        }
        if (cancelCurrentResolve === finish) {
          cancelCurrentResolve = null;
        }
        if (seq !== playbackSeq || isBenignInterruptError(err)) {
          resolve();
        } else {
          reject(err);
        }
      });
    }
  });
}

function playBlob(blob: Blob, rate: number, seq: number): Promise<void> {
  const url = URL.createObjectURL(blob);
  return playAudioElement(url, rate, seq, true);
}

/** 兜底浏览器朗读（仅在离线 MP3 真实缺失且未被新请求取代时触发） */
function fallbackBrowserSpeak(text: string, slow: boolean, seq: number): Promise<void> {
  return new Promise((resolve) => {
    if (seq !== playbackSeq) {
      resolve();
      return;
    }
    stopCurrentPlayback();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = slow ? 0.82 : 0.96;
    utter.pitch = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const zhVoice =
      voices.find((v) => v.lang.toLowerCase().includes('zh-cn') && v.name.includes('Xiaoyi')) ||
      voices.find((v) => v.lang.toLowerCase().includes('zh-cn') && v.name.includes('Xiaoxiao')) ||
      voices.find((v) => v.lang.toLowerCase().includes('zh-cn')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) utter.voice = zhVoice;

    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.speak(utter);
  });
}

/** 播放预录制的活泼小姐姐离线台词（精灵说话 / 口诀 / 鼓励语） */
export async function playVoiceLine(
  lineId: string,
  fallbackText?: string,
  slow = false
): Promise<void> {
  unlockAudioContext();
  const seq = ++playbackSeq;
  const rate = slow ? 0.88 : 1.0;
  try {
    await playAudioElement(`${getAudioBase()}audio/lines/${lineId}.mp3`, rate, seq);
    return;
  } catch {
    if (seq !== playbackSeq) return;
    if (fallbackText) {
      await fallbackBrowserSpeak(fallbackText, slow, seq);
    }
  }
}

/** 朗读中文指引语 / 顺口溜（自动优先匹配高清离线配音 MP3） */
export async function speakChineseText(text: string, slow = false): Promise<void> {
  unlockAudioContext();
  const matchedId = LINE_ID_BY_TEXT.get(text);
  if (matchedId) {
    await playVoiceLine(matchedId, text, slow);
    return;
  }
  const seq = ++playbackSeq;
  await fallbackBrowserSpeak(text, slow, seq);
}

/** 播放指定拼音音节（三级回退：家长录音 -> 高清 96kbps 原速 MP3 -> 真实缺失时兜底） */
export async function playPinyinAudio(
  audioId: string,
  fallbackChineseText: string,
  slow = false
): Promise<void> {
  unlockAudioContext();
  const seq = ++playbackSeq;
  const rate = slow ? 0.85 : 1.0;

  // 1. 检查家长录音覆盖
  const parentBlob = await getParentOverrideAudio(audioId);
  if (seq !== playbackSeq) return;

  if (parentBlob) {
    try {
      await playBlob(parentBlob, rate, seq);
      return;
    } catch {
      if (seq !== playbackSeq) return;
    }
  }

  // 2. 播放高清预生成神经网络音频
  try {
    await playAudioElement(`${getAudioBase()}audio/${audioId}.mp3`, rate, seq);
    return;
  } catch {
    if (seq !== playbackSeq) return;
  }

  // 3. 仅当离线 MP3 真实缺失且未被新点击打断时，才兜底浏览器朗读
  await fallbackBrowserSpeak(fallbackChineseText, slow, seq);
}

/** 播放任意本地录音 Blob（供孩子听自己的录音） */
export async function playRecordedBlob(blob: Blob): Promise<void> {
  unlockAudioContext();
  const seq = ++playbackSeq;
  await playBlob(blob, 1.0, seq);
}
