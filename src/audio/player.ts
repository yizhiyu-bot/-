import { getParentOverrideAudio } from './recorder';
import { unlockAudioContext } from './sfx';

/**
 * 三级回退标准普通话语音播放器：
 * 1. 家长自定义录音（IndexedDB）
 * 2. 预生成的神经网络标准普通话音频（/audio/<id>.mp3）
 * 3. 浏览器原生 speechSynthesis（用于界面引导语、口诀、汉字词语）
 */

let currentAudio: HTMLAudioElement | null = null;
let currentObjectUrl: string | null = null;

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

/** 朗读中文指引语 / 顺口溜 / 词语（浏览器原生 TTS） */
export function speakChineseText(text: string, slow = false): Promise<void> {
  unlockAudioContext();
  return new Promise((resolve) => {
    stopCurrentPlayback();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = slow ? 0.72 : 0.92;
    utter.pitch = 1.05;

    const voices = window.speechSynthesis.getVoices();
    const zhVoice =
      voices.find((v) => v.lang.toLowerCase().includes('zh-cn') && v.name.includes('Xiaoxiao')) ||
      voices.find((v) => v.lang.toLowerCase().includes('zh-cn')) ||
      voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) utter.voice = zhVoice;

    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    window.speechSynthesis.speak(utter);
  });
}

/** 播放指定拼音音节（三级回退：家长录音 -> 预生成 MP3 -> 浏览器朗读） */
export async function playPinyinAudio(
  audioId: string,
  fallbackChineseText: string,
  slow = false
): Promise<void> {
  unlockAudioContext();
  const rate = slow ? 0.78 : 1.0;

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

  // 2. 播放预生成神经网络音频
  try {
    const base = import.meta.env.BASE_URL || './';
    const audioUrl = `${base.endsWith('/') ? base : `${base}/`}audio/${audioId}.mp3`;
    await playUrl(audioUrl, rate);
    return;
  } catch {
    // 回退到浏览器朗读
  }

  // 3. 浏览器原生中文 TTS
  await speakChineseText(fallbackChineseText, slow);
}

/** 播放任意本地录音 Blob（供孩子听自己的录音） */
export async function playRecordedBlob(blob: Blob): Promise<void> {
  unlockAudioContext();
  await playBlob(blob, 1.0);
}
