import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * Custom hook for browser SpeechSynthesis API.
 * Supports play/pause/stop and language switching.
 */
export function useSpeechSynthesis() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const utteranceRef = useRef(null);

  // Clean up on unmount and ensure voices are loaded
  useEffect(() => {
    // Force browser to load voices in background
    window.speechSynthesis.getVoices();
    
    // Some browsers need this event to populate the voices array
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }

    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = useCallback((text, lang = 'en') => {
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    if (!text) return;

    const langMap = { en: 'en-US', hi: 'hi-IN', mr: 'mr-IN' };
    const targetLang = langMap[lang] || lang;
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLang;
    utterance.rate = 0.9;
    utterance.pitch = 1;

    // Try to find a voice that matches the language
    const voices = window.speechSynthesis.getVoices();
    
    // 1. Try to find an exact match for targetLang (e.g. 'hi-IN')
    let matchingVoice = voices.find(voice => voice.lang === targetLang || voice.lang.replace('_', '-') === targetLang);
    
    // 2. Try to find a voice that starts with the lang code (e.g. 'hi')
    if (!matchingVoice) {
      matchingVoice = voices.find(voice => voice.lang.startsWith(lang) || voice.lang.startsWith(targetLang));
    }
    
    // 3. Fallback to Google-specific voices if available
    if (!matchingVoice && lang === 'hi') matchingVoice = voices.find(v => v.name.includes('Hindi'));
    if (!matchingVoice && lang === 'mr') matchingVoice = voices.find(v => v.name.includes('Marathi'));
    
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    } else {
      // Fallback: Use default voice but keep the language code
      console.warn(`No voice found for ${targetLang}, using default voice`);
    }

    utterance.onstart = () => {
      if (utteranceRef.current === utterance) {
        setIsPlaying(true);
        setIsPaused(false);
      }
    };
    utterance.onend = () => {
      if (utteranceRef.current === utterance) {
        setIsPlaying(false);
        setIsPaused(false);
      }
    };
    utterance.onpause = () => {
      if (utteranceRef.current === utterance) {
        setIsPaused(true);
      }
    };
    utterance.onresume = () => {
      if (utteranceRef.current === utterance) {
        setIsPaused(false);
      }
    };
    utterance.onerror = (event) => {
      console.error('Speech synthesis error:', event);
      if (utteranceRef.current === utterance) {
        setIsPlaying(false);
        setIsPaused(false);
      }
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  }, []);

  const pause = useCallback(() => {
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, []);

  const resume = useCallback(() => {
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, []);

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    setIsPaused(false);
  }, []);

  const togglePlayPause = useCallback(
    (text, lang) => {
      if (isPlaying && !isPaused) {
        pause();
      } else if (isPaused) {
        resume();
      } else {
        speak(text, lang);
      }
    },
    [isPlaying, isPaused, speak, pause, resume]
  );

  return { isPlaying, isPaused, speak, pause, resume, stop, togglePlayPause };
}
