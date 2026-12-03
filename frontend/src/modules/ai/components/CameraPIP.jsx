/**
 * CameraPIP — Floating Picture-in-Picture AI Camera Preview
 *
 * Renders a small floating card at the bottom-right corner when AI Vision mode
 * is enabled. Shows the live camera frame mirrored, with hand landmarks
 * overlaid on top.
 *
 * Minimizable and highly responsive, built to look premium with glassmorphism.
 */

import { useState } from 'react';
import { useVision } from '../VisionContext.jsx';

export default function CameraPIP() {
  const { mode, cameraReady, canvasRef, VISION_MODE } = useVision();
  const [minimized, setMinimized] = useState(false);

  // Do not render anything if AI mode is disabled or camera is not ready
  if (mode === VISION_MODE.NONE || !cameraReady) return null;

  return (
    <div
      className={`
        fixed bottom-6 right-6 z-[150]
        transition-all duration-300 ease-in-out
        ${minimized ? 'w-14 h-14 rounded-full' : 'w-64 h-48 rounded-2xl'}
        bg-black/40 backdrop-blur-xl border border-white/10
        shadow-2xl shadow-black/50 overflow-hidden
      `}
      role="region"
      aria-label="AI Camera Preview"
    >
      {/* Header controls (Visible only when not minimized) */}
      {!minimized && (
        <div className="absolute top-2 left-2 right-2 z-10 flex items-center justify-between">
          {/* Active status indicator dot */}
          <div className="flex items-center gap-1.5 bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            <span className="text-[9px] font-black text-white/90 tracking-widest uppercase">
              {mode === VISION_MODE.GESTURE ? 'Gesture Active' : 'ISL Active'}
            </span>
          </div>

          {/* Minimize button */}
          <button
            onClick={() => setMinimized(true)}
            className="w-6 h-6 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 border border-white/10 text-xs transition-colors"
            title="Minimize preview"
          >
            ➖
          </button>
        </div>
      )}

      {/* Minimized button/dot */}
      {minimized && (
        <button
          onClick={() => setMinimized(false)}
          className="w-full h-full flex flex-col items-center justify-center bg-primary-600 hover:bg-primary-500 text-white rounded-full transition-colors relative"
          title="Restore camera preview"
        >
          <span className="text-lg">📷</span>
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-green-400 border border-white animate-pulse" />
        </button>
      )}

      {/* Rendering Canvas (Renders frame & joints directly) */}
      <canvas
        ref={canvasRef}
        className={`
          w-full h-full object-cover transition-opacity duration-300
          ${minimized ? 'opacity-0 pointer-events-none' : 'opacity-100'}
        `}
        style={{ transform: 'scaleX(1)' }} // HandLandmarks are already mirrored in coordinate space
      />
    </div>
  );
}
