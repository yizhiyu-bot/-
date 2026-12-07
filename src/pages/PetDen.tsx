import React, { useState } from 'react';
import { ArrowLeft, Star, Sparkles, Check, Heart } from 'lucide-react';
import { PETS, getPetStage } from '../data/pets';
import { useGame } from '../store/gameStore';
import { PetSvg } from '../components/PetSvg';
import { playVoiceLine } from '../audio/player';
import { sfx } from '../audio/sfx';

interface PetDenProps {
  onBack: () => void;
}

export const PetDen: React.FC<PetDenProps> = ({ onBack }) => {
  const { state, dispatch } = useGame();
  const [evolvedBanner, setEvolvedBanner] = useState<string | null>(null);

  const handleFeed = (petId: string) => {
    const cost = 5;
    const gain = 20;
    if (state.stars < cost) {
      sfx.gentleHint();
      playVoiceLine('hint_not_enough_stars');
      return;
    }

    const pet = PETS.find((p) => p.id === petId)!;
    const oldXp = state.petXp[petId] ?? 0;
    const oldStage = getPetStage(pet, oldXp).stageIndex;
    const newStageInfo = getPetStage(pet, oldXp + gain);

    dispatch({ type: 'FEED_PET', petId, starCost: cost, xpGain: gain });

    if (newStageInfo.stageIndex > oldStage) {
      sfx.evolve();
      const msg = `太神奇啦！${pet.name}进化成「${newStageInfo.stage.name}」了！`;
      setEvolvedBanner(msg);
      playVoiceLine('cheer_evolve', msg);
      setTimeout(() => setEvolvedBanner(null), 4000);
    } else {
      sfx.correct();
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-4 pb-24 space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            sfx.pop();
            onBack();
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 font-bold text-slate-700 shadow-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>回主岛</span>
        </button>

        <h1 className="text-xl font-extrabold text-slate-800">✨ 拼音精灵窝</h1>

        <div className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-amber-400 text-amber-950 font-extrabold text-sm shadow-sm">
          <Star className="w-4 h-4 fill-amber-950" />
          <span>{state.stars}</span>
        </div>
      </div>

      {evolvedBanner && (
        <div className="bg-gradient-to-r from-amber-400 to-orange-400 text-white rounded-3xl p-4 text-center font-extrabold text-lg shadow-lg animate-pop">
          🎉 {evolvedBanner}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {PETS.map((pet) => {
          const unlocked = state.unlockedPetIds.includes(pet.id);
          const isActive = state.activePetId === pet.id;
          const xp = state.petXp[pet.id] ?? 0;
          const { stageIndex, stage, nextStageXp } = getPetStage(pet, xp);

          return (
            <div
              key={pet.id}
              className={`rounded-3xl border-3 p-5 flex flex-col justify-between space-y-4 transition ${
                unlocked
                  ? isActive
                    ? 'bg-gradient-to-b from-amber-50 to-white border-amber-400 shadow-lg'
                    : 'bg-white border-slate-200 shadow-sm'
                  : 'bg-slate-100 border-slate-200 opacity-85'
              }`}
            >
              <div className="text-center space-y-2">
                <div className="flex justify-center">
                  <PetSvg
                    petId={pet.id}
                    stageIndex={stageIndex}
                    mood={unlocked ? 'idle' : 'silhouette'}
                    size={128}
                  />
                </div>

                <div>
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-700">
                    {unlocked ? `${stage.name} · 阶段 ${stageIndex + 1}/3` : '未解锁伙伴'}
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-800 mt-1">{pet.name}</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {unlocked ? stage.desc : pet.unlockLabel}
                  </p>
                </div>
              </div>

              {unlocked ? (
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                      <span>成长值 {xp}</span>
                      <span>{nextStageXp ? `目标 ${nextStageXp}` : '已满级 👑'}</span>
                    </div>
                    <div className="h-2.5 bg-amber-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-orange-400 to-amber-400 transition-all"
                        style={{
                          width: nextStageXp
                            ? `${Math.min(100, (xp / nextStageXp) * 100)}%`
                            : '100%',
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleFeed(pet.id)}
                      disabled={state.stars < 5 || !nextStageXp}
                      className={`flex-1 py-2.5 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-1 transition ${
                        !nextStageXp
                          ? 'bg-emerald-100 text-emerald-700 cursor-default'
                          : state.stars >= 5
                            ? 'bg-pink-400 hover:bg-pink-500 text-white shadow cursor-pointer'
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <Heart className="w-4 h-4 fill-current" />
                      <span>{nextStageXp ? '喂星星 (5★)' : '究极体'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        sfx.pop();
                        dispatch({ type: 'SELECT_PET', petId: pet.id });
                      }}
                      className={`px-3.5 py-2.5 rounded-2xl font-extrabold text-sm flex items-center gap-1 cursor-pointer transition ${
                        isActive
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                      }`}
                    >
                      {isActive ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>出战中</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-4 h-4" />
                          <span>设为伙伴</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-2 px-3 rounded-2xl bg-slate-200/70 text-slate-600 text-xs font-bold">
                  🔒 {pet.unlockLabel}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
