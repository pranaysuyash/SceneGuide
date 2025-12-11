import React, { useRef, useState, useEffect, useCallback } from 'react';
import Camera from './Camera';
import { CameraHandle, AnalysisResult, HazardSeverity } from '../types';
import { analyzeScene } from '../services/geminiService';
import { speak, stopSpeech } from '../services/ttsService';
import { COLORS } from '../constants';

interface BlindModeProps {
  onExit: () => void;
}

const BlindMode: React.FC<BlindModeProps> = ({ onExit }) => {
  const cameraRef = useRef<CameraHandle>(null);
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [status, setStatus] = useState<'IDLE' | 'ANALYZING' | 'LIVE_SCANNING'>('IDLE');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  
  // Ref to track if we should continue the recursive loop
  const shouldLoopRef = useRef(false);
  // Ref to track last spoken summary to avoid repetition
  const lastSpokenRef = useRef("");

  // Initial welcome
  useEffect(() => {
    speak("Scene Guide Ready. Double tap for Auto Guide.", 'normal');
    return () => {
      shouldLoopRef.current = false;
      stopSpeech();
    };
  }, []);

  // The Core Safety Loop
  const safetyLoop = async () => {
    if (!shouldLoopRef.current) return;

    // Capture
    const image = cameraRef.current?.capture();
    if (image) {
      try {
        const analysis = await analyzeScene(image);
        setResult(analysis);
        handleVoiceFeedback(analysis, true);
      } catch (e) {
        console.error("Loop error", e);
      }
    }

    // Schedule next iteration ONLY if still in live mode
    if (shouldLoopRef.current) {
      // 100ms delay to prevent CPU lock, but effectively "as fast as possible"
      setTimeout(safetyLoop, 100); 
    }
  };

  const performManualScan = async () => {
    stopSpeech();
    setStatus('ANALYZING');
    speak("Scanning.", 'high');
    
    const image = cameraRef.current?.capture();
    if (!image) {
      setStatus('IDLE');
      return;
    }

    try {
      const analysis = await analyzeScene(image);
      setResult(analysis);
      handleVoiceFeedback(analysis, false);
    } finally {
      setStatus('IDLE');
    }
  };

  const handleVoiceFeedback = (analysis: AnalysisResult, isLive: boolean) => {
    const highHazards = analysis.hazards.filter(h => h.severity === HazardSeverity.HIGH);
    
    // IMMEDIATE DANGER INTERRUPT
    if (highHazards.length > 0) {
      const hazard = highHazards[0];
      const message = `STOP. ${hazard.name} ${hazard.location}.`;
      
      // Always speak danger, even if repeated
      speak(message, 'high');
      lastSpokenRef.current = message;
      return;
    }

    // If no immediate danger, be smart about what we say
    if (isLive) {
      // Don't repeat "Path Clear" 50 times
      if (analysis.summary !== lastSpokenRef.current) {
        speak(analysis.summary, 'normal');
        lastSpokenRef.current = analysis.summary;
      }
    } else {
      // Manual mode: Give full detail
      let msg = analysis.summary;
      if (analysis.hazards.length > 0) {
        msg += ` Detected: ${analysis.hazards[0].name} ${analysis.hazards[0].location}.`;
      }
      speak(msg, 'normal');
    }
  };

  const toggleLiveMode = useCallback(() => {
    if (isLiveMode) {
      // STOP
      shouldLoopRef.current = false;
      setIsLiveMode(false);
      setStatus('IDLE');
      setResult(null);
      stopSpeech();
      speak("Manual Mode.", 'normal');
    } else {
      // START
      shouldLoopRef.current = true;
      setIsLiveMode(true);
      setStatus('LIVE_SCANNING');
      speak("Auto Guide Active.", 'normal');
      safetyLoop();
    }
  }, [isLiveMode]);

  // Gestures
  const lastTapRef = useRef<number>(0);
  const handleTouch = () => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 300;
    
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      toggleLiveMode();
    } else {
      if (!isLiveMode) {
         // Debounce single tap
         setTimeout(() => {
            if (Date.now() - lastTapRef.current > DOUBLE_TAP_DELAY) {
                performManualScan();
            }
         }, DOUBLE_TAP_DELAY);
      }
    }
    lastTapRef.current = now;
  };

  const handleExit = (e: React.MouseEvent) => {
    e.stopPropagation();
    shouldLoopRef.current = false;
    stopSpeech();
    onExit();
  };

  // Helper to draw bounding boxes
  const renderBoundingBoxes = () => {
    if (!result || !result.hazards) return null;

    return result.hazards.map((hazard, idx) => {
      if (!hazard.box_2d) return null;
      
      const [ymin, xmin, ymax, xmax] = hazard.box_2d;
      
      // Convert 0-1000 scale to percentages
      const top = ymin / 10;
      const left = xmin / 10;
      const height = (ymax - ymin) / 10;
      const width = (xmax - xmin) / 10;

      const color = COLORS.SEVERITY[hazard.severity] || 'white';

      return (
        <div 
          key={idx}
          className="absolute border-4"
          style={{
            top: `${top}%`,
            left: `${left}%`,
            height: `${height}%`,
            width: `${width}%`,
            borderColor: color,
            boxShadow: `0 0 10px ${color}`
          }}
        >
          {/* Label for Low Vision users */}
          <span 
            className="absolute -top-10 left-0 text-white font-bold px-2 py-1 text-lg"
            style={{ backgroundColor: color }}
          >
            {hazard.name}
          </span>
        </div>
      );
    });
  };

  return (
    <div 
      className="relative w-full h-screen flex flex-col touch-manipulation overflow-hidden"
      style={{ backgroundColor: COLORS.BLIND.BG }}
      onClick={handleTouch}
    >
      {/* Camera Feed with Overlay */}
      <div className="absolute inset-0 z-0">
        <Camera ref={cameraRef} className="w-full h-full opacity-50" />
        {/* Bounding Box Layer */}
        <div className="absolute inset-0 pointer-events-none">
           {renderBoundingBoxes()}
        </div>
      </div>

      {/* UI Overlay */}
      <div className="flex-1 flex flex-col items-center justify-center z-10 p-6 pointer-events-none relative">
        
        {/* Status Text (Huge for low vision) */}
        {isLiveMode ? (
           <div className="absolute top-20 text-center">
             <div className="animate-pulse w-8 h-8 bg-green-500 rounded-full mx-auto mb-2"></div>
             <h2 className="text-4xl font-black text-green-400 uppercase drop-shadow-md">AUTO GUIDE</h2>
           </div>
        ) : (
           <div className="absolute top-20 text-center">
             <h2 className="text-4xl font-black text-white uppercase drop-shadow-md">MANUAL</h2>
           </div>
        )}

        {/* Dynamic Warning Text */}
        {result && (
           <div className="mt-32 text-center bg-black/60 p-6 rounded-3xl backdrop-blur-md border border-white/20">
              <p className="text-4xl font-bold text-white leading-tight">
                {result.summary}
              </p>
              {result.hazards.length > 0 && (
                <div className="mt-4 pt-4 border-t border-white/30">
                   <p className="text-2xl text-yellow-400">
                     {result.hazards[0].name} ({result.hazards[0].location})
                   </p>
                </div>
              )}
           </div>
        )}

        {status === 'ANALYZING' && (
           <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-50">
             <p className="text-5xl font-bold text-blue-400 animate-pulse">ANALYZING...</p>
           </div>
        )}
      </div>

      {/* Exit Button */}
      <button 
        onClick={handleExit}
        className="absolute top-4 right-4 p-6 z-50 pointer-events-auto"
        aria-label="Exit Application"
      >
        <div className="w-16 h-16 rounded-full bg-red-900 border-2 border-white flex items-center justify-center shadow-lg">
          <span className="text-2xl text-white font-bold">✕</span>
        </div>
      </button>

      {/* Instructions Footer */}
      <div className="absolute bottom-10 w-full text-center pointer-events-none opacity-80">
        <p className="text-xl text-white font-bold drop-shadow-md bg-black/40 inline-block px-4 py-2 rounded-lg">
          TAP: SCAN • DOUBLE-TAP: AUTO
        </p>
      </div>
    </div>
  );
};

export default BlindMode;