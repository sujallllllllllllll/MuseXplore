import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis';
import { useEffect } from 'react';
import { useAICommand } from '../modules/ai/hooks/useAICommand.js';
import { AI_COMMAND } from '../modules/ai/core/constants.js';
import { trackAnalyticsEvent } from '../services/api';

/* Animated waveform shown while audio is playing */
function Waveform() {
  return (
    <div className="flex items-end gap-[3px] h-6" aria-hidden="true">
      {[1,2,3,4,5].map(n => (
        <div
          key={n}
          className={`w-[3px] rounded-full bg-white wave-bar-${n}`}
          style={{ height: '6px' }}
        />
      ))}
    </div>
  );
}

export default function AudioPlayer({ text, lang, autoPlay = false }) {
  const { isPlaying, isPaused, togglePlayPause, stop } = useSpeechSynthesis();

  // Subscribe directly to AI Play/Pause commands
  useAICommand(AI_COMMAND.PLAY_AUDIO, () => {
    const isActive = isPlaying && !isPaused;
    if (!isActive) {
      togglePlayPause(text, lang);
    }
  }, [text, lang, isPlaying, isPaused]);

  useAICommand(AI_COMMAND.PAUSE_AUDIO, () => {
    const isActive = isPlaying && !isPaused;
    if (isActive) {
      togglePlayPause(text, lang);
    }
  }, [text, lang, isPlaying, isPaused]);

  // Stop audio when language changes
  useEffect(() => {
    stop();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  // Auto-play on load when enabled
  useEffect(() => {
    if (autoPlay && text) {
      const timer = setTimeout(() => togglePlayPause(text, lang), 600);
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, text, lang]);

  const isActive = isPlaying && !isPaused;

  return (
    <div className="glass-dark rounded-2xl overflow-hidden shadow-2xl border border-white/10">
      {/* Top label bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-white/5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-black tracking-[0.12em] uppercase text-white/60">
            🎧 Audio Guide
          </span>
        </div>
        {isActive && (
          <span className="text-[10px] font-bold text-accent-400 tracking-wider uppercase flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-accent-400 animate-pulse" />
            Live
          </span>
        )}
      </div>

      {/* Main control row */}
      <div className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5">
        {/* Play/Pause button */}
        <button
          onClick={() => {
            if (!isActive && !isPaused) {
              trackAnalyticsEvent('tts_play', { lang, source: 'audio_player' });
            }
            togglePlayPause(text, lang);
          }}
          className={`relative flex-shrink-0 w-14 h-14 sm:w-16 sm:h-16 rounded-full font-bold text-lg sm:text-xl
            transition-all duration-300 transform active:scale-90 flex items-center justify-center
            ${isActive
              ? 'bg-primary-500 text-white shadow-glow shadow-primary-500/50 scale-105'
              : 'bg-white/20 text-white hover:bg-white/30 hover:scale-105'
            }`}
          aria-label={isActive ? 'Pause Audio' : isPaused ? 'Resume Audio' : 'Play Audio'}
        >
          {/* Pulse ring when playing */}
          {isActive && (
            <>
              <span className="absolute inset-0 rounded-full bg-primary-400 opacity-40"
                style={{ animation: 'pulse-ring 1.5s cubic-bezier(0.215,0.61,0.355,1) infinite' }} />
              <span className="absolute inset-0 rounded-full bg-primary-500 opacity-20"
                style={{ animation: 'pulse-ring 2s cubic-bezier(0.215,0.61,0.355,1) infinite 0.3s' }} />
            </>
          )}
          <span className="relative z-10 text-2xl">
            {isActive ? '⏸' : isPaused ? '▶' : '▶'}
          </span>
        </button>

        {/* Status area */}
        <div className="flex-1 min-w-0">
          {isActive ? (
            <div className="flex items-center gap-3">
              <Waveform />
              <span className="text-sm font-bold text-white">Playing audio guide...</span>
            </div>
          ) : isPaused ? (
            <span className="text-sm font-semibold text-white/70">Paused — tap to resume</span>
          ) : (
            <div>
              <p className="text-sm font-bold text-white mb-0.5">Listen to Audio Guide</p>
              <p className="text-xs text-white/50">Tap play to begin narration</p>
            </div>
          )}
        </div>

        {/* Stop button */}
        {(isPlaying || isPaused) && (
          <button
            onClick={stop}
            className="flex-shrink-0 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 text-white/60
              hover:bg-red-500/30 hover:text-red-300 hover:scale-105
              transition-all duration-200 flex items-center justify-center text-xl active:scale-90"
            aria-label="Stop audio"
          >
            ⏹
          </button>
        )}
      </div>
    </div>
  );
}
