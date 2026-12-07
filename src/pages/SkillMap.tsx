import React from 'react';
import { ArrowLeft, CheckCircle2, Lock, Play, Sparkles } from 'lucide-react';
import { SKILL_TREE, type SkillNodeId } from '../data/skillTree';
import { PETS } from '../data/pets';
import { useGame } from '../store/gameStore';
import { getNodeProgress, getNodeStatus } from '../engine/mastery';
import { SpeakButton } from '../components/SpeakButton';
import { speakChineseText } from '../audio/player';
import { sfx } from '../audio/sfx';

interface SkillMapProps {
  onBack: () => void;
  onStartNode: (nodeId: SkillNodeId) => void;
}

export const SkillMap: React.FC<SkillMapProps> = ({ onBack, onStartNode }) => {
  const { state } = useGame();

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

        <h1 className="text-xl font-extrabold text-slate-800">🗺️ 拼音技能树</h1>

        <SpeakButton
          size="sm"
          label="听说明"
          onSpeak={() =>
            speakChineseText('点亮上面的关卡，就能解锁更多好玩的岛屿和可爱精灵哦！已经点亮的关卡也可以随时复习。')
          }
        />
      </div>

      <div className="space-y-3.5">
        {SKILL_TREE.map((node, index) => {
          const status = getNodeStatus(node.id, state.mastery, state.placedMasteredNodes);
          const prog = getNodeProgress(node.id, state.mastery, state.placedMasteredNodes);
          const rewardPet = node.unlocksPetId
            ? PETS.find((p) => p.id === node.unlocksPetId)
            : null;
          const isLocked = status === 'locked';

          return (
            <div
              key={node.id}
              onClick={() => {
                if (!isLocked) {
                  sfx.pop();
                  onStartNode(node.id);
                }
              }}
              className={`rounded-3xl border-3 p-4 transition ${
                status === 'mastered'
                  ? 'bg-emerald-50/90 border-emerald-300 shadow-sm cursor-pointer hover:border-emerald-400'
                  : status === 'unlocked'
                    ? 'bg-white border-amber-300 shadow-md cursor-pointer hover:border-amber-400'
                    : 'bg-slate-100/80 border-slate-200 opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 ${
                      status === 'mastered'
                        ? 'bg-emerald-200'
                        : status === 'unlocked'
                          ? 'bg-amber-100'
                          : 'bg-slate-200 grayscale'
                    }`}
                  >
                    {node.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-400">第 {index + 1} 站</span>
                      <h2 className="text-lg font-extrabold text-slate-800">{node.title}</h2>
                      {status === 'mastered' && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-200/70 px-2.5 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          已掌握
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 mt-0.5">{node.description}</p>

                    {rewardPet && (
                      <div className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-purple-700 bg-purple-100 px-2.5 py-0.5 rounded-full">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>点亮必得伙伴：{rewardPet.name}</span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isLocked}
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.pop();
                    onStartNode(node.id);
                  }}
                  className={`shrink-0 px-4 py-2.5 rounded-2xl font-extrabold text-sm flex items-center gap-1.5 transition ${
                    isLocked
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : status === 'mastered'
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer'
                        : 'bg-amber-400 hover:bg-amber-500 text-amber-950 shadow cursor-pointer'
                  }`}
                >
                  {isLocked ? (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>待解锁</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      <span>{status === 'mastered' ? '复习' : '出发'}</span>
                    </>
                  )}
                </button>
              </div>

              {/* 进度条 */}
              {!isLocked && (
                <div className="mt-3 flex items-center gap-2">
                  <div className="flex-1 h-2 bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        status === 'mastered' ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{
                        width: status === 'mastered' ? '100%' : `${Math.round(prog.ratio * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    {status === 'mastered' ? '100%' : `${Math.round(prog.ratio * 100)}%`}
                  </span>
                </div>
              )}
            </div>
          );
        })}

        {/* 第二期预告 */}
        <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center text-slate-500 text-sm">
          🌟 <strong>第二期预告</strong>：字词句应用岛 · 大写字母与音序查字法 · 错题大魔王 · 更多新精灵（试玩一周后开放）
        </div>
      </div>
    </div>
  );
};
