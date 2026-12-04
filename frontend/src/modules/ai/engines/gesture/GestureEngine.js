import {
  GESTURE,
  GESTURE_MIN_CONFIDENCE,
  GESTURE_STABILITY_FRAMES,
  LM,
  SWIPE_WINDOW_FRAMES,
} from '../../core/constants.js';

const SWIPE_MIN_PALM_DISPLACEMENT = 0.55;
const SWIPE_MIN_DIRECTIONAL_RATIO = 0.7;
const wristHistory = [];
let swipeLabel = GESTURE.NONE;
let swipeFramesRemaining = 0;

const PRETRAINED_GESTURE_LABELS = {
  Closed_Fist: GESTURE.CLOSED_FIST,
  Open_Palm: GESTURE.OPEN_PALM,
  Thumb_Up: GESTURE.THUMBS_UP,
  Victory: GESTURE.VICTORY,
};

function poseResult(label, confidence) {
  return { label, candidate: label, confidence, distance: null, neighbors: [] };
}

function classifyStaticGesture(categories) {
  if (!Array.isArray(categories)) return null;

  const bestMatch = categories.reduce((best, category) => {
    if (
      !category ||
      typeof category.categoryName !== 'string' ||
      !Number.isFinite(category.score) ||
      !PRETRAINED_GESTURE_LABELS[category.categoryName] ||
      category.score < GESTURE_MIN_CONFIDENCE
    ) {
      return best;
    }
    return !best || category.score > best.score ? category : best;
  }, null);

  if (!bestMatch) return null;
  return poseResult(PRETRAINED_GESTURE_LABELS[bestMatch.categoryName], bestMatch.score);
}

function swipeResult() {
  return { label: swipeLabel, candidate: swipeLabel, confidence: 1, distance: 0, neighbors: [] };
}

function detectSwipe(landmarks) {
  const palmScale = Math.hypot(
    landmarks[LM.MIDDLE_MCP].x - landmarks[LM.WRIST].x,
    landmarks[LM.MIDDLE_MCP].y - landmarks[LM.WRIST].y,
    landmarks[LM.MIDDLE_MCP].z - landmarks[LM.WRIST].z
  );
  if (!Number.isFinite(palmScale) || palmScale <= 0) return GESTURE.NONE;

  wristHistory.push({ x: landmarks[LM.WRIST].x, scale: palmScale });
  if (wristHistory.length > SWIPE_WINDOW_FRAMES) wristHistory.shift();
  if (wristHistory.length < SWIPE_WINDOW_FRAMES) return GESTURE.NONE;

  const steps = wristHistory.slice(1).map((point, index) =>
    (point.x - wristHistory[index].x) / ((point.scale + wristHistory[index].scale) / 2)
  );
  const displacement = steps.reduce((sum, step) => sum + step, 0);
  const totalTravel = steps.reduce((sum, step) => sum + Math.abs(step), 0);
  const directionalRatio = totalTravel === 0 ? 0 : Math.abs(displacement) / totalTravel;
  if (
    Math.abs(displacement) < SWIPE_MIN_PALM_DISPLACEMENT ||
    directionalRatio < SWIPE_MIN_DIRECTIONAL_RATIO
  ) {
    return GESTURE.NONE;
  }
  return displacement > 0 ? GESTURE.SWIPE_LEFT : GESTURE.SWIPE_RIGHT;
}

export function classifyGestureDetailed(landmarks, categories = []) {
  if (
    !Array.isArray(landmarks) ||
    landmarks.length < 21 ||
    !landmarks.slice(0, 21).every((point) =>
      point &&
      Number.isFinite(point.x) &&
      Number.isFinite(point.y) &&
      Number.isFinite(point.z)
    )
  ) {
    return { label: GESTURE.NONE, confidence: 0, distance: null, neighbors: [] };
  }

  const pose = classifyStaticGesture(categories);
  if (swipeFramesRemaining > 0) {
    swipeFramesRemaining -= 1;
    return swipeResult();
  }

  if (pose && pose.label !== GESTURE.OPEN_PALM) {
    wristHistory.length = 0;
    return pose;
  }

  const swipe = detectSwipe(landmarks);
  if (swipe !== GESTURE.NONE) {
    wristHistory.length = 0;
    swipeLabel = swipe;
    swipeFramesRemaining = GESTURE_STABILITY_FRAMES - 1;
    return swipeResult();
  }
  if (pose) return pose;
  return { label: GESTURE.NONE, confidence: 0, distance: null, neighbors: [] };
}

export function classifyGesture(landmarks, categories) {
  return classifyGestureDetailed(landmarks, categories).label;
}

export function resetGestureEngine() {
  wristHistory.length = 0;
  swipeLabel = GESTURE.NONE;
  swipeFramesRemaining = 0;
}
