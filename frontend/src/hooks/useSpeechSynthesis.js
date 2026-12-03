import { useState, useCallback, useRef, useEffect } from 'react';

/**
 * Custom hook for realistic human-friendly text-to-speech audio.
 * Streams Python Backend TTS (/api/tts) MP3 audio via HTML5 Audio element.
 * Provides fallback to browser SpeechSynthesis if offline.
 */
export function useSpeechSynthesis() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const audioRef = useRef(null);

  const stop = useCallback(() => {
    if (audioRef.current) {
      const audio = audioRef.current;
      audioRef.current = null;
      audio.pause();
      audio.currentTime = 0;
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
  }, []);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const speak = useCallback((text, lang = 'en') => {
    stop();

    if (!text) return;

    // Use a relative URL so it goes through the Vite HTTPS proxy (/api → http://localhost:8000).
    const backendUrl = `/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(text)}`;
    const audio = new Audio(backendUrl);

    audio.onplay = () => {
      setIsPlaying(true);
      setIsPaused(false);
    };

    audio.onended = () => {
      setIsPlaying(false);
      setIsPaused(false);
      audioRef.current = null;
    };

    audio.onerror = () => {
      // Ignore errors if audio was already stopped/cancelled
      if (!audioRef.current || audioRef.current !== audio) return;
      console.warn('Backend TTS failed, falling back to browser SpeechSynthesis');
      
      // Offline fallback: Use browser SpeechSynthesis
      if (window.speechSynthesis) {
        const langMap = { en: 'en-US', hi: 'hi-IN', mr: 'mr-IN' };
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = langMap[lang] || lang;
        utterance.onstart = () => { setIsPlaying(true); setIsPaused(false); };
        utterance.onend = () => { setIsPlaying(false); setIsPaused(false); };
        utterance.onerror = () => { setIsPlaying(false); setIsPaused(false); };
        window.speechSynthesis.speak(utterance);
      } else {
        setIsPlaying(false);
        setIsPaused(false);
      }
    };

    audioRef.current = audio;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch((e) => {
        // AbortError is normal when play() is interrupted by pause(), stop(), or exhibit navigation
        if (e.name === 'AbortError') {
          return;
        }
        console.warn('Audio play request failed:', e);
      });
    }
  }, [stop]);

  const pause = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPaused(true);
    } else if (window.speechSynthesis) {
      window.speechSynthesis.pause();
      setIsPaused(true);
    }
  }, []);

  const resume = useCallback(() => {
    if (audioRef.current) {
      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch((e) => {
          if (e.name === 'AbortError') return;
          console.warn('Audio resume failed:', e);
        });
      }
      setIsPaused(false);
    } else if (window.speechSynthesis) {
      window.speechSynthesis.resume();
      setIsPaused(false);
    }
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


