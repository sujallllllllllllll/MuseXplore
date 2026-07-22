/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect } from 'react';

const AccessibilityContext = createContext();

const FONT_SIZES = ['small', 'medium', 'large'];

export function AccessibilityProvider({ children }) {
  const [fontSize, setFontSize] = useState(() => {
    return localStorage.getItem('acc-fontsize') || 'medium';
  });

  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('acc-darkmode');
    if (saved !== null) return saved === 'true';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  const [autoPlayAudio, setAutoPlayAudio] = useState(() => {
    return localStorage.getItem('acc-autoplay') === 'true';
  });

  // Sync font-size to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-fontsize', fontSize);
    localStorage.setItem('acc-fontsize', fontSize);
  }, [fontSize]);

  // Sync dark mode
  useEffect(() => {
    localStorage.setItem('acc-darkmode', String(darkMode));
  }, [darkMode]);

  // Sync auto-play
  useEffect(() => {
    localStorage.setItem('acc-autoplay', String(autoPlayAudio));
  }, [autoPlayAudio]);

  const cycleFontSize = (direction) => {
    const idx = FONT_SIZES.indexOf(fontSize);
    if (direction === 'up' && idx < FONT_SIZES.length - 1) {
      setFontSize(FONT_SIZES[idx + 1]);
    } else if (direction === 'down' && idx > 0) {
      setFontSize(FONT_SIZES[idx - 1]);
    }
  };

  return (
    <AccessibilityContext.Provider
      value={{
        fontSize,
        setFontSize,
        cycleFontSize,
        darkMode,
        setDarkMode,
        toggleDarkMode: () => setDarkMode((d) => !d),
        autoPlayAudio,
        setAutoPlayAudio,
        toggleAutoPlay: () => setAutoPlayAudio((a) => !a),
        FONT_SIZES,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider');
  return ctx;
}
