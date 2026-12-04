import { useState, useEffect, useRef } from 'react';
import { useVision } from '../VisionContext.jsx';
import AIHelpModal from './AIHelpModal.jsx';

const MODES = [
  {
    id: 'none',
    label: 'Touch',
    icon: '👆',
    desc: 'Standard touch input',
  },
  {
    id: 'gesture',
    label: 'Gesture',
    icon: '🖐️',
    desc: 'Control with hand gestures',
  },
  {
    id: 'sign_language',
    label: 'ISL',
    icon: '🤟',
    desc: 'Experimental; sign recognition has not been validated',
  },
];

export default function AITogglePanel() {
  const { mode, loading, error, enableMode, disableMode, VISION_MODE } = useVision();
  const [showHelp, setShowHelp] = useState(false);
  const prevModeRef = useRef(VISION_MODE.NONE);

  // Auto-show help ONLY when user manually switches to a new AI mode (one-shot)
  useEffect(() => {
    const wasNone = prevModeRef.current === VISION_MODE.NONE;
    prevModeRef.current = mode;

    // Only auto-popup if transitioning FROM 'none' TO an active mode
    if (wasNone && mode !== VISION_MODE.NONE) {
      setShowHelp(true);
    }
  }, [mode, VISION_MODE.NONE]);

  function handleSelect(modeId) {
    if (modeId === VISION_MODE.NONE) {
      disableMode();
    } else {
      enableMode(modeId);
    }
  }

  return (
    <>
      <div
        className="flex items-center gap-1 bg-gray-100/80 dark:bg-slate-800/80 backdrop-blur-md rounded-xl p-1 border border-gray-200/50 dark:border-slate-700/50"
        role="group"
        aria-label="AI Interaction Mode"
      >
        {MODES.map((m) => {
          const isActive = mode === m.id;
          return (
            <button
              key={m.id}
              onClick={() => handleSelect(m.id)}
              disabled={loading}
              title={m.desc}
              aria-pressed={isActive}
              aria-label={`${m.label} mode${isActive ? ' (active)' : ''}`}
              className={`
                relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold
                transition-all duration-200 select-none
                ${isActive
                  ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm border border-primary-200 dark:border-primary-800'
                  : 'text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200'
                }
                ${loading ? 'opacity-60 cursor-wait' : 'cursor-pointer'}
                disabled:opacity-60
              `}
            >
              <span className="text-sm" aria-hidden="true">{m.icon}</span>
              <span className="hidden sm:inline">{m.label}</span>

              {/* Loading spinner for active mode */}
              {loading && isActive && (
                <span className="w-2.5 h-2.5 rounded-full border-2 border-primary-400/40 border-t-primary-500 animate-spin ml-0.5" />
              )}

              {/* Active indicator dot */}
              {isActive && !loading && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              )}
            </button>
          );
        })}

        {/* Dynamic Help Button — displayed only when an AI mode is active */}
        {mode !== VISION_MODE.NONE && (
          <>
            <button
              onClick={() => setShowHelp(true)}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-200 dark:hover:bg-slate-700 text-xs font-black transition-colors"
              title="Show guide"
              aria-label="Show AI guide"
            >
              ❓
            </button>
          </>
        )}

        {/* Error badge */}
        {error && (
          <span
            className="ml-1 px-2 py-1 rounded-md bg-red-100 dark:bg-red-950 text-red-600 dark:text-red-400 text-[10px] font-bold"
            title={error.message}
          >
            ⚠️ Cam
          </span>
        )}
      </div>

      {/* Interactive Help Modal */}
      {showHelp && mode !== VISION_MODE.NONE && (
        <AIHelpModal mode={mode} onClose={() => setShowHelp(false)} />
      )}
    </>
  );
}
