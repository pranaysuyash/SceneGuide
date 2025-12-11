import React, { useState } from 'react';
import { AppMode } from './types';
import ModeSelector from './components/ModeSelector';
import BlindMode from './components/BlindMode';
import ElderMode from './components/ElderMode';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.SELECTION);

  const renderContent = () => {
    switch (mode) {
      case AppMode.BLIND:
        return <BlindMode onExit={() => setMode(AppMode.SELECTION)} />;
      case AppMode.ELDER:
        return <ElderMode onExit={() => setMode(AppMode.SELECTION)} />;
      case AppMode.SELECTION:
      default:
        return <ModeSelector onSelect={setMode} />;
    }
  };

  return (
    <div className="h-screen w-screen overflow-hidden font-sans">
      {renderContent()}
    </div>
  );
};

export default App;