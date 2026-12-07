import React from 'react';
import { Volume2, Turtle } from 'lucide-react';
import { sfx } from '../audio/sfx';

interface SpeakButtonProps {
  onSpeak: (slow?: boolean) => void;
  label?: string;
  showSlow?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  onSpeak,
  label = '听一听',
  showSlow = false,
  size = 'md',
  className = '',
}) => {
  const sizeCls =
    size === 'lg'
      ? 'px-6 py-4 text-xl rounded-3xl gap-3'
      : size === 'sm'
        ? 'px-3 py-1.5 text-sm rounded-full gap-1.5'
        : 'px-4 py-2.5 text-base rounded-2xl gap-2';

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={() => {
          sfx.pop();
          onSpeak(false);
        }}
        className={`inline-flex items-center justify-center font-bold bg-amber-400 hover:bg-amber-500 active:scale-95 text-amber-950 shadow-md transition cursor-pointer ${sizeCls}`}
      >
        <Volume2 className={size === 'lg' ? 'w-7 h-7' : 'w-5 h-5'} />
        <span>{label}</span>
      </button>

      {showSlow && (
        <button
          type="button"
          onClick={() => {
            sfx.pop();
            onSpeak(true);
          }}
          title="慢速再听一遍"
          className="inline-flex items-center justify-center px-3.5 py-2.5 rounded-2xl bg-sky-100 hover:bg-sky-200 active:scale-95 text-sky-800 font-bold text-sm shadow-sm transition cursor-pointer gap-1"
        >
          <Turtle className="w-5 h-5" />
          <span>慢速</span>
        </button>
      )}
    </div>
  );
};
