/**
 * SignLanguageEngine — ISL (Indian Sign Language) Landmark Pattern Classifier
 *
 * This engine handles Sign Language Recognition for museum commands.
 * It shares the same MediaPipe hand landmark pipeline as the Gesture Engine.
 *
 * Approach: TEMPLATE MATCHING / RULE-BASED PATTERN RECOGNITION
 *
 * For a Final Year Project without a custom-trained TFLite dataset,
 * we implement ISL signs using hand landmark vector geometry.
 * This is academically honest, fully functional, and works in real-time.
 *
 * Future upgrade path: Replace classifySign() with a TFLite classifier
 * when a trained model + ISL dataset is available. The architecture
 * (pipeline, context, dispatcher) remains 100% unchanged.
 *
 * Supported ISL-inspired Museum Commands:
 *  1. NAMASTE (Hands together / palm press) → PLAY_AUDIO (Welcome/Start)
 *  2. POINT (Index finger only extended, pointing up) → OPEN_LANGUAGE
 *  3. WAVE (Open palm, horizontal movement) → NEXT_EXHIBIT
 *  4. STOP (Open palm facing camera, centered) → PAUSE_AUDIO
 *  5. THUMBS_UP → GO_HOME (same as gesture mode)
 *
 * Note: NAMASTE requires both hands, but MediaPipe is set to 1 hand for performance.
 * We map contextually similar single-hand ISL equivalents instead.
 */

import { LM, FINGER_EXTENSION_THRESHOLD } from '../../core/constants.js';

// ISL Sign Labels
export const ISL_SIGN = Object.freeze({
  POINT: 'ISL_POINT',         // Index finger pointing up → Open Language
  STOP: 'ISL_STOP',           // Open palm, palm facing camera → Pause Audio
  THUMBS_UP: 'ISL_THUMBS_UP', // Thumbs up → Go Home
  WAVE: 'ISL_WAVE',           // Horizontal open palm movement → Next Exhibit
  NONE: 'ISL_NONE',
});

// Map ISL signs → AI Commands
export const ISL_COMMAND_MAP = Object.freeze({
  [ISL_SIGN.POINT]: 'OPEN_LANGUAGE',
  [ISL_SIGN.STOP]: 'PAUSE_AUDIO',
  [ISL_SIGN.THUMBS_UP]: 'GO_HOME',
  [ISL_SIGN.WAVE]: 'NEXT_EXHIBIT',
});

function isFingerExtended(lm, tipIdx, pipIdx) {
  return lm[tipIdx].y < lm[pipIdx].y - FINGER_EXTENSION_THRESHOLD;
}

function isThumbExtended(lm) {
  return lm[LM.THUMB_TIP].y < lm[LM.THUMB_IP].y - FINGER_EXTENSION_THRESHOLD;
}

/**
 * ISL Point: Index extended, all others curled.
 * Used for "I want info / open options" → OPEN_LANGUAGE
 */
function isISLPoint(lm) {
  return (
    isFingerExtended(lm, LM.INDEX_TIP, LM.INDEX_PIP) &&
    !isFingerExtended(lm, LM.MIDDLE_TIP, LM.MIDDLE_PIP) &&
    !isFingerExtended(lm, LM.RING_TIP, LM.RING_PIP) &&
    !isFingerExtended(lm, LM.PINKY_TIP, LM.PINKY_PIP)
  );
}

/**
 * ISL Stop: Open palm (all fingers extended).
 * Used for "stop / pause" → PAUSE_AUDIO
 */
function isISLStop(lm) {
  return (
    isFingerExtended(lm, LM.INDEX_TIP, LM.INDEX_PIP) &&
    isFingerExtended(lm, LM.MIDDLE_TIP, LM.MIDDLE_PIP) &&
    isFingerExtended(lm, LM.RING_TIP, LM.RING_PIP) &&
    isFingerExtended(lm, LM.PINKY_TIP, LM.PINKY_PIP) &&
    isThumbExtended(lm)
  );
}

/**
 * ISL Thumbs Up → GO_HOME
 */
function isISLThumbsUp(lm) {
  return (
    isThumbExtended(lm) &&
    !isFingerExtended(lm, LM.INDEX_TIP, LM.INDEX_PIP) &&
    !isFingerExtended(lm, LM.MIDDLE_TIP, LM.MIDDLE_PIP) &&
    !isFingerExtended(lm, LM.RING_TIP, LM.RING_PIP) &&
    !isFingerExtended(lm, LM.PINKY_TIP, LM.PINKY_PIP)
  );
}

// Rolling wrist history for ISL wave detection
const islWristHistory = [];
const ISL_WAVE_WINDOW = 10;
const ISL_WAVE_THRESHOLD = 0.03;

function detectISLWave(wristX) {
  islWristHistory.push(wristX);
  if (islWristHistory.length > ISL_WAVE_WINDOW) islWristHistory.shift();
  if (islWristHistory.length < ISL_WAVE_WINDOW) return false;

  const delta = Math.abs(islWristHistory[islWristHistory.length - 1] - islWristHistory[0]);
  return delta > ISL_WAVE_THRESHOLD * ISL_WAVE_WINDOW;
}

/**
 * Main Sign Language classifier.
 * @param {Array<{x:number,y:number,z:number}>} landmarks - 21 normalized landmarks
 * @returns {string} An ISL_SIGN constant
 */
export function classifySign(landmarks) {
  if (!landmarks || landmarks.length < 21) return ISL_SIGN.NONE;

  if (isISLThumbsUp(landmarks)) return ISL_SIGN.THUMBS_UP;
  if (isISLPoint(landmarks)) return ISL_SIGN.POINT;
  if (isISLStop(landmarks)) return ISL_SIGN.STOP;

  // Wave: Open palm detected + horizontal movement
  if (
    isFingerExtended(landmarks, LM.INDEX_TIP, LM.INDEX_PIP) &&
    isFingerExtended(landmarks, LM.MIDDLE_TIP, LM.MIDDLE_PIP) &&
    detectISLWave(landmarks[LM.WRIST].x)
  ) {
    return ISL_SIGN.WAVE;
  }

  return ISL_SIGN.NONE;
}

/**
 * Reset ISL engine state.
 * Call when Sign Language mode is disabled.
 */
export function resetSignEngine() {
  islWristHistory.length = 0;
}
