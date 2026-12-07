import voiceLinesRaw from '../data/voiceLines.json';
import { getParentOverrideAudio } from './recorder';
import { unlockAudioContext } from './sfx';

/**
 * 全离线高清双音色播放器：
 * 1. 拼音单音：家长录音覆盖 -> 高清 96kbps 原速晓晓 MP3 -> 浏览器兜底
 * 2. 精灵说话 / 口诀 / 引导语：高清 96kbps 原速晓伊 MP3 -> 浏览器兜底（正常游玩全程零机械音）
 */

const VOICE_LINES = voiceLinesRaw as { id: string; text: string }[];
const LINE_ID_BY_TEXT = new Map<string, string>(
  VOICE_LINES.map((item) => [item.text, item.id])
);

let currentAudio: HTMLAudioElement | null = null;
let currentObjectUrl: string | null = null;

function getAudioBase(): string {
  const base = import.meta.env.BASE_URL || './';
  return base.endsWith('/') ? base : `${base}/`;
}

function stopCurrentPlayback() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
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

function playBlob(blob: Blob, rate = 1): Promise<void> {
  return new Promise((resolve, reject) => {
    stopCurrentPlayback();
    const url = URL.createObjectURL(blob);
    currentObjectUrl = url;
    const audio = new Audio(url);
    audio.playbackRate = rate;
    currentAudio = audio;
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error('Blob audio playback error'));
    audio.play().catch(reject);
  });
}

function playUrl(url: string, rate = 1): Promise<void> {
  return new Promise((resolve, reject) => {
    stopCurrentPlayback();
    const audio = new Audio(url);
    audio.playbackRate = rate;
    currentAudio = audio;
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error(`Audio failed: ${url}`));
    audio.play().catch(reject);
  });
}

/** 兜底浏览器朗读（仅在离线 MP3 缺失时触发） */
function fallbackBrowserSpeak(text: string, slow = false): Promise<void> {
  return new Promise((resolve) => {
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
  const rate = slow ? 0.88 : 1.0;
  try {
    await playUrl(`${getAudioBase()}audio/lines/${lineId}.mp3`, rate);
    return;
  } catch {
    if (fallbackText) {
      await fallbackBrowserSpeak(fallbackText, slow);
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
  await fallbackBrowserSpeak(text, slow);
}

/** 播放指定拼音音节（三级回退：家长录音 -> 高清 96kbps 原速 MP3 -> 浏览器兜底） */
export async function playPinyinAudio(
  audioId: string,
  fallbackChineseText: string,
  slow = false
): Promise<void> {
  unlockAudioContext();
  const rate = slow ? 0.85 : 1.0;

  // 1. 检查家长录音覆盖
  const parentBlob = await getParentOverrideAudio(audioId);
  if (parentBlob) {
    try {
      await playBlob(parentBlob, rate);
      return;
    } catch {
      // 回退到下一级
    }
  }

  // 2. 播放高清预生成神经网络音频
  try {
    await playUrl(`${getAudioBase()}audio/${audioId}.mp3`, rate);
    return;
  } catch {
    // 回退到浏览器朗读
  }

  // 3. 浏览器原生中文 TTS
  await fallbackBrowserSpeak(fallbackChineseText, slow);
}

/** 播放任意本地录音 Blob（供孩子听自己的录音） */
export async function playRecordedBlob(blob: Blob): Promise<void> {
  unlockAudioContext();
  await playBlob(blob, 1.0);
}
