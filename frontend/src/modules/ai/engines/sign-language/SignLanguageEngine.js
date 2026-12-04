import { GESTURE_STABILITY_FRAMES, LM } from '../../core/constants.js';
import { classifyLandmarks } from '../knn/classifier.js';

export const ISL_SIGN = Object.freeze({
  POINT: 'ISL_POINT',
  STOP: 'ISL_STOP',
  THUMBS_UP: 'ISL_THUMBS_UP',
  WAVE: 'ISL_WAVE',
  NONE: 'ISL_NONE',
});

export const ISL_COMMAND_MAP = Object.freeze({
  [ISL_SIGN.POINT]: 'OPEN_LANGUAGE',
  [ISL_SIGN.STOP]: 'PAUSE_AUDIO',
  [ISL_SIGN.THUMBS_UP]: 'GO_HOME',
  [ISL_SIGN.WAVE]: 'NEXT_EXHIBIT',
});

const WAVE_WINDOW_FRAMES = 12;
const WAVE_MIN_PALM_TRAVEL = 0.9;
const WAVE_MIN_DIRECTION_CHANGES = 2;
const wristHistory = [];
let waveFramesRemaining = 0;

function detectWave(landmarks) {
  const palmScale = Math.hypot(
    landmarks[LM.MIDDLE_MCP].x - landmarks[LM.WRIST].x,
    landmarks[LM.MIDDLE_MCP].y - landmarks[LM.WRIST].y,
    landmarks[LM.MIDDLE_MCP].z - landmarks[LM.WRIST].z
  );
  if (!Number.isFinite(palmScale) || palmScale <= 0) return false;

  wristHistory.push({ x: landmarks[LM.WRIST].x, scale: palmScale });
  if (wristHistory.length > WAVE_WINDOW_FRAMES) wristHistory.shift();
  if (wristHistory.length < WAVE_WINDOW_FRAMES) return false;

  const steps = wristHistory.slice(1).map((point, index) =>
    (point.x - wristHistory[index].x) / ((point.scale + wristHistory[index].scale) / 2)
  );
  const travel = steps.reduce((sum, step) => sum + Math.abs(step), 0);
  const directions = steps
    .filter((step) => Math.abs(step) > 0.015)
    .map((step) => Math.sign(step));
  const changes = directions.slice(1).reduce((count, direction, index) =>
    count + (direction !== directions[index] ? 1 : 0), 0
  );
  return travel >= WAVE_MIN_PALM_TRAVEL && changes >= WAVE_MIN_DIRECTION_CHANGES;
}

export function classifySignDetailed(landmarks) {
  if (!landmarks || landmarks.length < 21) {
    return { label: ISL_SIGN.NONE, confidence: 0, distance: null, neighbors: [] };
  }

  const result = classifyLandmarks(landmarks, 'sign');
  if (waveFramesRemaining > 0) {
    waveFramesRemaining -= 1;
    return { ...result, label: ISL_SIGN.WAVE, candidate: ISL_SIGN.WAVE };
  }
  if (result.label === ISL_SIGN.STOP && detectWave(landmarks)) {
    wristHistory.length = 0;
    waveFramesRemaining = GESTURE_STABILITY_FRAMES - 1;
    return { ...result, label: ISL_SIGN.WAVE, candidate: ISL_SIGN.WAVE };
  }
  if (result.label) {
    if (result.label !== ISL_SIGN.STOP) wristHistory.length = 0;
    return result;
  }
  return { ...result, label: ISL_SIGN.NONE };
}

export function classifySign(landmarks) {
  return classifySignDetailed(landmarks).label;
}

export function resetSignEngine() {
  wristHistory.length = 0;
  waveFramesRemaining = 0;
}
