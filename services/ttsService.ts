export const speak = (text: string, priority: 'high' | 'normal' = 'normal') => {
  if (!window.speechSynthesis) return;

  // In 'high' priority (e.g., STOP hazards), cancel everything immediately.
  // In 'normal' priority, we also cancel to prevent queue backlog during auto-mode.
  // This ensures the user always hears the *latest* relevant info, not stale info.
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  
  // Voice selection logic
  const voices = window.speechSynthesis.getVoices();
  const preferredVoice = voices.find(v => v.lang.includes('en') && v.name.includes('Female')) || 
                         voices.find(v => v.lang.includes('en'));
  
  if (preferredVoice) {
    utterance.voice = preferredVoice;
  }

  // Accessibility settings
  utterance.rate = 1.0; // Slightly faster for live mode updates
  utterance.pitch = 1.0;
  
  window.speechSynthesis.speak(utterance);
};

export const stopSpeech = () => {
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
};