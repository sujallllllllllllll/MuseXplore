/* eslint-disable react-refresh/only-export-components */
/**
 * VisionContext — Unified AI Vision State Manager
 *
 * Responsibilities:
 *  - Manage vision mode state (none | gesture | sign_language)
 *  - Orchestrate camera start/stop lifecycle
 *  - Run the throttled MediaPipe inference loop
 *  - Route landmarks to the correct engine based on active mode
 *  - Dispatch detected commands through CommandDispatcher
 *  - Track last detected gesture/sign for UI feedback
 *  - Completely tear down all resources when disabled
 *
 * The existing QR Scanner, Audio Player, and Accessibility system
 * are NOT imported or touched here.
 */

import {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
} from 'react';

import { VISION_MODE, GESTURE, GESTURE_COMMAND_MAP, INFERENCE_INTERVAL_MS, GESTURE_STABILITY_FRAMES } from './core/constants.js';
import { startCameraStream, stopCameraStream } from './core/CameraService.js';
import { initMediaPipe, detectLandmarks, destroyMediaPipe, isMediaPipeReady } from './core/MediaPipeService.js';
import { dispatch, resetCooldowns } from './core/CommandDispatcher.js';
import { classifyGestureDetailed, resetGestureEngine } from './engines/gesture/GestureEngine.js';
import { classifySignDetailed, resetSignEngine, ISL_COMMAND_MAP, ISL_SIGN } from './engines/sign-language/SignLanguageEngine.js';

// ─── Context ────────────────────────────────────────────────────────────────
const VisionContext = createContext(null);

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],     // Thumb
  [0, 5], [5, 6], [6, 7], [7, 8],     // Index
  [5, 9], [9, 10], [10, 11], [11, 12], // Middle
  [9, 13], [13, 14], [14, 15], [15, 16], // Ring
  [13, 17], [17, 18], [18, 19], [19, 20], // Pinky
  [0, 17] // Palm base connection
];

function drawHandLandmarks(canvas, video, landmarks) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const displayWidth = canvas.clientWidth || 320;
  const displayHeight = canvas.clientHeight || 240;
  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Draw camera video frame mirrored
  ctx.save();
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  ctx.restore();

  if (!landmarks || landmarks.length === 0) return;

  const lm = landmarks[0];

  // Draw connections (skeleton lines)
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#6366f1'; // Indigo-500
  ctx.lineCap = 'round';

  HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
    const pt1 = lm[startIdx];
    const pt2 = lm[endIdx];
    if (pt1 && pt2) {
      const x1 = (1 - pt1.x) * canvas.width;
      const y1 = pt1.y * canvas.height;
      const x2 = (1 - pt2.x) * canvas.width;
      const y2 = pt2.y * canvas.height;

      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  });

  // Draw joints (dots)
  lm.forEach((pt) => {
    const x = (1 - pt.x) * canvas.width;
    const y = pt.y * canvas.height;

    ctx.beginPath();
    ctx.arc(x, y, 5, 0, 2 * Math.PI);
    ctx.fillStyle = '#10b981'; // Emerald-500
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  });
}

