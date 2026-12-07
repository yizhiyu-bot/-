import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Lock,
  BarChart3,
  Mic,
  Square,
  Volume2,
  Trash2,
  Gift,
  Download,
  Upload,
  Plus,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { useGame, type GameState } from '../store/gameStore';
import { SKILL_TREE } from '../data/skillTree';
import { getNodeProgress } from '../engine/mastery';
import { SYLLABLES, SYLLABLE_BY_ID } from '../engine/questionGen';
import { playPinyinAudio } from '../audio/player';
import {
  canUseMicrophone,
  deleteParentOverrideAudio,
  listParentOverrideIds,
  saveParentOverrideAudio,
  startRecording,
  type ActiveRecorder,
} from '../audio/recorder';
import { sfx } from '../audio/sfx';

interface ParentProps {
  onBack: () => void;
}

function formatMasteryLabel(itemId: string): string {
  const SPECIAL_LABELS: Record<string, string> = {
    tone_1: '一声',
    tone_2: '二声',
    tone_3: '三声',
    tone_4: '四声',
    tone_rule: '标调规则',
  };
  if (SPECIAL_LABELS[itemId]) return SPECIAL_LABELS[itemId];
  return SYLLABLE_BY_ID[itemId]?.display ?? itemId;
}

export const Parent: React.FC<ParentProps> = ({ onBack }) => {
  const { state, dispatch } = useGame();
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [tab, setTab] = useState<'report' | 'audio' | 'rewards' | 'backup'>('report');

  // 发音校对与录音替换状态
  const [overrideIds, setOverrideIds] = useState<string[]>([]);
  const [recordingAudioId, setRecordingAudioId] = useState<string | null>(null);
  const [audioSearch, setAudioSearch] = useState('');
  const [audioMsg, setAudioMsg] = useState<string | null>(null);
  const recorderRef = useRef<ActiveRecorder | null>(null);

  // 新增奖励表单
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardCost, setNewRewardCost] = useState('20');
  const [importMsg, setImportMsg] = useState<string | null>(null);

  useEffect(() => {
    if (unlocked && tab === 'audio') {
      listParentOverrideIds().then(setOverrideIds);
    }
  }, [unlocked, tab]);

  const handleUnlock = () => {
    if (pinInput === state.parentPin) {
      sfx.pop();
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('PIN 码不正确，请重试');
      setPinInput('');
    }
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 max-w-sm w-full p-6 space-y-5 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-800">家长助手验证</h1>
            <p className="text-sm text-slate-500 mt-1">请输入 4 位家长 PIN 码</p>
          </div>

          <input
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value.replace(/\D/g, ''));
              setPinError('');
            }}
            onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
            placeholder="••••"
            className="w-44 mx-auto block text-center text-3xl tracking-widest font-bold px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-amber-400 focus:outline-none"
          />

          {pinError && <p className="text-rose-500 text-sm font-bold">{pinError}</p>}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onBack}
              className="flex-1 py-3 rounded-2xl bg-slate-100 text-slate-600 font-bold cursor-pointer"
            >
              返回
            </button>
            <button
              type="button"
              onClick={handleUnlock}
              className="flex-1 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-extrabold cursor-pointer"
            >
              进入后台
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 高频薄弱项统计
  const weakItems = Object.values(state.mastery)
    .filter((m) => m.totalAttempts > 0)
    .map((m) => ({
      ...m,
      accuracy: m.totalCorrect / m.totalAttempts,
      wrongCount: m.totalAttempts - m.totalCorrect,
    }))
    .filter((m) => m.wrongCount > 0)
    .sort((a, b) => a.accuracy - b.accuracy || b.wrongCount - a.wrongCount)
    .slice(0, 10);

  const handleToggleParentRecord = async (audioId: string) => {
    setAudioMsg(null);
    if (recordingAudioId === audioId && recorderRef.current) {
      const blob = await recorderRef.current.stop();
      recorderRef.current = null;
      setRecordingAudioId(null);
      await saveParentOverrideAudio(audioId, blob);
      setOverrideIds(await listParentOverrideIds());
      setAudioMsg(`已保存「${audioId}」的家长录音，点小喇叭即可试听！`);
      return;
    }

    if (recordingAudioId) return;
    try {
      recorderRef.current = await startRecording();
      setRecordingAudioId(audioId);
    } catch {
      setAudioMsg('无法启动麦克风：请确认浏览器已允许麦克风权限，且在 HTTPS 或 localhost 下打开。');
    }
  };

  const handleDeleteOverride = async (audioId: string) => {
    await deleteParentOverrideAudio(audioId);
    setOverrideIds(await listParentOverrideIds());
    setAudioMsg(`已恢复「${audioId}」的默认标准语音。`);
  };

  const handleExport = () => {
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pinyin-mon-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as GameState;
        if (typeof parsed.stars !== 'number' || !parsed.mastery) {
          throw new Error('格式不对');
        }
        dispatch({ type: 'IMPORT_STATE', state: parsed });
        setImportMsg('存档导入成功！孩子进度已同步。');
      } catch {
        setImportMsg('导入失败：请选择正确的拼音精灵岛 JSON 存档文件。');
      }
    };
    reader.readAsText(file);
  };

  const priorityCheckList = SYLLABLES.filter((s) => s.needsParentCheck);
  const filteredSyllables = audioSearch.trim()
    ? SYLLABLES.filter(
        (s) =>
          s.display.includes(audioSearch.trim()) ||
          s.id.includes(audioSearch.trim().toLowerCase()) ||
          s.ttsText.includes(audioSearch.trim())
      ).slice(0, 30)
    : priorityCheckList;

  return (
    <div className="max-w-3xl mx-auto px-4 pt-4 pb-20 space-y-5">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 font-bold text-slate-700 shadow-sm cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>退出家长助手</span>
        </button>
        <h1 className="text-xl font-extrabold text-slate-800">👨‍👩‍👧 家长助手</h1>
        <div className="text-xs font-bold text-slate-500">
          累计通关 {state.roundsCompleted} 次
        </div>
      </div>

      {/* 标签栏 */}
      <div className="grid grid-cols-4 gap-1.5 bg-white p-1.5 rounded-2xl border border-slate-200">
        {[
          { id: 'report', label: '学情报告', icon: BarChart3 },
          { id: 'audio', label: '发音校对', icon: Mic },
          { id: 'rewards', label: '护眼奖励', icon: Gift },
          { id: 'backup', label: '存档迁移', icon: Download },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`py-2 px-1.5 sm:py-2.5 sm:px-2 rounded-xl text-[11px] sm:text-sm font-extrabold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap cursor-pointer transition ${
                active ? 'bg-amber-400 text-amber-950 shadow-sm' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: 学情报告 */}
      {tab === 'report' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-slate-800">技能树掌握度</h2>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('确定让孩子重新做一次入岛小测吗？（已收集的星星和精灵保留）')) {
                    dispatch({ type: 'RESET_PLACEMENT' });
                    onBack();
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重做入岛小测</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {SKILL_TREE.map((node) => {
                const prog = getNodeProgress(node.id, state.mastery, state.placedMasteredNodes);
                return (
                  <div key={node.id} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="font-bold text-slate-700">
                        {node.icon} {node.title}
                      </span>
                      <span className="text-xs font-bold text-slate-500">
                        {prog.mastered
                          ? '已掌握'
                          : prog.attempts > 0
                            ? `正确率 ${Math.round(prog.accuracy * 100)}%（${prog.attempts}题）`
                            : '未练习'}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          prog.mastered ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${prog.mastered ? 100 : Math.round(prog.ratio * 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-extrabold text-slate-800">高频错题 Top 10</h2>
            {weakItems.length === 0 ? (
              <p className="text-sm text-slate-500">目前还没有错题记录，孩子开始练习后会自动汇总在这里。</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {weakItems.map((m) => (
                  <div
                    key={m.itemId}
                    className="p-3 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 min-w-0"
                  >
                    <span className="font-pinyin text-lg sm:text-xl font-bold text-rose-900 truncate">
                      {formatMasteryLabel(m.itemId)}
                    </span>
                    <span className="text-xs font-bold text-rose-600 whitespace-nowrap shrink-0">
                      错 {m.wrongCount}/{m.totalAttempts}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: 发音校对与家长录音替换 */}
      {tab === 'audio' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
          <div>
            <h2 className="font-extrabold text-slate-800">待确认发音清单 & 家长录音替换</h2>
            <p className="text-xs text-slate-500 mt-1">
              下方默认列出合成语音容易与课本有细微差异的独立韵母（如 ong、eng、ui、iu）。请点击试听，如觉得不准，可直接录下你的标准读音覆盖它。
            </p>
          </div>

          <input
            type="text"
            value={audioSearch}
            onChange={(e) => setAudioSearch(e.target.value)}
            placeholder="搜索音节或汉字（如 zh / ing / 绿）"
            className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:border-amber-400 focus:outline-none"
          />

          {audioMsg && (
            <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-sky-800 text-xs font-bold">
              {audioMsg}
            </div>
          )}

          <div className="divide-y divide-slate-100">
            {filteredSyllables.map((item) => {
              const hasOverride = overrideIds.includes(item.id);
              const isRec = recordingAudioId === item.id;
              return (
                <div key={item.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-pinyin text-2xl font-bold text-slate-800">
                        {item.display}
                      </span>
                      <span className="text-xs text-slate-500">
                        参考：{item.ttsText}{item.wordHint ? `（${item.wordHint}）` : ''}
                      </span>
                      {hasOverride && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 whitespace-nowrap">
                          已用家长录音
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => playPinyinAudio(item.id, item.ttsText)}
                      className="p-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 cursor-pointer shrink-0"
                      title="试听"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>

                    {canUseMicrophone() && (
                      <button
                        type="button"
                        onClick={() => handleToggleParentRecord(item.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          isRec
                            ? 'bg-rose-500 text-white animate-pulse'
                            : 'bg-sky-100 hover:bg-sky-200 text-sky-800'
                        }`}
                      >
                        {isRec ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-white" />
                            <span>停止</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-3.5 h-3.5" />
                            <span>录音替换</span>
                          </>
                        )}
                      </button>
                    )}

                    {hasOverride && (
                      <button
                        type="button"
                        onClick={() => handleDeleteOverride(item.id)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="恢复默认语音"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: 护眼与奖励管理 */}
      {tab === 'rewards' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
            <h2 className="font-extrabold text-slate-800">护眼定时设置（精灵打哈欠睡觉）</h2>
            <p className="text-xs text-slate-500">
              今日已游玩：{Math.floor(state.todayPlayedSeconds / 60)} 分钟
            </p>
            <div className="flex flex-wrap gap-2">
              {[0, 10, 15, 20, 30].map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => dispatch({ type: 'SET_EYECARE_LIMIT', minutes: min })}
                  className={`px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer ${
                    state.eyeCareLimitMinutes === min
                      ? 'bg-amber-400 text-amber-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {min === 0 ? '关闭限时' : `${min} 分钟`}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
            <h2 className="font-extrabold text-slate-800">小星星兑换店（自定义现实奖励）</h2>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newRewardTitle}
                onChange={(e) => setNewRewardTitle(e.target.value)}
                placeholder="输入现实奖励，如：玩一局飞行棋"
                className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
              <div className="flex gap-2 shrink-0">
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={newRewardCost}
                  onChange={(e) => setNewRewardCost(e.target.value)}
                  aria-label="所需星星数"
                  className="w-24 sm:w-20 px-3 py-2.5 rounded-xl border border-slate-200 text-sm text-center font-bold"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newRewardTitle.trim()) return;
                    dispatch({
                      type: 'ADD_REWARD',
                      reward: {
                        id: `rew_${Date.now()}`,
                        title: newRewardTitle.trim(),
                        costStars: Math.max(1, parseInt(newRewardCost, 10) || 20),
                        icon: '🎁',
                      },
                    });
                    setNewRewardTitle('');
                  }}
                  className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-sm flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>添加</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {state.rewards.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50"
                >
                  <span className="text-sm font-bold text-slate-700 min-w-0 flex-1">
                    {r.icon} {r.title}
                    <span className="text-amber-700 whitespace-nowrap ml-1">（{r.costStars} ★）</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: 'DELETE_REWARD', id: r.id })}
                    className="text-slate-400 hover:text-rose-500 cursor-pointer shrink-0 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {state.redemptions.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <h3 className="text-sm font-extrabold text-slate-700">待兑现 / 历史兑换</h3>
                {state.redemptions.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between text-sm py-1.5"
                  >
                    <span className={rec.fulfilled ? 'line-through text-slate-400' : 'font-bold text-slate-700'}>
                      {rec.rewardTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({ type: 'TOGGLE_FULFILL_REDEMPTION', id: rec.id })
                      }
                      className={`px-3 py-1 rounded-full text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer ${
                        rec.fulfilled
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{rec.fulfilled ? '已兑现' : '标记已兑现'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: 存档导出导入 */}
      {tab === 'backup' && (
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
          <h2 className="font-extrabold text-slate-800">跨设备存档迁移</h2>
          <p className="text-sm text-slate-600">
            进度自动保存在本设备浏览器中。如果想把电脑上的进度迁移到 iPad（或做备份），可导出 JSON 文件后在另一台设备导入。
          </p>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-500 text-amber-950 font-extrabold text-sm flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>导出存档文件</span>
            </button>

            <label className="px-5 py-3 rounded-2xl bg-sky-100 hover:bg-sky-200 text-sky-900 font-extrabold text-sm flex items-center gap-2 cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>导入存档文件</span>
              <input
                type="file"
                accept="application/json"
                onChange={handleImport}
                className="hidden"
              />
            </label>
          </div>

          {importMsg && (
            <p className="text-sm font-bold text-emerald-700">{importMsg}</p>
          )}
        </div>
      )}
    </div>
  );
};
