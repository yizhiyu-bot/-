import React, { useState } from 'react';
import { GameProvider, useGame } from './store/gameStore';
import type { SkillNodeId } from './data/skillTree';
import { Onboarding } from './pages/Onboarding';
import { Home } from './pages/Home';
import { SkillMap } from './pages/SkillMap';
import { Battle } from './pages/Battle';
import { PetDen } from './pages/PetDen';
import { RewardShop } from './pages/RewardShop';
import { Parent } from './pages/Parent';
import { SleepOverlay } from './components/SleepOverlay';

type View =
  | { name: 'home' | 'map' | 'pets' | 'shop' | 'parent' }
  | { name: 'battle'; nodeId: SkillNodeId };

const AppContent: React.FC = () => {
  const { state } = useGame();
  const [view, setView] = useState<View>({ name: 'home' });

  if (!state.onboardingDone) {
    return <Onboarding />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50/40 to-sky-50">
      {view.name === 'home' && (
        <Home
          onStartNode={(nodeId) => setView({ name: 'battle', nodeId })}
          onNavigate={(tab) => setView({ name: tab })}
        />
      )}

      {view.name === 'map' && (
        <SkillMap
          onBack={() => setView({ name: 'home' })}
          onStartNode={(nodeId) => setView({ name: 'battle', nodeId })}
        />
      )}

      {view.name === 'battle' && (
        <Battle
          nodeId={view.nodeId}
          onExit={() => setView({ name: 'home' })}
          onOpenPets={() => setView({ name: 'pets' })}
        />
      )}

      {view.name === 'pets' && <PetDen onBack={() => setView({ name: 'home' })} />}

      {view.name === 'shop' && <RewardShop onBack={() => setView({ name: 'home' })} />}

      {view.name === 'parent' && <Parent onBack={() => setView({ name: 'home' })} />}

      {/* 护眼休息遮罩（家长后台内不遮挡，方便家长调整） */}
      {view.name !== 'parent' && <SleepOverlay />}
    </div>
  );
};

export default function App() {
  return (
    <GameProvider>
      <AppContent />
    </GameProvider>
  );
}
