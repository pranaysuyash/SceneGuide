import React, { useRef, useState } from 'react';
import Camera from './Camera';
import { CameraHandle, AnalysisResult, HazardSeverity } from '../types';
import { analyzeScene } from '../services/geminiService';
import { COLORS } from '../constants';
import { speak } from '../services/ttsService';

interface ElderModeProps {
  onExit: () => void;
}

const ElderMode: React.FC<ElderModeProps> = ({ onExit }) => {
  const cameraRef = useRef<CameraHandle>(null);
  const [view, setView] = useState<'CAMERA' | 'RESULTS'>('CAMERA');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [page, setPage] = useState(0);

  const handleCapture = async () => {
    const image = cameraRef.current?.capture();
    if (!image) return;

    setIsAnalyzing(true);
    speak("Checking safety.");
    
    const analysis = await analyzeScene(image);
    setResult(analysis);
    setIsAnalyzing(false);
    setView('RESULTS');
    setPage(0);
    
    if (analysis.hazards.length > 0) {
      const topHazard = analysis.hazards[0];
      speak(`${topHazard.severity} Risk. ${topHazard.name}. ${topHazard.suggestion}`);
    } else {
      speak("All clear. No safety hazards detected.");
    }
  };

  const getSeverityColor = (severity: HazardSeverity) => {
    return COLORS.SEVERITY[severity] || COLORS.SEVERITY.LOW;
  };

  const currentItem = result?.hazards[page];
  const isSummaryPage = result && page >= result.hazards.length;

  return (
    <div className="flex flex-col h-screen bg-white">
      {/* Header */}
      <header className="flex items-center justify-between p-4 border-b-2 border-gray-300 bg-white z-20">
        <h1 className="text-2xl font-bold text-black">Safety Check</h1>
        <button 
          onClick={onExit}
          className="text-lg font-semibold text-blue-800 px-4 py-2 border-2 border-blue-800 rounded-lg hover:bg-blue-50"
        >
          Exit
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative">
        {view === 'CAMERA' && (
          <div className="flex flex-col h-full p-5 space-y-6">
            <div className="relative flex-1 w-full bg-black rounded-3xl overflow-hidden border-4 border-gray-800 shadow-lg">
              <Camera ref={cameraRef} className="w-full h-full" />
              {isAnalyzing && (
                <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex flex-col items-center justify-center z-10">
                  <div className="w-20 h-20 border-8 border-blue-600 border-t-transparent rounded-full animate-spin mb-6"></div>
                  <p className="text-3xl font-bold text-blue-900">Analyzing...</p>
                </div>
              )}
            </div>
            
            <button
              onClick={handleCapture}
              disabled={isAnalyzing}
              className="w-full h-24 bg-blue-700 active:bg-blue-900 text-white rounded-2xl shadow-xl flex items-center justify-center space-x-4 transition-transform active:scale-95 disabled:opacity-50 disabled:scale-100"
            >
              <span className="text-4xl">📷</span>
              <span className="text-3xl font-bold tracking-wide">TAKE PHOTO</span>
            </button>
          </div>
        )}

        {view === 'RESULTS' && result && (
          <div className="flex flex-col h-full p-5">
            {/* Navigation Header */}
            <div className="flex justify-between items-center mb-6">
              <button 
                onClick={() => setView('CAMERA')}
                className="flex items-center text-xl font-bold text-gray-700"
              >
                ← Back
              </button>
              <span className="text-xl font-medium text-gray-500">
                {isSummaryPage ? "Summary" : `Result ${page + 1} of ${result.hazards.length}`}
              </span>
            </div>

            {/* Content Cards */}
            {isSummaryPage ? (
              // Summary / Safe Card
              <div className="flex-1 flex flex-col justify-center items-center bg-green-50 border-4 border-green-600 rounded-3xl p-8 shadow-md text-center">
                <span className="text-7xl mb-6">✅</span>
                <h2 className="text-4xl font-bold text-green-800 mb-4">Summary</h2>
                <p className="text-2xl font-medium text-black leading-relaxed">
                  {result.hazards.length === 0 
                    ? "All Clear. This space looks safe." 
                    : `Found ${result.hazards.length} items to be aware of.`}
                </p>
                <p className="text-xl text-gray-700 mt-6 leading-relaxed border-t-2 border-green-200 pt-6">
                  {result.summary}
                </p>
              </div>
            ) : (
              // Hazard Card
              currentItem && (
                <div 
                  className="flex-1 flex flex-col bg-white rounded-3xl shadow-lg border-4 overflow-hidden"
                  style={{ borderColor: getSeverityColor(currentItem.severity) }}
                >
                  <div 
                    className="p-4 text-white text-center text-2xl font-bold uppercase tracking-wider flex justify-between items-center"
                    style={{ backgroundColor: getSeverityColor(currentItem.severity) }}
                  >
                    <span>⚠️ {currentItem.severity}</span>
                    <span className="text-sm bg-white/20 px-3 py-1 rounded-full">RISK</span>
                  </div>
                  
                  <div className="p-8 flex-1 flex flex-col justify-between">
                    <div>
                      <h2 className="text-4xl font-bold text-black mb-6 leading-tight">
                        {currentItem.name}
                      </h2>
                      <p className="text-2xl font-medium text-gray-800 mb-8 leading-relaxed">
                        {currentItem.description}
                      </p>
                    </div>
                    
                    <div className="bg-gray-100 p-6 rounded-xl border-l-8 border-gray-600">
                      <p className="text-lg font-bold text-gray-500 uppercase mb-2">Suggestion</p>
                      <p className="text-2xl font-bold text-black">
                        {currentItem.suggestion}
                      </p>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* Navigation Buttons */}
            <div className="flex space-x-4 mt-6 h-20">
              <button
                onClick={() => {
                  const text = isSummaryPage 
                    ? result.summary 
                    : `${currentItem?.name}. ${currentItem?.description}. ${currentItem?.suggestion}`;
                  speak(text);
                }}
                className="flex-1 bg-white border-4 border-blue-600 text-blue-800 rounded-2xl text-2xl font-bold flex items-center justify-center active:bg-blue-50"
              >
                🔊 HEAR
              </button>
              
              {!isSummaryPage ? (
                <button
                  onClick={() => setPage(p => p + 1)}
                  className="flex-1 bg-blue-700 text-white rounded-2xl text-2xl font-bold flex items-center justify-center active:bg-blue-800 shadow-md"
                >
                  NEXT →
                </button>
              ) : (
                <button
                  onClick={() => setView('CAMERA')}
                  className="flex-1 bg-green-700 text-white rounded-2xl text-2xl font-bold flex items-center justify-center active:bg-green-800 shadow-md"
                >
                  NEW PHOTO
                </button>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ElderMode;