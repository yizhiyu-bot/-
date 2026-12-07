import React, { useEffect, useState } from 'react';
import { Sparkles, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useGame } from '../store/gameStore';
import { PLACEMENT_QUESTIONS, evaluatePlacement } from '../engine/placement';
import { SYLLABLE_BY_ID } from '../engine/questionGen';
import { playPinyinAudio, speakChineseText } from '../audio/player';
import { sfx, unlockAudioContext } from '../audio/sfx';
import { PetSvg } from '../components/PetSvg';
import { SpeakButton } from '../components/SpeakButton';
import { getSkillNode } from '../data/skillTree';

export const Onboarding: React.FC = () => {
  const { state, dispatch } = useGame();
  const [step, setStep] = useState<'pin' | 'intro' | 'quiz' | 'result'>(
    state.parentPin ? 'intro' : 'pin'
  );
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [pinError, setPinError] = useState('');

  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, boolean>>({});
  const [feedback, setFeedback] = useState<{ correct: boolean; hint: string } | null>(null);

  const currentQ = PLACEMENT_QUESTIONS[qIndex];

  useEffect(() => {
    if (step === 'quiz' && currentQ) {
      const entry = SYLLABLE_BY_ID[currentQ.audioId];
      const timer = setTimeout(() => {
        playPinyinAudio(currentQ.audioId, entry?.ttsText ?? currentQ.audioId);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [step, qIndex, currentQ]);

  const handleSavePin = () => {
    if (pin1.length !== 4) {
      setPinError('请输入 4 位数字作为家长 PIN 码');
      return;
    }
    if (pin1 !== pin2) {
      setPinError('两次输入的 PIN 码不一致，请检查');
      return;
    }
    sfx.pop();
    dispatch({ type: 'SET_PIN', pin: pin1 });
    setStep('intro');
  };

  const handleStartQuiz = () => {
    unlockAudioContext();
    sfx.victory();
    speakChineseText('欢迎来到拼音精灵岛！听听声音选出卡片，小火龙正在等你认主哦！');
    setStep('quiz');
  };

  const handleSkipPlacement = () => {
    unlockAudioContext();
    sfx.pop();
    dispatch({ type: 'COMPLETE_PLACEMENT', masteredNodes: [] });
  };

  const handlePickOption = (optionId: string) => {
    if (feedback) return;
    const correct = optionId === currentQ.correctId;
    if (correct) {
      sfx.correct();
    } else {
      sfx.gentleHint();
      speakChineseText(currentQ.hint);
    }
    const nextAnswers = { ...answers, [currentQ.id]: correct };
    setAnswers(nextAnswers);
    setFeedback({ correct, hint: currentQ.hint });

    setTimeout(() => {
      setFeedback(null);
      if (qIndex + 1 < PLACEMENT_QUESTIONS.length) {
        setQIndex(qIndex + 1);
      } else {
        sfx.victory();
        setStep('result');
      }
    }, correct ? 950 : 2600);
  };

  if (step === 'pin') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-xl border-2 border-amber-200 max-w-md w-full p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-800">家长首次设置</h1>
              <p className="text-sm text-slate-500">请先设置 4 位家长 PIN 码，防止孩子误改后台</p>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                设置 4 位数字 PIN 码
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin1}
                onChange={(e) => {
                  setPin1(e.target.value.replace(/\D/g, ''));
                  setPinError('');
                }}
                placeholder="例如：1234"
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-amber-400 focus:outline-none text-xl tracking-widest font-bold text-center"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                再输入一次确认
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin2}
                onChange={(e) => {
                  setPin2(e.target.value.replace(/\D/g, ''));
                  setPinError('');
                }}
                placeholder="再次输入 4 位数字"
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-amber-400 focus:outline-none text-xl tracking-widest font-bold text-center"
              />
            </div>

            {pinError && <p className="text-rose-500 text-sm font-bold text-center">{pinError}</p>}
          </div>

          <button
            type="button"
            onClick={handleSavePin}
            className="w-full py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-500 active:scale-98 text-amber-950 font-extrabold text-lg shadow-md cursor-pointer transition"
          >
            保存 PIN，交给孩子玩吧 →
          </button>
        </div>
      </div>
    );
  }

  if (step === 'intro') {
    return (
      <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-sky-100 flex items-center justify-center p-4">
        <div className="bg-white/95 rounded-3xl shadow-xl border-4 border-amber-200 max-w-lg w-full p-6 sm:p-8 text-center space-y-5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-100 text-orange-700 font-bold text-sm">
            <Sparkles className="w-4 h-4" />
            <span>欢迎来到拼音精灵岛</span>
          </div>

          <div className="flex justify-center">
            <PetSvg petId="huoya" stageIndex={0} mood="happy" size={160} />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold text-slate-800">精灵认主仪式</h1>
            <p className="text-slate-600 text-base leading-relaxed">
              火芽龙想认识你！玩 8 道趣味听音小挑战，它就能记住你已经会的拼音，帮你从最合适的地方起飞！
            </p>
          </div>

          <div className="flex justify-center">
            <SpeakButton
              onSpeak={() =>
                speakChineseText(
                  '欢迎来到拼音精灵岛！火芽龙想认识你，我们一起玩八道听音小挑战吧！'
                )
              }
              label="听精灵说话"
            />
          </div>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              onClick={handleStartQuiz}
              className="w-full py-4 rounded-3xl bg-gradient-to-r from-orange-400 to-amber-400 hover:from-orange-500 hover:to-amber-500 active:scale-95 text-white font-extrabold text-xl shadow-lg cursor-pointer transition flex items-center justify-center gap-2"
            >
              <span>开始认主小挑战（8 题）</span>
              <ArrowRight className="w-6 h-6" />
            </button>

            <button
              type="button"
              onClick={handleSkipPlacement}
              className="text-sm text-slate-400 hover:text-slate-600 font-medium cursor-pointer"
            >
              跳过小测，直接从单韵母 a o e 开始
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'quiz' && currentQ) {
    const entry = SYLLABLE_BY_ID[currentQ.audioId];
    return (
      <div className="min-h-screen bg-gradient-to-b from-sky-50 to-amber-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white rounded-3xl shadow-xl border-2 border-amber-200 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-orange-600 bg-orange-100 px-3 py-1 rounded-full">
              认主仪式 {qIndex + 1} / {PLACEMENT_QUESTIONS.length}
            </span>
            <div className="flex-1 mx-3 h-3 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-orange-400 transition-all duration-300"
                style={{ width: `${((qIndex + 1) / PLACEMENT_QUESTIONS.length) * 100}%` }}
              />
            </div>
          </div>

          <div className="text-center space-y-3">
            <p className="text-lg font-extrabold text-slate-700">{currentQ.prompt}</p>
            <div className="flex justify-center">
              <SpeakButton
                size="lg"
                showSlow
                label="点我听声音"
                onSpeak={(slow) =>
                  playPinyinAudio(currentQ.audioId, entry?.ttsText ?? currentQ.audioId, slow)
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {currentQ.options.map((opt) => {
              const isCorrect = opt.id === currentQ.correctId;
              let btnStyle =
                'bg-amber-50 hover:bg-amber-100 border-amber-200 text-slate-800';
              if (feedback) {
                if (isCorrect) {
                  btnStyle = 'bg-emerald-100 border-emerald-400 text-emerald-900 scale-105';
                } else {
                  btnStyle = 'bg-slate-50 border-slate-200 text-slate-400 opacity-60';
                }
              }
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(feedback)}
                  onClick={() => handlePickOption(opt.id)}
                  className={`py-6 px-3 rounded-3xl border-4 font-pinyin text-3xl sm:text-4xl font-bold shadow-sm active:scale-95 transition cursor-pointer ${btnStyle}`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {feedback && (
            <div
              className={`rounded-2xl p-4 text-center font-bold animate-pop ${
                feedback.correct
                  ? 'bg-emerald-50 text-emerald-700 border-2 border-emerald-200'
                  : 'bg-sky-50 text-sky-800 border-2 border-sky-200'
              }`}
            >
              {feedback.correct ? '太棒啦！火芽龙给你点赞！✨' : `记住口诀哦：${feedback.hint}`}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Result screen
  const result = evaluatePlacement(answers);
  const startNode = getSkillNode(result.recommendedStartNode);

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 to-orange-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-xl border-4 border-amber-300 max-w-lg w-full p-6 sm:p-8 text-center space-y-5">
        <div className="flex justify-center">
          <PetSvg petId="huoya" stageIndex={0} mood="happy" size={156} />
        </div>

        <h1 className="text-3xl font-extrabold text-orange-600">认主成功！</h1>
        <p className="text-slate-600 text-base">
          你答对了 <strong className="text-orange-600 text-xl">{result.score}</strong> / {PLACEMENT_QUESTIONS.length} 题，获得了 <strong>火芽龙</strong> 伙伴和 10 颗欢迎小星星！
        </p>

        {result.masteredNodes.length > 0 && (
          <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-4 text-left space-y-2">
            <p className="text-sm font-extrabold text-emerald-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              已自动为你点亮技能树节点：
            </p>
            <div className="flex flex-wrap gap-2">
              {result.masteredNodes.map((id) => (
                <span
                  key={id}
                  className="px-3 py-1 rounded-full bg-white text-emerald-700 text-xs font-bold border border-emerald-200"
                >
                  {getSkillNode(id).icon} {getSkillNode(id).shortTitle}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4">
          <p className="text-sm text-amber-800 font-bold">
            推荐你的第一站：{startNode.icon} {startNode.title}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            sfx.victory();
            dispatch({ type: 'COMPLETE_PLACEMENT', masteredNodes: result.masteredNodes });
          }}
          className="w-full py-4 rounded-3xl bg-gradient-to-r from-orange-400 to-amber-400 hover:from-orange-500 hover:to-amber-500 text-white font-extrabold text-xl shadow-lg cursor-pointer transition"
        >
          进入拼音精灵岛！🚀
        </button>
      </div>
    </div>
  );
};
