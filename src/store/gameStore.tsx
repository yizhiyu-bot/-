import React, { createContext, useContext, useEffect, useReducer } from 'react';
import type { SkillNodeId } from '../data/skillTree';
import { PETS } from '../data/pets';
import {
  getNodeProgress,
  recordItemAttempt,
  type MasteryMap,
} from '../engine/mastery';

export interface RewardItem {
  id: string;
  title: string;
  costStars: number;
  icon: string;
}

export interface RedemptionRecord {
  id: string;
  rewardTitle: string;
  costStars: number;
  redeemedAt: number;
  fulfilled: boolean;
}

export interface GameState {
  version: number;
  parentPin: string | null; // 首次启动由家长设置 4 位 PIN
  onboardingDone: boolean;
  placedMasteredNodes: SkillNodeId[];
  stars: number;
  activePetId: string;
  unlockedPetIds: string[];
  petXp: Record<string, number>;
  mastery: MasteryMap;
  roundsCompleted: number;
  eyeCareLimitMinutes: number; // 默认 15 分钟，0 表示关闭
  todayDateKey: string;
  todayPlayedSeconds: number;
  rewards: RewardItem[];
  redemptions: RedemptionRecord[];
}

const STORAGE_KEY = 'pinyin_mon_state_v2';

function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const DEFAULT_REWARDS: RewardItem[] = [
  { id: 'r1', title: '选一个睡前故事让爸爸妈妈讲', costStars: 15, icon: '📖' },
  { id: 'r2', title: '一起玩 20 分钟喜欢的桌游', costStars: 30, icon: '🎲' },
  { id: 'r3', title: '周末去公园或游乐场玩一次', costStars: 60, icon: '🎡' },
];

export const INITIAL_STATE: GameState = {
  version: 2,
  parentPin: null,
  onboardingDone: false,
  placedMasteredNodes: [],
  stars: 0,
  activePetId: 'huoya',
  unlockedPetIds: ['huoya'],
  petXp: { huoya: 0 },
  mastery: {},
  roundsCompleted: 0,
  eyeCareLimitMinutes: 15,
  todayDateKey: getTodayKey(),
  todayPlayedSeconds: 0,
  rewards: DEFAULT_REWARDS,
  redemptions: [],
};

type Action =
  | { type: 'SET_PIN'; pin: string }
  | { type: 'COMPLETE_PLACEMENT'; masteredNodes: SkillNodeId[] }
  | { type: 'RECORD_ATTEMPT'; itemId: string; nodeId: SkillNodeId; correct: boolean }
  | { type: 'COMPLETE_ROUND'; nodeId: SkillNodeId; earnedStars: number; earnedXp: number }
  | { type: 'FEED_PET'; petId: string; starCost: number; xpGain: number }
  | { type: 'SELECT_PET'; petId: string }
  | { type: 'TICK_PLAY_SECONDS'; seconds: number }
  | { type: 'SET_EYECARE_LIMIT'; minutes: number }
  | { type: 'EXTEND_EYECARE'; extraMinutes: number }
  | { type: 'ADD_REWARD'; reward: RewardItem }
  | { type: 'DELETE_REWARD'; id: string }
  | { type: 'REDEEM_REWARD'; rewardId: string }
  | { type: 'TOGGLE_FULFILL_REDEMPTION'; id: string }
  | { type: 'IMPORT_STATE'; state: GameState }
  | { type: 'RESET_PLACEMENT' };