// ─── Provider ───────────────────────────────────────────────────────────────
export function VisionProvider({ children }) {
  const [mode, setMode] = useState(VISION_MODE.NONE);
  const [cameraReady, setCameraReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);  // { code, message }
  const [detectedLabel, setDetectedLabel] = useState(null); // For UI toast
  const streamRef = useRef(null);
  const videoRef = useRef(null);     // hidden <video> element managed by provider
  const canvasRef = useRef(null);    // Shared canvas ref for PIP visualizer
  const rafRef = useRef(null);
  const lastInferenceAt = useRef(0);
  const lastGesture = useRef(GESTURE.NONE);
  const stabilityCountRef = useRef(0);
  const tickRef = useRef(null);
  const landmarksRef = useRef(null);
  const classificationRef = useRef(null);

  // ── Core: Stop everything ────────────────────────────────────────────────
  const stopAll = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    destroyMediaPipe();
    resetGestureEngine();
    resetSignEngine();
    resetCooldowns();
    setCameraReady(false);
    setDetectedLabel(null);
    setError(null);
    lastGesture.current = GESTURE.NONE;
    stabilityCountRef.current = 0;
    landmarksRef.current = null;
    classificationRef.current = null;
  }, []);

  // ── Core: Inference Loop ─────────────────────────────────────────────────
  const tick = useCallback(
    function runTick(activeMode) {
      const now = performance.now();

      // Throttle inference to INFERENCE_FPS
      if (now - lastInferenceAt.current >= INFERENCE_INTERVAL_MS) {
        lastInferenceAt.current = now;

        if (videoRef.current && isMediaPipeReady()) {
          const result = detectLandmarks(videoRef.current, now);

          // Draw frame and skeleton if PIP visualizer canvas is active
          if (canvasRef.current) {
            drawHandLandmarks(canvasRef.current, videoRef.current, result?.landmarks || []);
          }

          const lm = result?.landmarks?.[0] || null;
          landmarksRef.current = lm;

          if (lm) {

            if (activeMode === VISION_MODE.GESTURE) {
              const classification = classifyGestureDetailed(lm, result?.gestures?.[0] || []);
              const gesture = classification.label;
              classificationRef.current = classification;

              if (gesture !== GESTURE.NONE) {
                // Gesture stability: must be same gesture for N consecutive frames
                if (gesture === lastGesture.current) {
                  stabilityCountRef.current += 1;
                } else {
                  lastGesture.current = gesture;
                  stabilityCountRef.current = 1;
                }

                if (stabilityCountRef.current >= GESTURE_STABILITY_FRAMES) {
                  stabilityCountRef.current = 0;
                  const command = GESTURE_COMMAND_MAP[gesture];
                  if (command) {
                    setDetectedLabel(gesture);
                    dispatch(command, { gesture, confidence: classification.confidence, source: 'gesture' });
                    // Clear label after 1.5s
                    setTimeout(() => setDetectedLabel(null), 1500);
                  }
                }
              } else {
                lastGesture.current = GESTURE.NONE;
                stabilityCountRef.current = 0;
              }

            } else if (activeMode === VISION_MODE.SIGN_LANGUAGE) {
              const classification = classifySignDetailed(lm);
              const sign = classification.label;
              classificationRef.current = classification;

              if (sign !== ISL_SIGN.NONE) {
                if (sign === lastGesture.current) {
                  stabilityCountRef.current += 1;
                } else {
                  lastGesture.current = sign;
                  stabilityCountRef.current = 1;
                }

                if (stabilityCountRef.current >= GESTURE_STABILITY_FRAMES) {
                  stabilityCountRef.current = 0;
                  const command = ISL_COMMAND_MAP[sign];
                  if (command) {
                    setDetectedLabel(sign);
                    dispatch(command, { sign, confidence: classification.confidence, source: 'sign_language' });
                    setTimeout(() => setDetectedLabel(null), 1500);
                  }
                }
              } else {
                lastGesture.current = GESTURE.NONE;
                stabilityCountRef.current = 0;
              }
            }
          } else {
            classificationRef.current = null;
            resetGestureEngine();
            resetSignEngine();
            lastGesture.current = GESTURE.NONE;
            stabilityCountRef.current = 0;
          }
        }
      }

      // Continue loop only if still active
      rafRef.current = requestAnimationFrame(() => tickRef.current?.(activeMode));
    },
    [] // stable — activeMode passed as argument
  );

  useEffect(() => {
    tickRef.current = tick;
  }, [tick]);

  // ── Enable a Vision Mode ─────────────────────────────────────────────────
  const enableMode = useCallback(
    async (newMode) => {
      if (newMode === mode) return;  // Already in this mode

      stopAll(); // Clean up previous mode first
      setError(null);
      setLoading(true);
      setMode(newMode);

      if (newMode === VISION_MODE.NONE) {
        setLoading(false);
        return;
      }

      try {
        // 1. Start camera
        const stream = await startCameraStream();
        streamRef.current = stream;

        // 2. Attach stream to hidden video element
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        // 3. Initialize MediaPipe (lazy loaded)
        await initMediaPipe();

        setCameraReady(true);

        // 4. Start inference loop
        rafRef.current = requestAnimationFrame(() => tick(newMode));

      } catch (err) {
        stopAll();
        setMode(VISION_MODE.NONE);
        setError(err); // { code, message }
      } finally {
        setLoading(false);
      }
    },
    [mode, stopAll, tick]
  );

  const disableMode = useCallback(() => {
    stopAll();
    setMode(VISION_MODE.NONE);
  }, [stopAll]);

  // ── Cleanup on unmount ───────────────────────────────────────────────────
  useEffect(() => {
    return () => stopAll();
  }, [stopAll]);

  // ── Page Visibility API: pause loop when tab is hidden ───────────────────
  useEffect(() => {
    function handleVisibilityChange() {
      if (document.hidden && rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      } else if (!document.hidden && mode !== VISION_MODE.NONE && cameraReady) {
        rafRef.current = requestAnimationFrame(() => tick(mode));
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [mode, cameraReady, tick]);

  return (
    <VisionContext.Provider
      value={{
        mode,
        cameraReady,
        loading,
        error,
        detectedLabel,
        videoRef,
        canvasRef,       // Exposed so CameraPIP can bind to the rendering canvas
        landmarksRef,
        classificationRef,
        enableMode,
        disableMode,
        VISION_MODE,
      }}
    >
      {/* Hidden video element used by MediaPipe for frame capture */}
      <video
        ref={videoRef}
        muted
        playsInline
        style={{ position: 'absolute', width: 1, height: 1, opacity: 0, pointerEvents: 'none', top: -9999 }}
        aria-hidden="true"
      />
      {children}
    </VisionContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────
export function useVision() {
  const ctx = useContext(VisionContext);
  if (!ctx) throw new Error('useVision must be used inside VisionProvider');
  return ctx;
}
