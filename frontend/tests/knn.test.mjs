import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANGLE_FEATURE_COUNT,
  COORDINATE_FEATURE_COUNT,
  extractHandFeatures,
  rotationInvariantCoordinates,
} from '../src/modules/ai/engines/knn/features.js';
import { classifyFeatureVector, FEATURE_COUNT } from '../src/modules/ai/engines/knn/classifier.js';
import { classifyGestureDetailed, resetGestureEngine } from '../src/modules/ai/engines/gesture/GestureEngine.js';
import { classifySignDetailed, resetSignEngine } from '../src/modules/ai/engines/sign-language/SignLanguageEngine.js';

function makeLandmarks() {
  return Array.from({ length: 21 }, (_, index) => ({
    x: (index % 5) * 0.07 + index * 0.003,
    y: Math.floor(index / 5) * 0.08 + (index % 3) * 0.011,
    z: (index % 4) * 0.02 - index * 0.001,
  }));
}

function rotate3d({ x, y, z }) {
  const axis = [1 / Math.sqrt(6), 2 / Math.sqrt(6), -1 / Math.sqrt(6)];
  const vector = [x, y, z];
  const angle = 0.73;
  const cross = [
    axis[1] * vector[2] - axis[2] * vector[1],
    axis[2] * vector[0] - axis[0] * vector[2],
    axis[0] * vector[1] - axis[1] * vector[0],
  ];
  const projection = axis.reduce((sum, value, index) => sum + value * vector[index], 0);
  const [rotatedX, rotatedY, rotatedZ] = vector.map((value, index) =>
    value * Math.cos(angle) +
    cross[index] * Math.sin(angle) +
    axis[index] * projection * (1 - Math.cos(angle))
  );
  return { x: rotatedX, y: rotatedY, z: rotatedZ };
}

test('features normalize translation and palm scale', () => {
  const landmarks = makeLandmarks();
  const transformed = landmarks.map(({ x, y, z }) => ({
    x: 2 * x + 0.4,
    y: 2 * y - 0.7,
    z: 2 * z + 1.2,
  }));

  const expected = extractHandFeatures(landmarks);
  const actual = extractHandFeatures(transformed);
  expected.forEach((value, index) => {
    assert.ok(Math.abs(value - actual[index]) < 1e-12);
  });
});

test('joint-angle features remain unchanged by 3D rotation', () => {
  const landmarks = makeLandmarks();
  const rotated = landmarks.map(rotate3d);
  const originalFeatures = extractHandFeatures(landmarks);
  const rotatedFeatures = extractHandFeatures(rotated);

  assert.equal(originalFeatures.length, COORDINATE_FEATURE_COUNT + ANGLE_FEATURE_COUNT);
  originalFeatures.slice(COORDINATE_FEATURE_COUNT).forEach((value, index) => {
    assert.ok(Math.abs(value - rotatedFeatures[COORDINATE_FEATURE_COUNT + index]) < 1e-12);
  });
  const originalInvariant = rotationInvariantCoordinates(originalFeatures);
  const rotatedInvariant = rotationInvariantCoordinates(rotatedFeatures);
  originalInvariant.forEach((value, index) => {
    assert.ok(Math.abs(value - rotatedInvariant[index]) < 1e-12);
  });
});

test('invalid or degenerate landmarks do not produce a feature vector', () => {
  assert.equal(extractHandFeatures(null), null);
  const landmarks = makeLandmarks();
  landmarks[9] = { ...landmarks[0] };
  assert.equal(extractHandFeatures(landmarks), null);
});

test('KNN returns a close matching class and rejects distant samples', () => {
  const features = extractHandFeatures(makeLandmarks());
  const sample = {
    kind: 'sign',
    label: 'ISL_STOP',
    features,
  };
  const rotatedFeatures = extractHandFeatures(makeLandmarks().map(rotate3d));
  const distant = features.map((value) => value + 10);
  const matched = classifyFeatureVector(rotatedFeatures, [sample], 'sign');
  const rejected = classifyFeatureVector(distant, [sample], 'sign');

  assert.equal(matched.label, 'ISL_STOP');
  assert.equal(matched.confidence, 1);
  assert.equal(rejected.label, null);
});

test('sliding motion profiles persist long enough to pass gesture stability', () => {
  const landmarks = makeLandmarks();
  const features = extractHandFeatures(landmarks);
  const signSample = { kind: 'sign', label: 'ISL_STOP', features, featureVersion: 1 };
  globalThis.localStorage = {
    getItem: () => JSON.stringify([signSample]),
  };

  resetSignEngine();
  const waveResults = Array.from({ length: 14 }, (_, frame) => {
    const offset = frame % 2 === 0 ? 0 : 0.1;
    return classifySignDetailed(landmarks.map((point) => ({ ...point, x: point.x + offset })));
  });
  assert.equal(waveResults[11].label, 'ISL_WAVE');
  assert.equal(waveResults[12].label, 'ISL_WAVE');
  assert.equal(waveResults[13].label, 'ISL_WAVE');
  resetSignEngine();

  globalThis.localStorage = { getItem: () => '[]' };
  resetGestureEngine();
  const swipeResults = Array.from({ length: 8 }, (_, frame) =>
    classifyGestureDetailed(landmarks.map((point) => ({ ...point, x: point.x + frame * 0.06 })))
  );
  assert.deepEqual(swipeResults.slice(5, 8).map((result) => result.label), [
    'SWIPE_LEFT',
    'SWIPE_LEFT',
    'SWIPE_LEFT',
  ]);
  resetGestureEngine();
});
