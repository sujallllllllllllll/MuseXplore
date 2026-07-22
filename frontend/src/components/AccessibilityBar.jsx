import { useAccessibility } from '../context/AccessibilityContext';

export default function AccessibilityBar() {
  const { fontSize, cycleFontSize, darkMode, toggleDarkMode, autoPlayAudio, toggleAutoPlay } =
    useAccessibility();

  const btnBase = `flex items-center justify-center
    w-9 h-9 rounded-lg text-gray-500 dark:text-slate-400
    hover:text-gray-900 dark:hover:text-white
    hover:bg-gray-100 dark:hover:bg-slate-700/50
    transition-all duration-200 active:scale-90`;

  return (
    <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-slate-900/60 p-1 rounded-xl border border-gray-200/60 dark:border-slate-800 shadow-sm backdrop-blur-md">

      {/* Font size group */}
      <div className="flex items-center gap-0.5 bg-white dark:bg-slate-800 rounded-lg p-0.5 border border-gray-200/50 dark:border-slate-700/50">
        <button
          onClick={() => cycleFontSize('down')}
          disabled={fontSize === 'small'}
          className="text-[10px] font-black text-gray-500 dark:text-slate-400
            hover:text-gray-900 dark:hover:text-white disabled:opacity-20
            transition-all w-7 h-7 flex items-center justify-center rounded-md hover:bg-gray-100 dark:hover:bg-slate-700"
          aria-label="Decrease font size"
          title="Smaller text"
        >
          A−
        </button>

        <span className="w-px h-3.5 bg-gray-200 dark:bg-slate-700" />

        <button
          onClick={() => cycleFontSize('up')}
          disabled={fontSize === 'large'}
          className="text-xs font-black text-gray-500 dark:text-slate-400
            hover:text-gray-900 dark:hover:text-white disabled:opacity-20
            transition-all w-7 h-7 flex items-center justify-center rounded-md hover:bg-gray-100 dark:hover:bg-slate-700"
          aria-label="Increase font size"
          title="Larger text"
        >
          A+
        </button>
      </div>

      {/* Vertical separator */}
      <span className="w-px h-5 bg-gray-200 dark:bg-slate-800" />

      {/* Auto-play toggle */}
      <button
        onClick={toggleAutoPlay}
        title={autoPlayAudio ? 'Auto-play ON' : 'Auto-play OFF'}
        aria-label={autoPlayAudio ? 'Disable auto-play' : 'Enable auto-play'}
        className={`${btnBase} relative ${
          autoPlayAudio ? 'text-primary-500 dark:text-primary-400' : ''
        }`}
      >
        {autoPlayAudio ? (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 opacity-60">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75L19.5 12m0 0l2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6L4.5 9H1.5v6h3l5.25 3.75V3.75L4.5 9z" />
          </svg>
        )}
        {autoPlayAudio && (
          <span className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-primary-500 animate-pulse" />
        )}
      </button>

      {/* Dark mode toggle */}
      <button
        onClick={toggleDarkMode}
        title={darkMode ? 'Light mode' : 'Dark mode'}
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        className={btnBase}
      >
        {darkMode ? (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4.5 h-4.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m0 13.5V21M5.197 5.197l1.591 1.591m10.424 10.424l1.591 1.591M3 12h2.25m13.5 0H21M5.197 19.803l1.591-1.591m10.424-10.424l1.591-1.591M12 7.5a4.5 4.5 0 100 9 4.5 4.5 0 000-9z" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
          </svg>
        )}
      </button>

    </div>
  );
}

