/**
 * AI Vision Pipeline — Centralized Constants
 *
 * All tunable parameters live here. Never hardcode values in logic files.
 * Adjust these to tune sensitivity without touching the engine.
 */

// ── Vision Modes ──────────────────────────────────────────────────────────────
export const VISION_MODE = Object.freeze({
  NONE: 'none',
  GESTURE: 'gesture',
  SIGN_LANGUAGE: 'sign_language',
});

// ── Museum Commands (dispatched by both engines) ──────────────────────────────
export const AI_COMMAND = Object.freeze({
  PLAY_AUDIO: 'PLAY_AUDIO',
  PAUSE_AUDIO: 'PAUSE_AUDIO',
  GO_HOME: 'GO_HOME',
  OPEN_LANGUAGE: 'OPEN_LANGUAGE',
  NEXT_EXHIBIT: 'NEXT_EXHIBIT',
  PREV_EXHIBIT: 'PREV_EXHIBIT',
});

// ── Gesture Labels ────────────────────────────────────────────────────────────
export const GESTURE = Object.freeze({
  OPEN_PALM: 'OPEN_PALM',
  CLOSED_FIST: 'CLOSED_FIST',
  THUMBS_UP: 'THUMBS_UP',
  VICTORY: 'VICTORY',
  SWIPE_RIGHT: 'SWIPE_RIGHT',
  SWIPE_LEFT: 'SWIPE_LEFT',
  NONE: 'NONE',
});

// ── Gesture → Command Mapping ─────────────────────────────────────────────────
export const GESTURE_COMMAND_MAP = Object.freeze({
  [GESTURE.OPEN_PALM]: AI_COMMAND.PLAY_AUDIO,
  [GESTURE.CLOSED_FIST]: AI_COMMAND.PAUSE_AUDIO,
  [GESTURE.THUMBS_UP]: AI_COMMAND.GO_HOME,
  [GESTURE.VICTORY]: AI_COMMAND.OPEN_LANGUAGE,
  [GESTURE.SWIPE_RIGHT]: AI_COMMAND.NEXT_EXHIBIT,
  [GESTURE.SWIPE_LEFT]: AI_COMMAND.PREV_EXHIBIT,
});

// ── Performance ───────────────────────────────────────────────────────────────
export const INFERENCE_FPS = 12;             // Gesture detection frequency
export const INFERENCE_INTERVAL_MS = Math.floor(1000 / INFERENCE_FPS);
export const GESTURE_COOLDOWN_MS = 1200;     // Min ms between two gesture commands
export const GESTURE_STABILITY_FRAMES = 3;   // Frames a gesture must persist before firing

// ── Landmark Geometry Thresholds ──────────────────────────────────────────────
export const FINGER_EXTENSION_THRESHOLD = 0.05;
export const SWIPE_VELOCITY_THRESHOLD = 0.02;   // Wrist X delta per frame to count as a swipe (tuned for natural movement)
export const SWIPE_WINDOW_FRAMES = 6;            // Rolling frame window for swipe tracking
export const MIN_CONFIDENCE = 0.6;               // Minimum MediaPipe world landmark confidence

// ── Camera ────────────────────────────────────────────────────────────────────
export const CAMERA_CONSTRAINTS = {
  video: {
    facingMode: 'user',     // Front camera for gestures/sign language
    width: { ideal: 640 },
    height: { ideal: 480 },
  },
  audio: false,
};

// ── MediaPipe ─────────────────────────────────────────────────────────────────
export const MEDIAPIPE_WASM_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
export const HAND_LANDMARKER_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
export const MAX_HANDS = 1;   // Only track one hand for clarity

// ── MediaPipe Hand Landmark Indices ──────────────────────────────────────────
// Reference: https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker
export const LM = Object.freeze({
  WRIST: 0,
  THUMB_CMC: 1, THUMB_MCP: 2, THUMB_IP: 3, THUMB_TIP: 4,
  INDEX_MCP: 5, INDEX_PIP: 6, INDEX_DIP: 7, INDEX_TIP: 8,
  MIDDLE_MCP: 9, MIDDLE_PIP: 10, MIDDLE_DIP: 11, MIDDLE_TIP: 12,
  RING_MCP: 13, RING_PIP: 14, RING_DIP: 15, RING_TIP: 16,
  PINKY_MCP: 17, PINKY_PIP: 18, PINKY_DIP: 19, PINKY_TIP: 20,
});
