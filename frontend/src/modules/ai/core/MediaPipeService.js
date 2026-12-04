/**
 * MediaPipeService — Singleton GestureRecognizer Loader
 *
 * Responsibilities:
 *  - Lazily import @mediapipe/tasks-vision ONLY when AI mode is enabled
 *  - Initialize a singleton GestureRecognizer instance shared by all engines
 *  - Detect hand landmarks and pretrained canned gestures from each video frame
 *  - Tear down cleanly to free WASM memory
 *
 * LAZY LOADING: This module is not imported at app startup.
 * It is dynamically imported only when the user enables Gesture or Sign Language mode.
 * This keeps the initial bundle size zero-impact.
 */

import {
  MEDIAPIPE_WASM_PATH,
  GESTURE_RECOGNIZER_MODEL_URL,
  GESTURE_MIN_CONFIDENCE,
  MAX_HANDS,
} from './constants.js';

/** @type {import('@mediapipe/tasks-vision').GestureRecognizer | null} */
let gestureRecognizer = null;
let isInitializing = false;

/**
 * Initializes the GestureRecognizer singleton.
 * Safe to call multiple times — will only initialize once.
 * @returns {Promise<void>}
 */
export async function initMediaPipe() {
  if (gestureRecognizer) return;
  if (isInitializing) {
    // Wait for the existing initialization to complete
    await new Promise((resolve) => {
      const interval = setInterval(() => {
        if (!isInitializing) { clearInterval(interval); resolve(); }
      }, 100);
    });
    return;
  }

  isInitializing = true;
  try {
    // Dynamic import — WASM is only loaded when this function is called
    const { GestureRecognizer, FilesetResolver } = await import('@mediapipe/tasks-vision');

    const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_PATH);

    gestureRecognizer = await GestureRecognizer.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: GESTURE_RECOGNIZER_MODEL_URL,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: MAX_HANDS,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.6,
      minTrackingConfidence: 0.5,
      cannedGesturesClassifierOptions: {
        scoreThreshold: GESTURE_MIN_CONFIDENCE,
      },
    });
  } finally {
    isInitializing = false;
  }
}

/**
 * Detects hand landmarks and gestures from a single video frame.
 * Must call initMediaPipe() before this.
 *
 * @param {HTMLVideoElement} videoElement
 * @param {number} timestampMs - Current timestamp in milliseconds
 * @returns {import('@mediapipe/tasks-vision').GestureRecognizerResult | null}
 */
export function detectLandmarks(videoElement, timestampMs) {
  if (!gestureRecognizer) return null;
  if (videoElement.readyState < 2) return null; // Video not ready

  try {
    return gestureRecognizer.recognizeForVideo(videoElement, timestampMs);
  } catch {
    return null;
  }
}

/**
 * Releases the GestureRecognizer and frees WASM memory.
 * Call this when the user disables AI mode.
 */
export function destroyMediaPipe() {
  if (gestureRecognizer) {
    gestureRecognizer.close();
    gestureRecognizer = null;
  }
}

/**
 * Returns true if the MediaPipe instance is ready for inference.
 * @returns {boolean}
 */
export function isMediaPipeReady() {
  return gestureRecognizer !== null;
}
