import React, { useEffect, useState } from 'react';
import { Moon, Lock } from 'lucide-react';
import { useGame } from '../store/gameStore';
import { PETS, getPetStage } from '../data/pets';
import { PetSvg } from './PetSvg';
import { speakChineseText } from '../audio/player';

export const SleepOverlay: React.FC = () => {
  const { state, dispatch, isEyeCareSleep } = useGame();
  const [showPin, setShowPin] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');

  const pet = PETS.find((p) => p.id === state.activePetId) ?? PETS[0];
  const { stageIndex } = getPetStage(pet, state.petXp[pet.id] ?? 0);

  useEffect(() => {
    if (isEyeCareSleep) {
      speakChineseText(
        `${pet.name}玩累了，盖上小被子要睡觉啦！你也去看看远方，保护好眼睛，休息一会儿再叫醒它吧。`
      );
    }
  }, [isEyeCareSleep, pet.name]);

  if (!isEyeCareSleep) return null;

  const handleExtend = () => {
    if (pinInput === state.parentPin) {
      dispatch({ type: 'EXTEND_EYECARE', extraMinutes: 10 });
      setShowPin(false);
      setPinInput('');
      setError('');
    } else {
      setError('PIN 码不正确，请重试');
      setPinInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-indigo-950/90 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-indigo-900 border-4 border-indigo-400/50 rounded-3xl max-w-md w-full p-6 text-center text-white shadow-2xl">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-800 text-amber-300 text-sm font-bold mb-3">
          <Moon className="w-4 h-4" />
          <span>护眼休息时间到啦</span>
        </div>

        <div className="flex justify-center my-2">
          <PetSvg petId={pet.id} stageIndex={stageIndex} mood="sleep" size={148} />
        </div>

        <h2 className="text-2xl font-extrabold text-amber-200 mb-2">
          {pet.name}打哈欠睡着啦...
        </h2>
        <p className="text-indigo-100 text-base leading-relaxed mb-6">
          今天已经认真玩了 {state.eyeCareLimitMinutes} 分钟！去窗边看看远方、喝口水，让眼睛休息一下吧。
        </p>

        {!showPin ? (
          <button
            type="button"
            onClick={() => setShowPin(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-800 hover:bg-indigo-700 text-indigo-200 text-sm font-bold cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>家长输入 PIN 延长 10 分钟</span>
          </button>
        ) : (
          <div className="bg-indigo-950/60 rounded-2xl p-4 space-y-3">
            <p className="text-sm text-indigo-200">请输入家长 4 位 PIN 码</p>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
              placeholder="输入 4 位 PIN"
              className="w-48 text-center text-2xl tracking-widest placeholder:text-base placeholder:tracking-normal font-bold px-3 py-2.5 rounded-xl bg-white text-slate-900"
            />
            {error && <p className="text-rose-300 text-sm">{error}</p>}
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowPin(false);
                  setError('');
                }}
                className="px-4 py-2 rounded-xl bg-indigo-800 text-indigo-200 text-sm font-bold cursor-pointer"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleExtend}
                className="px-5 py-2 rounded-xl bg-amber-400 text-amber-950 text-sm font-bold cursor-pointer"
              >
                延长 10 分钟
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
