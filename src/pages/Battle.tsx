import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Star, Sparkles, BookOpen } from 'lucide-react';
import { getSkillNode, type SkillNodeId } from '../data/skillTree';
import { PETS, getPetStage } from '../data/pets';
import { useGame } from '../store/gameStore';
import { computeOptionCount } from '../engine/mastery';
import { generateRoundQuestions, type GameQuestion } from '../engine/questionGen';
import { playPinyinAudio, playVoiceLine } from '../audio/player';
import { sfx } from '../audio/sfx';
import { PetSvg } from '../components/PetSvg';
import { SpeakButton } from '../components/SpeakButton';
import { ListenPickCard } from '../components/questions/ListenPickCard';
import { ToneCoasterCard } from '../components/questions/ToneCoasterCard';
import { BuildSpellCard } from '../components/questions/BuildSpellCard';
import { ReadAloudCard } from '../components/questions/ReadAloudCard';

interface BattleProps {
  nodeId: SkillNodeId;
  onExit: () => void;
  onOpenPets: () => void;
}

export const Battle: React.FC<BattleProps> = ({ nodeId, onExit, onOpenPets }) => {
  const { state, dispatch } = useGame();
  const node = getSkillNode(nodeId);
  const activePet = PETS.find((p) => p.id === state.activePetId) ?? PETS[0];
  const { stageIndex } = getPetStage(activePet, state.petXp[activePet.id] ?? 0);

  const [questions] = useState<GameQuestion[]>(() =>
    generateRoundQuestions(nodeId, state.mastery, 3, 6)
  );
  const [idx, setIdx] = useState(0);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wrongStreak, setWrongStreak] = useState(0);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    hint: string;
    canRetry?: boolean;
  } | null>(null);
  const [finished, setFinished] = useState(false);
  const [prevUnlockedIds] = useState<string[]>(state.unlockedPetIds);

  const currentQ = questions[idx];

  // 自动播放当前题目的标准拼音发音
  useEffect(() => {
    if (!finished && currentQ && currentQ.type !== 'read_aloud') {
      const timer = window.setTimeout(() => {
        playPinyinAudio(currentQ.audioId, currentQ.ttsFallbackText);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [idx, finished, currentQ]);

  const newlyUnlockedPet = useMemo(() => {
    if (!finished) return null;
    const newId = state.unlockedPetIds.find((id) => !prevUnlockedIds.includes(id));
    return newId ? PETS.find((p) => p.id === newId) ?? null : null;
  }, [finished, state.unlockedPetIds, prevUnlockedIds]);

  const advanceOrFinish = (wasCorrect: boolean) => {
    const nextCorrect = correctCount + (wasCorrect ? 1 : 0);
    setPickedId(null);
    setFeedback(null);

    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
    } else {
      const earnedStars = 6 + nextCorrect * 2;
      const earnedXp = 15 + nextCorrect * 5;
      dispatch({
        type: 'COMPLETE_ROUND',
        nodeId,
        earnedStars,
        earnedXp,
      });
      sfx.victory();
      playVoiceLine('cheer_victory');
      setFinished(true);
    }
  };

  const handleAnswer = (correct: boolean, extra?: string) => {
    if (!currentQ || feedback) return;

    dispatch({
      type: 'RECORD_ATTEMPT',
      itemId: currentQ.itemId,
      nodeId,
      correct,
    });

    if (correct) {
      sfx.correct();
      setCorrectCount((c) => c + 1);
      setStreak((s) => s + 1);
      setWrongStreak(0);
      setFeedback({
        correct: true,
        hint: streak >= 2 ? `太厉害了！已经连对 ${streak + 1} 次！✨` : '答对啦！精灵能量满满！',
      });
      window.setTimeout(() => advanceOrFinish(true), 1000);
    } else {
      sfx.gentleHint();
      setStreak(0);
      setWrongStreak((w) => w + 1);
      const hintText = extra || currentQ.mnemonic;
      // 优先使用预录制高清口诀配音，彻底告别浏览器机械朗读
      if (hintText.includes('有老大 a')) {
        playVoiceLine('tone_hint_a', hintText);
      } else if (hintText.includes('没有 a 就找 o')) {
        playVoiceLine('tone_hint_o', hintText);
      } else if (hintText.includes('没有 a 和 o')) {
        playVoiceLine('tone_hint_e', hintText);
      } else if (hintText.includes('并列标在后') && currentQ.type === 'tone_coaster') {
        playVoiceLine('tone_hint_iu', hintText);
      } else if (hintText.includes('只有一个单韵母')) {
        playVoiceLine('tone_hint_single', hintText);
      } else if (currentQ.type === 'build_spell') {
        playVoiceLine(
          currentQ.hasJqxDotDrop ? 'hint_jqx_spell' : 'hint_retry_spell',
          hintText
        );
      } else {
        playVoiceLine(`mn_${nodeId}`, hintText);
      }
      setFeedback({
        correct: false,
        hint: hintText,
        canRetry: true,
      });
    }
  };

  // 计算当前建议的难度级别（可用于后续扩展动态题量）
  void computeOptionCount(streak, wrongStreak);

  if (finished) {
    const earnedStars = 6 + correctCount * 2;
    const earnedXp = 15 + correctCount * 5;

    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border-4 border-amber-300 shadow-2xl max-w-md w-full p-6 sm:p-8 text-center space-y-5 animate-pop">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-amber-100 text-amber-800 font-extrabold text-sm">
            <Sparkles className="w-4 h-4" />
            <span>{node.title} · 闯关完成！</span>
          </div>

          <div className="flex justify-center">
            <PetSvg
              petId={newlyUnlockedPet ? newlyUnlockedPet.id : activePet.id}
              stageIndex={newlyUnlockedPet ? 0 : stageIndex}
              mood="happy"
              size={156}
            />
          </div>

          {newlyUnlockedPet ? (
            <div className="bg-purple-50 border-2 border-purple-200 rounded-2xl p-4 space-y-1">
              <div className="text-purple-700 font-extrabold text-lg">
                🎉 解锁新伙伴：{newlyUnlockedPet.name}！
              </div>
              <p className="text-purple-600 text-sm">
                你点亮了里程碑关卡，快去精灵窝看看它吧！
              </p>
            </div>
          ) : (
            <h2 className="text-3xl font-extrabold text-orange-600">
              你真棒！
            </h2>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-3">
              <div className="text-xs font-bold text-amber-700">获得小星星</div>
              <div className="text-2xl font-extrabold text-amber-600 flex items-center justify-center gap-1 mt-1">
                <Star className="w-6 h-6 fill-amber-500" />+{earnedStars}
              </div>
            </div>
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-3">
              <div className="text-xs font-bold text-emerald-700">精灵成长值</div>
              <div className="text-2xl font-extrabold text-emerald-600 mt-1">
                +{earnedXp} XP
              </div>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                sfx.pop();
                onExit();
              }}
              className="flex-1 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold cursor-pointer"
            >
              返回主岛
            </button>
            <button
              type="button"
              onClick={() => {
                sfx.pop();
                onOpenPets();
              }}
              className="flex-1 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-extrabold shadow-md cursor-pointer"
            >
              去精灵窝喂食 ✨
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!currentQ) return null;

  return (
    <div className="max-w-xl mx-auto px-4 pt-4 pb-16 space-y-5">
      {/* 顶部进度条 */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            sfx.pop();
            onExit();
          }}
          className="p-2.5 rounded-full bg-white border border-slate-200 text-slate-600 shadow-sm cursor-pointer"
          aria-label="退出关卡"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <div className="flex-1">
          <div className="flex justify-between text-xs font-extrabold text-slate-500 mb-1">
            <span>
              {node.icon} {node.shortTitle}
            </span>
            <span>
              第 {idx + 1} / {questions.length} 题
            </span>
          </div>
          <div className="h-3.5 bg-white border border-amber-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-300"
              style={{ width: `${((idx + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        <div className="shrink-0">
          <PetSvg
            petId={activePet.id}
            stageIndex={stageIndex}
            mood={feedback?.correct ? 'happy' : 'idle'}
            size={54}
          />
        </div>
      </div>

      {/* 题干与语音播放区 */}
      <div className="bg-white rounded-3xl border-3 border-amber-200 shadow-md p-5 space-y-5">
        <div className="text-center space-y-3">
          <p className="text-base sm:text-lg font-extrabold text-slate-700">
            {currentQ.prompt}
          </p>

          {currentQ.type !== 'read_aloud' && (
            <div className="flex justify-center">
              <SpeakButton
                size="lg"
                showSlow
                label="再听一遍"
                onSpeak={(slow) =>
                  playPinyinAudio(currentQ.audioId, currentQ.ttsFallbackText, slow)
                }
              />
            </div>
          )}
        </div>

        {/* 4 种题型动态渲染 */}
        {currentQ.type === 'listen_pick' && (
          <ListenPickCard
            key={currentQ.id}
            question={currentQ}
            disabled={Boolean(feedback)}
            pickedId={pickedId}
            onAnswer={(ok, pid) => {
              setPickedId(pid);
              handleAnswer(ok);
            }}
          />
        )}

        {currentQ.type === 'tone_coaster' && (
          <ToneCoasterCard
            key={currentQ.id}
            question={currentQ}
            disabled={Boolean(feedback)}
            onAnswer={(ok, hint) => handleAnswer(ok, hint)}
          />
        )}

        {currentQ.type === 'build_spell' && (
          <BuildSpellCard
            key={currentQ.id}
            question={currentQ}
            disabled={Boolean(feedback)}
            onAnswer={(ok, hint) => handleAnswer(ok, hint)}
          />
        )}

        {currentQ.type === 'read_aloud' && (
          <ReadAloudCard
            key={currentQ.id}
            question={currentQ}
            disabled={Boolean(feedback)}
            onAnswer={(ok) => handleAnswer(ok)}
          />
        )}

        {/* 零挫败正向提示 / 口诀卡片 */}
        {feedback && (
          <div
            className={`rounded-2xl p-4 space-y-3 animate-pop ${
              feedback.correct
                ? 'bg-emerald-50 border-2 border-emerald-300 text-emerald-800'
                : 'bg-sky-50 border-2 border-sky-300 text-sky-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <BookOpen className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm sm:text-base font-bold leading-relaxed">
                {feedback.hint}
              </div>
            </div>

            {feedback.canRetry && (
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    sfx.pop();
                    setPickedId(null);
                    setFeedback(null);
                    playPinyinAudio(currentQ.audioId, currentQ.ttsFallbackText, true);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-extrabold text-sm cursor-pointer"
                >
                  再试一次
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.pop();
                    advanceOrFinish(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-white border border-sky-300 text-sky-800 font-bold text-sm cursor-pointer"
                >
                  下一题 →
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
