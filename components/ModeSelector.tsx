import React from 'react';
import { AppMode } from '../types';
import { speak } from '../services/ttsService';

interface ModeSelectorProps {
  onSelect: (mode: AppMode) => void;
}

const ModeSelector: React.FC<ModeSelectorProps> = ({ onSelect }) => {
  const handleSelect = (mode: AppMode, speech: string) => {
    speak(speech);
    onSelect(mode);
  };

  return (
    <div className="h-screen w-full bg-gray-900 flex flex-col">
      <div className="p-8 text-center bg-gray-800 border-b border-gray-700">
        <h1 className="text-3xl font-bold text-white mb-2">SceneGuide</h1>
        <p className="text-gray-400">Select your assistance mode</p>
      </div>

      <div className="flex-1 flex flex-col sm:flex-row">
        {/* Blind Mode Button */}
        <button
          onClick={() => handleSelect(AppMode.BLIND, "Blind Assist Mode Selected. Tap screen to capture.")}
          className="flex-1 bg-black text-white p-8 border-b-2 sm:border-b-0 sm:border-r-2 border-gray-700 hover:bg-gray-900 transition-colors focus:outline-none focus:ring-inset focus:ring-4 focus:ring-blue-500 group"
        >
          <div className="flex flex-col items-center justify-center h-full space-y-6">
            <span className="text-6xl group-hover:scale-110 transition-transform">👁️‍🗨️</span>
            <div className="text-center">
              <h2 className="text-3xl font-bold mb-3 uppercase tracking-widest">Blind Assist</h2>
              <p className="text-gray-400 text-lg">
                Audio-first interface.<br/>Full screen tap.
              </p>
            </div>
          </div>
        </button>

        {/* Elder Mode Button */}
        <button
          onClick={() => handleSelect(AppMode.ELDER, "Elder Safety Check Mode Selected.")}
          className="flex-1 bg-white text-black p-8 hover:bg-gray-50 transition-colors focus:outline-none focus:ring-inset focus:ring-4 focus:ring-blue-500 group"
        >
          <div className="flex flex-col items-center justify-center h-full space-y-6">
            <span className="text-6xl group-hover:scale-110 transition-transform">🔍</span>
            <div className="text-center">
              <h2 className="text-3xl font-bold mb-3 text-blue-900">Elder Check</h2>
              <p className="text-gray-600 text-xl font-medium">
                High contrast.<br/>Large text & buttons.
              </p>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};

export default ModeSelector;