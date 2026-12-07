import React, { useState } from 'react';
import { Star, Play, Map, Sparkles, Gift, Lock, Clock } from 'lucide-react';
import { useGame } from '../store/gameStore';
import { PETS, getPetStage } from '../data/pets';
import { getSkillNode, type SkillNodeId } from '../data/skillTree';
import { recommendNextNode } from '../engine/mastery';
import { PetSvg } from '../components/PetSvg';
import { playVoiceLine } from '../audio/player';
import { sfx } from '../audio/sfx';

interface HomeProps {
  onStartNode: (nodeId: SkillNodeId) => void;
  onNavigate: (tab: 'map' | 'pets' | 'shop' | 'parent') => void;
}

export const Home: React.FC<HomeProps> = ({ onStartNode, onNavigate }) => {
  const { state } = useGame();
  const [petMood, setPetMood] = useState<'idle' | 'happy'>('idle');
  const [bubbleText, setBubbleText] = useState<string | null>(null);

  const activePet = PETS.find((p) => p.id === state.activePetId) ?? PETS[0];
  const xp = state.petXp[activePet.id] ?? 0;
  const { stageIndex, stage, nextStageXp } = getPetStage(activePet, xp);

  const recommendedId = recommendNextNode(state.mastery, state.placedMasteredNodes);
  const recommendedNode = getSkillNode(recommendedId);

  // 下一个尚未解锁的里程碑精灵
  const nextLockedPet = PETS.find((p) => !state.unlockedPetIds.includes(p.id));

  const remainMinutes =
    state.eyeCareLimitMinutes > 0
      ? Math.max(0, Math.ceil((state.eyeCareLimitMinutes * 60 - state.todayPlayedSeconds) / 60))
      : null;

  const handleTapPet = () => {
    sfx.pop();
    setPetMood('happy');
    const cheerIdx = Math.floor(Math.random() * activePet.cheers.length);
    const cheer = activePet.cheers[cheerIdx];
    setBubbleText(cheer);
    playVoiceLine(`pet_${activePet.id}_${cheerIdx}`, cheer);
    setTimeout(() => setPetMood('idle'), 1200);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 pt-4 pb-28 space-y-5">
      {/* 顶部状态栏 */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-amber-400 text-amber-950 font-extrabold shadow-sm">
            <Star className="w-5 h-5 fill-amber-950" />
            <span className="text-lg">{state.stars}</span>
          </div>
          {remainMinutes !== null && (
            <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/80 border border-amber-200 text-slate-600 text-xs font-bold">
              <Clock className="w-3.5 h-3.5 text-sky-500" />
              <span>护眼余 {remainMinutes} 分</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            sfx.pop();
            onNavigate('parent');
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-sm font-bold shadow-sm cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          <span>家长助手</span>
        </button>
      </header>

      {/* 出战精灵主舞台 */}
      <section className="relative bg-gradient-to-b from-white to-amber-50 rounded-3xl border-4 border-amber-200 shadow-lg p-6 text-center space-y-3">
        {bubbleText && (
          <div className="inline-block bg-amber-100 text-amber-900 text-sm font-bold px-4 py-2 rounded-2xl border border-amber-300 animate-pop">
            “{bubbleText}”
          </div>
        )}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleTapPet}
            className="cursor-pointer focus:outline-none active:scale-95 transition"
            aria-label="点精灵互动"
          >
            <PetSvg petId={activePet.id} stageIndex={stageIndex} mood={petMood} size={164} />
          </button>
        </div>

        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-orange-100 text-orange-700">
            {stage.name}
          </span>
          <h2 className="text-2xl font-extrabold text-slate-800 mt-1">{activePet.name}</h2>
          <p className="text-xs text-slate-500 mt-0.5">点一点它会跟你说话哦！</p>
        </div>

        {/* 进化经验条 */}
        <div className="max-w-xs mx-auto pt-1">
          <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
            <span>成长值 {xp}</span>
            <span>{nextStageXp ? `进化还差 ${Math.max(0, nextStageXp - xp)}` : '已达究极神兽体！✨'}</span>
          </div>
          <div className="h-3 bg-amber-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-orange-400 to-amber-400 transition-all duration-500"
              style={{
                width: nextStageXp
                  ? `${Math.min(100, (xp / nextStageXp) * 100)}%`
                  : '100%',
              }}
            />
          </div>
        </div>
      </section>

      {/* 主推按钮：今天练这个 */}
      <button
        type="button"
        onClick={() => {
          sfx.pop();
          onStartNode(recommendedNode.id);
        }}
        className="w-full p-5 rounded-3xl bg-gradient-to-r from-emerald-400 to-teal-500 hover:from-emerald-500 hover:to-teal-600 active:scale-98 text-white shadow-xl cursor-pointer transition flex items-center justify-between text-left"
      >
        <div className="space-y-1">
          <span className="inline-block text-xs font-extrabold bg-white/25 px-3 py-0.5 rounded-full">
            今天最适合练这关（6 题 · 约 2 分钟）
          </span>
          <div className="text-2xl font-extrabold flex items-center gap-2">
            <span>{recommendedNode.icon}</span>
            <span>{recommendedNode.title}</span>
          </div>
          <p className="text-emerald-50 text-sm">{recommendedNode.description}</p>
        </div>
        <div className="w-14 h-14 rounded-2xl bg-white/25 flex items-center justify-center shrink-0">
          <Play className="w-8 h-8 fill-white" />
        </div>
      </button>

      {/* 固定里程碑预告：下一只精灵是谁 */}
      {nextLockedPet && (
        <div className="bg-white rounded-3xl border-2 border-indigo-100 p-4 flex items-center gap-4 shadow-sm">
          <div className="shrink-0">
            <PetSvg petId={nextLockedPet.id} stageIndex={0} mood="silhouette" size={76} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-extrabold text-indigo-500">下一只伙伴预告</div>
            <div className="text-lg font-extrabold text-slate-800">{nextLockedPet.name}</div>
            <p className="text-sm text-slate-600">{nextLockedPet.unlockLabel}</p>
          </div>
        </div>
      )}

      {/* 快捷功能卡片 */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => {
            sfx.pop();
            onNavigate('map');
          }}
          className="bg-white hover:bg-sky-50 border-2 border-sky-100 rounded-3xl p-4 flex flex-col items-center gap-2 shadow-sm active:scale-95 transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center">
            <Map className="w-6 h-6" />
          </div>
          <span className="font-extrabold text-slate-700 text-sm">拼音技能树</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sfx.pop();
            onNavigate('pets');
          }}
          className="bg-white hover:bg-pink-50 border-2 border-pink-100 rounded-3xl p-4 flex flex-col items-center gap-2 shadow-sm active:scale-95 transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center">
            <Sparkles className="w-6 h-6" />
          </div>
          <span className="font-extrabold text-slate-700 text-sm whitespace-nowrap">
            精灵窝
          </span>
          <span className="text-[11px] font-bold text-pink-600 -mt-1.5">
            {state.unlockedPetIds.length} / {PETS.length} 只
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            sfx.pop();
            onNavigate('shop');
          }}
          className="bg-white hover:bg-amber-50 border-2 border-amber-100 rounded-3xl p-4 flex flex-col items-center gap-2 shadow-sm active:scale-95 transition cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Gift className="w-6 h-6" />
          </div>
          <span className="font-extrabold text-slate-700 text-sm">星星兑换店</span>
        </button>
      </div>
    </div>
  );
};
