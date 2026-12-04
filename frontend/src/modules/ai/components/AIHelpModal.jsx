/**
 * AIHelpModal — Interactive Gesture & ISL Sign Guide
 *
 * A premium instruction modal listing the supported gestures and ISL signs.
 * Helps visitors learn the system's contactless interaction commands.
 *
 * Uses React Portal to render outside the Header's CSS stacking context,
 * ensuring proper full-viewport centering.
 */

import { createPortal } from 'react-dom';

const GESTURE_ITEMS = [
  { emoji: '🖐️', name: 'Open Palm', action: 'Play Audio Guide', desc: 'Raise your hand with fingers fully spread' },
  { emoji: '✊', name: 'Closed Fist', action: 'Pause Audio Guide', desc: 'Curl all fingers and thumb tightly' },
  { emoji: '👍', name: 'Thumbs Up', action: 'Return Home', desc: 'Extend thumb upward with other fingers curled' },
  { emoji: '✌️', name: 'Victory Sign', action: 'Cycle Language', desc: 'Extend index and middle fingers in a V' },
  { emoji: '👉', name: 'Swipe Right', action: 'Next Exhibit', desc: 'Wave wrist from left to right horizontally' },
  { emoji: '👈', name: 'Swipe Left', action: 'Previous Exhibit', desc: 'Wave wrist from right to left horizontally' },
];

const ISL_ITEMS = [
  { emoji: '☝️', name: 'Point', action: 'Cycle Language', desc: 'Extend index finger upward' },
  { emoji: '✋', name: 'Stop', action: 'Pause Audio Guide', desc: 'Show open palm facing the camera' },
  { emoji: '👍', name: 'Thumbs Up', action: 'Return Home', desc: 'Extend thumb upward' },
  { emoji: '👋', name: 'Wave', action: 'Next Exhibit', desc: 'Wave open hand horizontally' },
];

export default function AIHelpModal({ mode, onClose }) {
  const isGesture = mode === 'gesture';
  const items = isGesture ? GESTURE_ITEMS : ISL_ITEMS;

  // Close on Escape key
  const handleKeyDown = (e) => {
    if (e.key === 'Escape') onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label="AI Interaction Guide"
      onClick={onClose}
      onKeyDown={handleKeyDown}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — pinned */}
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 p-5 pb-4 flex-shrink-0">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-gray-900 dark:text-white">
              {isGesture ? '🖐️ Gesture Guide' : '🤟 ISL Sign Guide'}
            </h2>
            <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">
              Hold your hand 1–2 feet from the front camera.
            </p>
            {!isGesture && (
              <p className="mt-2 max-w-sm text-[11px] leading-4 text-amber-700 dark:text-amber-300">
                The bundled classifier has no verified ISL dataset, so sign recognition may be unreliable.
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 hover:bg-gray-200 dark:hover:bg-slate-700 flex items-center justify-center font-bold text-sm transition-all flex-shrink-0"
            aria-label="Close guide"
          >
            ✕
          </button>
        </div>

        {/* Scrollable gesture list */}
        <div className="flex-1 overflow-y-auto px-5 py-3 flex flex-col gap-2.5">
          {items.map((item, i) => (
            <div
              key={i}
              className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800"
            >
              <span className="text-2xl flex-shrink-0 w-10 h-10 flex items-center justify-center bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-gray-100 dark:border-slate-700/50">
                {item.emoji}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-sm text-gray-900 dark:text-white">{item.name}</p>
                  <span className="text-[9px] font-black tracking-wider uppercase text-primary-600 dark:text-primary-400 bg-primary-100/50 dark:bg-primary-950/40 px-2 py-0.5 rounded-md flex-shrink-0">
                    {item.action}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Button — pinned at bottom */}
        <div className="p-5 pt-3 flex-shrink-0 border-t border-gray-100 dark:border-slate-800">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-primary-500 text-white font-bold hover:bg-primary-600 transition-all shadow-md active:scale-95 text-sm"
          >
            Got It, Let's Try!
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}


