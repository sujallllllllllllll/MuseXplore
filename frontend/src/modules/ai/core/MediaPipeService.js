/**
 * MediaPipeService — Singleton HandLandmarker Loader
 *
 * Responsibilities:
 *  - Lazily import @mediapipe/tasks-vision ONLY when AI mode is enabled
 *  - Initialize a singleton HandLandmarker instance shared by all engines
 *  - Detect 21 hand landmarks from a single video frame
 *  - Tear down cleanly to free WASM memory
 *
 * LAZY LOADING: This module is not imported at app startup.
 * It is dynamically imported only when the user enables Gesture or Sign Language mode.
 * This keeps the initial bundle size zero-impact.
 */

import {
  MEDIAPIPE_WASM_PATH,
  HAND_LANDMARKER_MODEL_URL,
  MAX_HANDS,
} from './constants.js';

/** @type {import('@mediapipe/tasks-vision').HandLandmarker | null} */
let handLandmarker = null;
let isInitializing = false;

/**
 * Initializes the HandLandmarker singleton.
 * Safe to call multiple times — will only initialize once.
 * @returns {Promise<void>}
 */
export async function initMediaPipe() {
  if (handLandmarker) return;  // Already initialized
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
    const { HandLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');

    const vision = await FilesetResolver.forVisionTasks(MEDIAPIPE_WASM_PATH);

    handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: HAND_LANDMARKER_MODEL_URL,
        delegate: 'GPU',  // Use WebGL GPU acceleration; falls back to CPU automatically
      },
      runningMode: 'VIDEO',
      numHands: MAX_HANDS,
      minHandDetectionConfidence: 0.6,
      minHandPresenceConfidence: 0.6,
      minTrackingConfidence: 0.5,
    });
  } finally {
    isInitializing = false;
  }
}

/**
 * Detects hand landmarks from a single video frame.
 * Must call initMediaPipe() before this.
 *
 * Passes imageWidth/imageHeight to suppress the MediaPipe
 * "Using NORM_RECT without IMAGE_DIMENSIONS" warning.
 *
 * @param {HTMLVideoElement} videoElement
 * @param {number} timestampMs - Current timestamp in milliseconds
 * @returns {import('@mediapipe/tasks-vision').HandLandmarkerResult | null}
 */
export function detectLandmarks(videoElement, timestampMs) {
  if (!handLandmarker) return null;
  if (videoElement.readyState < 2) return null; // Video not ready

  try {
    return handLandmarker.detectForVideo(videoElement, timestampMs, {
      imageWidth: videoElement.videoWidth,
      imageHeight: videoElement.videoHeight,
    });
  } catch {
    return null;
  }
}

/**
 * Releases the HandLandmarker and frees WASM memory.
 * Call this when the user disables AI mode.
 */
export function destroyMediaPipe() {
  if (handLandmarker) {
    handLandmarker.close();
    handLandmarker = null;
  }
}

/**
 * Returns true if the MediaPipe instance is ready for inference.
 * @returns {boolean}
 */
export function isMediaPipeReady() {
  return handLandmarker !== null;
}