function computeNewlyUnlockedPets(
  currentUnlocked: string[],
  mastery: MasteryMap,
  placedMasteredNodes: SkillNodeId[]
): string[] {
  const next = new Set(currentUnlocked);
  for (const pet of PETS) {
    if (pet.unlockNodeId === 'starter') {
      next.add(pet.id);
    } else {
      const prog = getNodeProgress(
        pet.unlockNodeId as SkillNodeId,
        mastery,
        placedMasteredNodes
      );
      if (prog.mastered) next.add(pet.id);
    }
  }
  return Array.from(next);
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'SET_PIN':
      return { ...state, parentPin: action.pin };

    case 'COMPLETE_PLACEMENT': {
      const unlockedPetIds = computeNewlyUnlockedPets(
        ['huoya'],
        state.mastery,
        action.masteredNodes
      );
      return {
        ...state,
        onboardingDone: true,
        placedMasteredNodes: action.masteredNodes,
        unlockedPetIds,
        stars: state.stars + 10,
      };
    }

    case 'RECORD_ATTEMPT': {
      const nextMastery = recordItemAttempt(
        state.mastery,
        action.itemId,
        action.nodeId,
        action.correct
      );
      return {
        ...state,
        mastery: nextMastery,
      };
    }

    case 'COMPLETE_ROUND': {
      const unlockedPetIds = computeNewlyUnlockedPets(
        state.unlockedPetIds,
        state.mastery,
        state.placedMasteredNodes
      );
      const currentXp = state.petXp[state.activePetId] ?? 0;
      return {
        ...state,
        stars: state.stars + action.earnedStars,
        roundsCompleted: state.roundsCompleted + 1,
        unlockedPetIds,
        petXp: {
          ...state.petXp,
          [state.activePetId]: currentXp + action.earnedXp,
        },
      };
    }

    case 'FEED_PET': {
      if (state.stars < action.starCost) return state;
      const cur = state.petXp[action.petId] ?? 0;
      return {
        ...state,
        stars: state.stars - action.starCost,
        petXp: {
          ...state.petXp,
          [action.petId]: cur + action.xpGain,
        },
      };
    }

    case 'SELECT_PET':
      if (!state.unlockedPetIds.includes(action.petId)) return state;
      return { ...state, activePetId: action.petId };

    case 'TICK_PLAY_SECONDS': {
      const today = getTodayKey();
      if (state.todayDateKey !== today) {
        return {
          ...state,
          todayDateKey: today,
          todayPlayedSeconds: action.seconds,
        };
      }
      return {
        ...state,
        todayPlayedSeconds: state.todayPlayedSeconds + action.seconds,
      };
    }

    case 'SET_EYECARE_LIMIT':
      return { ...state, eyeCareLimitMinutes: action.minutes };

    case 'EXTEND_EYECARE':
      return {
        ...state,
        todayPlayedSeconds: Math.max(
          0,
          state.todayPlayedSeconds - action.extraMinutes * 60
        ),
      };

    case 'ADD_REWARD':
      return { ...state, rewards: [...state.rewards, action.reward] };

    case 'DELETE_REWARD':
      return {
        ...state,
        rewards: state.rewards.filter((r) => r.id !== action.id),
      };

    case 'REDEEM_REWARD': {
      const reward = state.rewards.find((r) => r.id === action.rewardId);
      if (!reward || state.stars < reward.costStars) return state;
      const rec: RedemptionRecord = {
        id: `red_${Date.now()}`,
        rewardTitle: reward.title,
        costStars: reward.costStars,
        redeemedAt: Date.now(),
        fulfilled: false,
      };
      return {
        ...state,
        stars: state.stars - reward.costStars,
        redemptions: [rec, ...state.redemptions],
      };
    }

    case 'TOGGLE_FULFILL_REDEMPTION':
      return {
        ...state,
        redemptions: state.redemptions.map((r) =>
          r.id === action.id ? { ...r, fulfilled: !r.fulfilled } : r
        ),
      };

    case 'IMPORT_STATE':
      return {
        ...INITIAL_STATE,
        ...action.state,
        todayDateKey: getTodayKey(),
      };

    case 'RESET_PLACEMENT':
      return {
        ...state,
        onboardingDone: false,
        placedMasteredNodes: [],
      };

    default:
      return state;
  }
}

function loadInitialState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const today = getTodayKey();
    const isSameDay = parsed.todayDateKey === today;
    return {
      ...INITIAL_STATE,
      ...parsed,
      todayDateKey: today,
      todayPlayedSeconds: isSameDay ? (parsed.todayPlayedSeconds ?? 0) : 0,
    };
  } catch {
    return INITIAL_STATE;
  }
}

interface GameContextValue {
  state: GameState;
  dispatch: React.Dispatch<Action>;
  isEyeCareSleep: boolean;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 忽略隐身模式存储配额错误
    }
  }, [state]);

  // 护眼计时器：仅在完成入岛仪式后计时，每 10 秒累加一次
  useEffect(() => {
    if (!state.onboardingDone || state.eyeCareLimitMinutes <= 0) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        dispatch({ type: 'TICK_PLAY_SECONDS', seconds: 10 });
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [state.onboardingDone, state.eyeCareLimitMinutes]);

  const isEyeCareSleep =
    state.onboardingDone &&
    state.eyeCareLimitMinutes > 0 &&
    state.todayPlayedSeconds >= state.eyeCareLimitMinutes * 60;

  return (
    <GameContext.Provider value={{ state, dispatch, isEyeCareSleep }}>
      {children}
    </GameContext.Provider>
  );
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
