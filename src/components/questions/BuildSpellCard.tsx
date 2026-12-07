import React, { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import type { BuildSpellQuestion } from '../../engine/questionGen';
import { applyJqxRule, applyToneMark, type ToneNumber } from '../../engine/toneMark';
import { sfx } from '../../audio/sfx';

interface Props {
  question: BuildSpellQuestion;
  disabled: boolean;
  onAnswer: (correct: boolean, customHint?: string) => void;
}

export const BuildSpellCard: React.FC<Props> = ({
  question,
  disabled,
  onAnswer,
}) => {
  const [initial, setInitial] = useState<string>('');
  const [medial, setMedial] = useState<string>('');
  const [finalPart, setFinalPart] = useState<string>('');
  const [tone, setTone] = useState<ToneNumber>(0);

  const rawFinal = (medial || '') + (finalPart || '');
  const { combined, removedDots } = initial && rawFinal
    ? applyJqxRule(initial, rawFinal)
    : { combined: initial + rawFinal, removedDots: false };

  const preview = combined
    ? applyToneMark(combined, tone)
    : '点下面字母拼一拼';

  const canSubmit =
    Boolean(initial) &&
    Boolean(finalPart) &&
    (!question.medialPool || Boolean(medial)) &&
    tone !== 0 &&
    !disabled;

  const handleSubmit = () => {
    const isCorrect =
      initial === question.targetInitial &&
      (question.targetMedial ? medial === question.targetMedial : true) &&
      finalPart === question.targetFinal &&
      tone === question.targetTone;

    let hint: string | undefined;
    if (!isCorrect) {
      if (question.hasJqxDotDrop) {
        hint = `正确答案是 ${question.targetDisplay}！记住：小 ü 见了 j q x y 摘墨镜哦！`;
      } else {
        hint = `再听一遍试试，正确答案是 ${question.targetDisplay}（${question.targetInitial} + ${question.targetMedial ? `${question.targetMedial} + ` : ''}${question.targetFinal}，第 ${question.targetTone} 声）！`;
      }
    }
    onAnswer(isCorrect, hint);
  };

  const handleReset = () => {
    sfx.pop();
    setInitial('');
    setMedial('');
    setFinalPart('');
    setTone(0);
  };

  return (
    <div className="space-y-4">
      {/* 实时拼读魔镜框 */}
      <div className="bg-gradient-to-r from-indigo-50 to-sky-50 border-3 border-indigo-200 rounded-3xl p-4 text-center space-y-1.5">
        <div
          className={`font-pinyin font-bold text-indigo-900 min-h-[3.2rem] flex items-center justify-center ${
            combined ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl text-indigo-400'
          }`}
        >
          {preview}
        </div>
        {removedDots && (
          <div className="inline-block px-3 py-1 rounded-full bg-amber-200 text-amber-950 text-xs font-extrabold animate-pop">
            🕶️ 小鱼 ü 见了 {initial}，礼貌摘掉墨镜啦！
          </div>
        )}
      </div>

      {/* 1. 选声母 */}
      <div>
        <div className="text-xs font-extrabold text-slate-500 mb-1.5">① 点声母</div>
        <div className="grid grid-cols-4 gap-2">
          {question.initialPool.map((item) => (
            <button
              key={item}
              type="button"
              disabled={disabled}
              onClick={() => {
                sfx.pop();
                setInitial(item);
              }}
              className={`py-3 rounded-2xl border-3 font-pinyin text-2xl font-bold cursor-pointer transition ${
                initial === item
                  ? 'bg-orange-400 border-orange-500 text-white scale-105'
                  : 'bg-white border-amber-200 text-slate-800 hover:bg-amber-50'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* 可选：选介母（三拼音节） */}
      {question.medialPool && (
        <div>
          <div className="text-xs font-extrabold text-slate-500 mb-1.5">② 点中间小介母</div>
          <div className="grid grid-cols-3 gap-2">
            {question.medialPool.map((item) => (
              <button
                key={item}
                type="button"
                disabled={disabled}
                onClick={() => {
                  sfx.pop();
                  setMedial(item);
                }}
                className={`py-2.5 rounded-2xl border-3 font-pinyin text-2xl font-bold cursor-pointer transition ${
                  medial === item
                    ? 'bg-sky-500 border-sky-600 text-white scale-105'
                    : 'bg-white border-sky-200 text-slate-800 hover:bg-sky-50'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. 选韵母 */}
      <div>
        <div className="text-xs font-extrabold text-slate-500 mb-1.5">
          {question.medialPool ? '③ 点韵母' : '② 点韵母'}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {question.finalPool.map((item) => (
            <button
              key={item}
              type="button"
              disabled={disabled}
              onClick={() => {
                sfx.pop();
                setFinalPart(item);
              }}
              className={`py-3 rounded-2xl border-3 font-pinyin text-2xl font-bold cursor-pointer transition ${
                finalPart === item
                  ? 'bg-emerald-500 border-emerald-600 text-white scale-105'
                  : 'bg-white border-emerald-200 text-slate-800 hover:bg-emerald-50'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* 3. 选声调 */}
      <div>
        <div className="text-xs font-extrabold text-slate-500 mb-1.5">
          {question.medialPool ? '④ 戴声调帽子' : '③ 戴声调帽子'}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {([1, 2, 3, 4] as ToneNumber[]).map((t) => {
            const labels = ['', '一声 —', '二声 /', '三声 ∨', '四声 \\'];
            return (
              <button
                key={t}
                type="button"
                disabled={disabled}
                onClick={() => {
                  sfx.pop();
                  setTone(t);
                }}
                className={`py-2.5 rounded-2xl border-3 text-sm font-extrabold cursor-pointer transition ${
                  tone === t
                    ? 'bg-purple-500 border-purple-600 text-white scale-105'
                    : 'bg-white border-purple-200 text-slate-700 hover:bg-purple-50'
                }`}
              >
                {labels[t]}
              </button>
            );
          })}
        </div>
      </div>

      {/* 操作按钮 */}
      <div className="flex gap-3 pt-1">
        <button
          type="button"
          disabled={disabled}
          onClick={handleReset}
          className="px-4 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>重拼</span>
        </button>
        <button
          type="button"
          disabled={!canSubmit}
          onClick={handleSubmit}
          className={`flex-1 py-3.5 rounded-2xl font-extrabold text-lg flex items-center justify-center gap-2 transition ${
            canSubmit
              ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 shadow-md cursor-pointer'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <Check className="w-5 h-5" />
          <span>拼好了！施放魔法</span>
        </button>
      </div>
    </div>
  );
};
