import assert from 'node:assert/strict';
import test from 'node:test';
import { GESTURE } from '../src/modules/ai/core/constants.js';
import {
  classifyGestureDetailed,
  resetGestureEngine,
} from '../src/modules/ai/engines/gesture/GestureEngine.js';

function makeLandmarks() {
  const landmarks = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.6, z: 0 }));
  landmarks[0] = { x: 0.5, y: 0.8, z: 0 };
  landmarks[9] = { x: 0.5, y: 0.55, z: 0 };
  return landmarks;
}

function classify(categories, landmarks = makeLandmarks()) {
  resetGestureEngine();
  return classifyGestureDetailed(landmarks, categories).label;
}

function prediction(categoryName, score = 0.9) {
  return [{ categoryName, score }];
}

test('maps pretrained MediaPipe categories to application gestures', () => {
  assert.equal(classify(prediction('Open_Palm')), GESTURE.OPEN_PALM);
  assert.equal(classify(prediction('Closed_Fist')), GESTURE.CLOSED_FIST);
  assert.equal(classify(prediction('Thumb_Up')), GESTURE.THUMBS_UP);
  assert.equal(classify(prediction('Victory')), GESTURE.VICTORY);
});

test('requires confidence threshold and ignores unsupported classes', () => {
  assert.equal(classify(prediction('Thumb_Up', 0.69)), GESTURE.NONE);
  assert.equal(classify(prediction('ILoveYou', 0.99)), GESTURE.NONE);
  assert.equal(classify([]), GESTURE.NONE);
});

test('uses the highest-confidence supported category', () => {
  assert.equal(classify([
    { categoryName: 'Open_Palm', score: 0.72 },
    { categoryName: 'Victory', score: 0.91 },
  ]), GESTURE.VICTORY);
});

test('rejects missing or invalid landmark coordinates', () => {
  resetGestureEngine();
  assert.equal(classifyGestureDetailed(null, prediction('Open_Palm')).label, GESTURE.NONE);

  const landmarks = makeLandmarks();
  landmarks[8] = { x: Number.NaN, y: 0.1, z: 0 };
  assert.equal(
    classifyGestureDetailed(landmarks, prediction('Open_Palm')).label,
    GESTURE.NONE
  );
});
