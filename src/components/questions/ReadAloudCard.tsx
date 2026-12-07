import React, { useRef, useState } from 'react';
import { Mic, Square, Play, Volume2, CheckCircle2, RefreshCw } from 'lucide-react';
import type { ReadAloudQuestion } from '../../engine/questionGen';
import { canUseMicrophone, startRecording, type ActiveRecorder } from '../../audio/recorder';
import { playPinyinAudio, playRecordedBlob } from '../../audio/player';
import { sfx } from '../../audio/sfx';

interface Props {
  question: ReadAloudQuestion;
  disabled: boolean;
  onAnswer: (correct: boolean) => void;
}

export const ReadAloudCard: React.FC<Props> = ({
  question,
  disabled,
  onAnswer,
}) => {
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [holdProgress, setHoldProgress] = useState<'pass' | 'retry' | null>(null);

  const recorderRef = useRef<ActiveRecorder | null>(null);
  const holdTimerRef = useRef<number | null>(null);

  const micAvailable = canUseMicrophone();

  const handleToggleRecord = async () => {
    setMicError(null);
    if (!recording) {
      try {
        sfx.pop();
        recorderRef.current = await startRecording();
        setRecording(true);
      } catch {
        setMicError('未开启麦克风权限（或当前非 HTTPS 环境），可以直接大声读给爸爸妈妈听！');
      }
    } else if (recorderRef.current) {
      const blob = await recorderRef.current.stop();
      recorderRef.current = null;
      setRecording(false);
      setRecordedBlob(blob);
      sfx.pop();
    }
  };

  // 家长裁判长按 0.8 秒确认，防止孩子误点
  const startHold = (type: 'pass' | 'retry') => {
    if (disabled) return;
    setHoldProgress(type);
    holdTimerRef.current = window.setTimeout(() => {
      setHoldProgress(null);
      onAnswer(type === 'pass');
    }, 800);
  };

  const cancelHold = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(null);
  };

  return (
    <div className="space-y-5 text-center">
      {/* 大号拼音卡片 */}
      <div className="bg-gradient-to-b from-amber-50 to-orange-50 border-4 border-amber-300 rounded-3xl py-8 px-4 space-y-2">
        <div className="font-pinyin text-6xl sm:text-7xl font-bold text-orange-600">
          {question.displayText}
        </div>
        {question.wordHint && (
          <div className="text-base font-bold text-amber-800">
            提示词：{question.wordHint}
          </div>
        )}
      </div>

      {/* 录音与对比区 */}
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-3">
          {micAvailable && (
            <button
              type="button"
              disabled={disabled}
              onClick={handleToggleRecord}
              className={`px-5 py-3 rounded-2xl font-extrabold text-base flex items-center gap-2 shadow cursor-pointer transition ${
                recording
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'bg-sky-500 hover:bg-sky-600 text-white'
              }`}
            >
              {recording ? (
                <>
                  <Square className="w-5 h-5 fill-white" />
                  <span>停止录音</span>
                </>
              ) : (
                <>
                  <Mic className="w-5 h-5" />
                  <span>{recordedBlob ? '重新录音' : '录下我的声音'}</span>
                </>
              )}
            </button>
          )}

          {recordedBlob && (
            <button
              type="button"
              onClick={() => playRecordedBlob(recordedBlob)}
              className="px-4 py-3 rounded-2xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-extrabold text-sm flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>听我的录音</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => playPinyinAudio(question.audioId, question.ttsFallbackText)}
            className="px-4 py-3 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-extrabold text-sm flex items-center gap-1.5 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>听标准音对比</span>
          </button>
        </div>

        {micError && <p className="text-xs text-amber-700 font-medium">{micError}</p>}
      </div>

      {/* 家长裁判区 */}
      <div className="bg-indigo-50 border-2 border-indigo-200 rounded-3xl p-4 space-y-3">
        <p className="text-sm font-extrabold text-indigo-900">
          👨‍👩‍👧 家长当小裁判（按住 1 秒确认，防误触）
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={disabled}
            onPointerDown={() => startHold('retry')}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            className={`py-3.5 rounded-2xl font-extrabold text-base flex items-center justify-center gap-1.5 border-2 cursor-pointer transition select-none ${
              holdProgress === 'retry'
                ? 'bg-sky-300 border-sky-500 text-sky-950 scale-95'
                : 'bg-white border-sky-300 text-sky-800 hover:bg-sky-50'
            }`}
          >
            <RefreshCw className="w-5 h-5" />
            <span>{holdProgress === 'retry' ? '确认中...' : '再练一练'}</span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onPointerDown={() => startHold('pass')}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            className={`py-3.5 rounded-2xl font-extrabold text-base flex items-center justify-center gap-1.5 border-2 cursor-pointer transition select-none ${
              holdProgress === 'pass'
                ? 'bg-emerald-500 border-emerald-600 text-white scale-95'
                : 'bg-emerald-400 border-emerald-500 text-emerald-950 hover:bg-emerald-500'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>{holdProgress === 'pass' ? '确认中...' : '读对了 ✓'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
