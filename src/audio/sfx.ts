/**
 * 纯 Web Audio API 合成趣味游戏音效（无需外部音频，离线可用）
 */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudioContext(): void {
  const ctx = getCtx();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.16,
  delay = 0,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const sfx = {
  /** 柔和气泡按键音 */
  pop() {
    playTone(520, 0.08, 'sine', 0.12, 0, 720);
  },

  /** 答对上升欢快和弦 */
  correct() {
    playTone(523.25, 0.12, 'triangle', 0.16, 0); // C5
    playTone(659.25, 0.14, 'triangle', 0.16, 0.08); // E5
    playTone(783.99, 0.22, 'triangle', 0.18, 0.16); // G5
  },

  /** 温和提示音（绝不刺耳，零挫败感） */
  gentleHint() {
    playTone(392, 0.14, 'sine', 0.12, 0, 349.23);
  },

  /** 过关庆祝号角 */
  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      playTone(n, idx === 3 ? 0.4 : 0.15, 'triangle', 0.18, idx * 0.1);
    });
  },

  /** 精灵进化闪耀音效 */
  evolve() {
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
    notes.forEach((n, idx) => {
      playTone(n, 0.2, 'sine', 0.16, idx * 0.08);
    });
  },
};
