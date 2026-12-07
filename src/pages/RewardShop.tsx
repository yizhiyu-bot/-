import React, { useState } from 'react';
import { ArrowLeft, Star, Gift, CheckCircle2 } from 'lucide-react';
import { useGame } from '../store/gameStore';
import { speakChineseText } from '../audio/player';
import { sfx } from '../audio/sfx';

interface RewardShopProps {
  onBack: () => void;
}

export const RewardShop: React.FC<RewardShopProps> = ({ onBack }) => {
  const { state, dispatch } = useGame();
  const [notice, setNotice] = useState<string | null>(null);

  const handleRedeem = (id: string, title: string, cost: number) => {
    if (state.stars < cost) {
      sfx.gentleHint();
      speakChineseText(`还需要再攒 ${cost - state.stars} 颗小星星就能兑换啦！`);
      return;
    }
    dispatch({ type: 'REDEEM_REWARD', rewardId: id });
    sfx.victory();
    const msg = `兑换成功！「${title}」已经记到爸爸妈妈的兑现本里啦！`;
    setNotice(msg);
    speakChineseText(msg);
    setTimeout(() => setNotice(null), 4000);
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

        <h1 className="text-xl font-extrabold text-slate-800">🎁 小星星兑换店</h1>

        <div className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-amber-400 text-amber-950 font-extrabold text-sm shadow-sm">
          <Star className="w-4 h-4 fill-amber-950" />
          <span>{state.stars}</span>
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-500 text-white rounded-3xl p-4 text-center font-extrabold shadow-lg animate-pop">
          🎉 {notice}
        </div>
      )}

      <div className="space-y-3">
        {state.rewards.map((item) => {
          const affordable = state.stars >= item.costStars;
          return (
            <div
              key={item.id}
              className="bg-white rounded-3xl border-2 border-amber-200 p-4 flex items-center justify-between gap-3 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-2xl shrink-0">
                  {item.icon}
                </div>
                <div>
                  <div className="font-extrabold text-slate-800 text-base">{item.title}</div>
                  <div className="text-xs font-bold text-amber-700 flex items-center gap-1 mt-0.5">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    <span>需要 {item.costStars} 颗小星星</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleRedeem(item.id, item.title, item.costStars)}
                className={`px-4 py-2.5 rounded-2xl font-extrabold text-sm shrink-0 transition cursor-pointer ${
                  affordable
                    ? 'bg-amber-400 hover:bg-amber-500 text-amber-950 shadow'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                {affordable ? '兑换' : `差 ${item.costStars - state.stars}★`}
              </button>
            </div>
          );
        })}
      </div>

      {state.redemptions.length > 0 && (
        <div className="bg-white rounded-3xl border-2 border-slate-200 p-4 space-y-2.5">
          <h2 className="font-extrabold text-slate-700 text-sm flex items-center gap-1.5">
            <Gift className="w-4 h-4 text-pink-500" />
            <span>我的兑换记录</span>
          </h2>
          {state.redemptions.slice(0, 8).map((rec) => (
            <div
              key={rec.id}
              className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-0"
            >
              <span className="font-bold text-slate-700">{rec.rewardTitle}</span>
              <span
                className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 ${
                  rec.fulfilled
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {rec.fulfilled ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    已兑现
                  </>
                ) : (
                  '待家长兑现'
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
