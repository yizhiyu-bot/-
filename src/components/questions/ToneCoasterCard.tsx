import React, { useState } from 'react';
import type { ToneCoasterQuestion } from '../../engine/questionGen';
import { applyToneMark, checkTonePlacement, type ToneNumber } from '../../engine/toneMark';

interface Props {
  question: ToneCoasterQuestion;
  disabled: boolean;
  onAnswer: (correct: boolean, customHint?: string) => void;
}

const TONE_CARDS: { tone: ToneNumber; name: string; curve: string; path: string }[] = [
  { tone: 1, name: '一声平', curve: '—', path: 'M 10 20 L 70 20' },
  { tone: 2, name: '二声扬', curve: '/', path: 'M 10 34 L 70 10' },
  { tone: 3, name: '三声拐弯', curve: '∨', path: 'M 10 18 L 40 36 L 70 12' },
  { tone: 4, name: '四声降', curve: '\\', path: 'M 10 10 L 70 36' },
];

export const ToneCoasterCard: React.FC<Props> = ({
  question,
  disabled,
  onAnswer,
}) => {
  const [pickedTone, setPickedTone] = useState<number | null>(null);
  const [clickedLetterIdx, setClickedLetterIdx] = useState<number | null>(null);

  if (question.mode === 'pick_tone') {
    return (
      <div className="space-y-4">
        <div className="text-center">
          <span className="inline-block px-5 py-2 rounded-2xl bg-sky-50 border-2 border-sky-200 font-pinyin text-3xl font-bold text-sky-900">
            {question.plainSyllable}
            {question.wordHint ? (
              <span className="text-base font-sans font-bold text-sky-600 ml-2">
                （{question.wordHint}）
              </span>
            ) : null}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          {TONE_CARDS.map((card) => {
            const isCorrect = card.tone === question.targetTone;
            const isPicked = pickedTone === card.tone;
            let cls = 'bg-white hover:bg-amber-50 border-amber-200 text-slate-800';
            if (pickedTone !== null) {
              if (isCorrect) cls = 'bg-emerald-100 border-emerald-400 text-emerald-900 scale-105';
              else if (isPicked) cls = 'bg-sky-50 border-sky-300 text-sky-700 animate-shake';
              else cls = 'bg-slate-50 border-slate-200 opacity-60';
            }

            return (
              <button
                key={card.tone}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setPickedTone(card.tone);
                  onAnswer(isCorrect);
                }}
                className={`p-4 rounded-3xl border-4 flex flex-col items-center gap-1.5 shadow-sm active:scale-95 transition cursor-pointer ${cls}`}
              >
                <svg width="80" height="44" viewBox="0 0 80 44">
                  <path
                    d={card.path}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="font-pinyin text-2xl font-bold">
                  {applyToneMark(question.plainSyllable, card.tone)}
                </span>
                <span className="text-xs font-extrabold opacity-75">{card.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // 模式 B：点一点字母戴上声调帽子
  const letters = Array.from(question.plainSyllable);
  const toneCard = TONE_CARDS.find((c) => c.tone === question.targetTone) ?? TONE_CARDS[0];

  return (
    <div className="space-y-5 text-center">
      <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-amber-100 text-amber-900 font-bold text-base">
        <span>戴上这顶声调帽：</span>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white text-orange-600 shadow-xs">
          <svg width="34" height="20" viewBox="0 0 80 44" aria-hidden="true">
            <path
              d={toneCard.path}
              fill="none"
              stroke="currentColor"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span className="text-sm font-extrabold">{toneCard.name}</span>
        </span>
      </div>

      <div className="flex items-center justify-center gap-3 flex-wrap">
        {letters.map((ch, idx) => {
          const check = checkTonePlacement(question.plainSyllable, idx);
          const isClicked = clickedLetterIdx === idx;
          let cls = 'bg-white hover:bg-amber-100 border-amber-300 text-slate-800';
          if (clickedLetterIdx !== null) {
            if (idx === check.expectedIndex) {
              cls = 'bg-emerald-100 border-emerald-400 text-emerald-900 scale-110';
            } else if (isClicked) {
              cls = 'bg-sky-50 border-sky-300 text-sky-700 animate-shake';
            }
          }

          return (
            <button
              key={`${ch}-${idx}`}
              type="button"
              disabled={disabled}
              onClick={() => {
                setClickedLetterIdx(idx);
                onAnswer(check.correct, check.correct ? undefined : check.hint);
              }}
              className={`w-16 h-20 sm:w-20 sm:h-24 rounded-3xl border-4 font-pinyin text-4xl sm:text-5xl font-bold shadow-md active:scale-95 transition cursor-pointer flex items-center justify-center ${cls}`}
            >
              {ch}
            </button>
          );
        })}
      </div>

      <p className="text-sm text-slate-500 font-bold">
        👆 点击应该戴上声调帽子的那个字母！
      </p>
    </div>
  );
};
