import React from 'react';
import type { ListenPickQuestion } from '../../engine/questionGen';

interface Props {
  question: ListenPickQuestion;
  disabled: boolean;
  pickedId: string | null;
  onAnswer: (correct: boolean, pickedId: string) => void;
}

export const ListenPickCard: React.FC<Props> = ({
  question,
  disabled,
  pickedId,
  onAnswer,
}) => {
  return (
    <div className="grid grid-cols-2 gap-4">
      {question.options.map((opt) => {
        const isCorrect = opt.id === question.correctId;
        const isPicked = opt.id === pickedId;

        let cls =
          'bg-amber-50 hover:bg-amber-100 border-amber-200 text-slate-800';
        if (pickedId) {
          if (isCorrect) {
            cls = 'bg-emerald-100 border-emerald-400 text-emerald-900 scale-105';
          } else if (isPicked) {
            cls = 'bg-sky-50 border-sky-300 text-sky-700 animate-shake';
          } else {
            cls = 'bg-slate-50 border-slate-200 text-slate-400 opacity-60';
          }
        }

        return (
          <button
            key={opt.id}
            type="button"
            disabled={disabled}
            onClick={() => onAnswer(isCorrect, opt.id)}
            className={`py-7 px-3 rounded-3xl border-4 font-pinyin text-4xl sm:text-5xl font-bold shadow-sm active:scale-95 transition cursor-pointer ${cls}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
