/**
 * GestureToast — Detected Gesture/Sign Feedback Notification
 *
 * Shows a floating, auto-dismissing notification when a gesture
 * or ISL sign is recognized. This gives visitors instant confirmation
 * that their input was received.
 *
 * Matches the MuseXplore premium dark glass aesthetic.
 */

import { useVision } from '../VisionContext.jsx';
import { AI_COMMAND, GESTURE, GESTURE_COMMAND_MAP } from '../core/constants.js';
import { ISL_SIGN, ISL_COMMAND_MAP } from '../engines/sign-language/SignLanguageEngine.js';

// Human-readable labels for the toasts
const LABEL_MAP = {
  // Gestures
  [GESTURE.OPEN_PALM]: { emoji: '🖐️', text: 'Open Palm', action: '▶ Play Audio' },
  [GESTURE.CLOSED_FIST]: { emoji: '✊', text: 'Closed Fist', action: '⏸ Pause Audio' },
  [GESTURE.THUMBS_UP]: { emoji: '👍', text: 'Thumbs Up', action: '🏠 Go Home' },
  [GESTURE.VICTORY]: { emoji: '✌️', text: 'Victory Sign', action: '🌐 Language' },
  [GESTURE.SWIPE_RIGHT]: { emoji: '👉', text: 'Swipe Right', action: '→ Next Exhibit' },
  [GESTURE.SWIPE_LEFT]: { emoji: '👈', text: 'Swipe Left', action: '← Prev Exhibit' },
  // ISL Signs
  [ISL_SIGN.POINT]: { emoji: '☝️', text: 'ISL: Point', action: '🌐 Language' },
  [ISL_SIGN.STOP]: { emoji: '✋', text: 'ISL: Stop', action: '⏸ Pause Audio' },
  [ISL_SIGN.THUMBS_UP]: { emoji: '👍', text: 'ISL: Thumbs Up', action: '🏠 Go Home' },
  [ISL_SIGN.WAVE]: { emoji: '👋', text: 'ISL: Wave', action: '→ Next Exhibit' },
};

export default function GestureToast() {
  const { detectedLabel, mode, VISION_MODE } = useVision();

  if (!detectedLabel || mode === VISION_MODE.NONE) return null;

  const info = LABEL_MAP[detectedLabel];
  if (!info) return null;

  return (
    <div
      className="fixed top-20 left-1/2 -translate-x-1/2 z-[300] pointer-events-none"
      role="status"
      aria-live="polite"
      aria-label={`Gesture detected: ${info.text}`}
    >
      <div className="flex items-center gap-3 px-5 py-3 rounded-2xl
        bg-black/80 backdrop-blur-xl border border-white/10
        shadow-2xl shadow-black/60
        animate-fade-in
      ">
        <span className="text-3xl" aria-hidden="true">{info.emoji}</span>
        <div>
          <p className="text-white text-sm font-black leading-none">{info.text}</p>
          <p className="text-white/60 text-xs font-semibold mt-0.5">{info.action}</p>
        </div>
        {/* Green "confirmed" dot */}
        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse flex-shrink-0 ml-1" />
      </div>
    </div>
  );
}
