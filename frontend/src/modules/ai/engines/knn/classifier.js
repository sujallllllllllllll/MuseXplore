import bundledModel from './model.json' with { type: 'json' };
import {
  FEATURE_COUNT,
  FEATURE_VERSION,
  extractHandFeatures,
  rotationInvariantCoordinates,
} from './features.js';

export const TRAINING_STORAGE_KEY = 'musexplore.ai.knn.samples.v1';
export const KNN_NEIGHBORS = 5;
export const MIN_CLASS_CONFIDENCE = 0.55;
export const MAX_NEIGHBOR_DISTANCE = 2.5;

let cachedSerializedSamples = null;
let cachedSamples = [];

function isValidSample(sample, kind) {
  return sample &&
    sample.kind === kind &&
    (sample.featureVersion === undefined || sample.featureVersion === FEATURE_VERSION) &&
    typeof sample.label === 'string' &&
    sample.label.trim().length > 0 &&
    Array.isArray(sample.features) &&
    sample.features.length === FEATURE_COUNT &&
    sample.features.every(Number.isFinite);
}

export function getTrainingSamples() {
  const saved = localStorage.getItem(TRAINING_STORAGE_KEY);
  if (!saved) return [];
  if (saved !== cachedSerializedSamples) {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      throw new Error('Saved AI training data must be a JSON array.');
    }
    cachedSerializedSamples = saved;
    cachedSamples = parsed;
  }
  return cachedSamples;
}

export function saveTrainingSamples(samples) {
  if (!Array.isArray(samples) || !samples.every((sample) =>
    (sample.kind === 'gesture' || sample.kind === 'sign') &&
    isValidSample(sample, sample.kind)
  )) {
    throw new Error('Training samples contain an unsupported label or feature vector.');
  }
  const serialized = JSON.stringify(samples);
  localStorage.setItem(TRAINING_STORAGE_KEY, serialized);
  cachedSerializedSamples = serialized;
  cachedSamples = samples;
}

export function classifyFeatureVector(features, samples, kind, neighborCount = KNN_NEIGHBORS) {
  if (!Array.isArray(features) || features.length !== FEATURE_COUNT || !features.every(Number.isFinite)) {
    return { label: null, confidence: 0, distance: null, neighbors: [] };
  }
  const invariantFeatures = rotationInvariantCoordinates(features);
  if (!invariantFeatures) return { label: null, confidence: 0, distance: null, neighbors: [] };

  const neighbors = samples
    .filter((sample) => isValidSample(sample, kind))
    .map((sample) => {
      const sampleCoordinates = rotationInvariantCoordinates(sample.features);
      if (!sampleCoordinates) return null;
      const coordinateDistanceSquared = invariantFeatures.reduce((sum, value, index) => {
        const difference = value - sampleCoordinates[index];
        return sum + difference * difference;
      }, 0);
      const angleDistanceSquared = features.slice(63).reduce((sum, value, index) => {
        const difference = value - sample.features[index + 63];
        return sum + difference * difference;
      }, 0);
      const coordinateRmsSquared = coordinateDistanceSquared / 63;
      const angleRmsSquared = angleDistanceSquared / 15;
      return {
        label: sample.label,
        distance: Math.sqrt((coordinateRmsSquared + angleRmsSquared) / 2),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, neighborCount);

  if (neighbors.length === 0) {
    return { label: null, confidence: 0, distance: null, neighbors };
  }

  const votes = new Map();
  neighbors.forEach(({ label, distance }) => {
    votes.set(label, (votes.get(label) || 0) + 1 / (distance + 0.01));
  });
  const [label, winningWeight] = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  const totalWeight = [...votes.values()].reduce((sum, weight) => sum + weight, 0);
  const confidence = winningWeight / totalWeight;
  const distance = neighbors.find((neighbor) => neighbor.label === label).distance;

  return {
    label: confidence >= MIN_CLASS_CONFIDENCE && distance <= MAX_NEIGHBOR_DISTANCE ? label : null,
    candidate: label,
    confidence,
    distance,
    neighbors,
  };
}

export function classifyLandmarks(landmarks, kind) {
  const features = extractHandFeatures(landmarks);
  if (!features) return { label: null, confidence: 0, distance: null, neighbors: [] };

  const localSamples = getTrainingSamples();
  const bundledSamples = bundledModel.featureVersion === FEATURE_VERSION
    ? bundledModel.samples
    : [];
  return classifyFeatureVector(features, [...bundledSamples, ...localSamples], kind);
}

export function addTrainingSample(kind, label, landmarks) {
  const features = extractHandFeatures(landmarks);
  if (!features) {
    throw new Error('Could not capture landmarks: the hand pose is incomplete or degenerate.');
  }
  if ((kind !== 'gesture' && kind !== 'sign') || !label.trim()) {
    throw new Error('Choose a valid training type and label.');
  }

  const samples = getTrainingSamples();
  const sample = { kind, label: label.trim(), features, featureVersion: FEATURE_VERSION };
  saveTrainingSamples([...samples, sample]);
  return sample;
}

export function removeTrainingSamples(kind, label) {
  saveTrainingSamples(getTrainingSamples().filter((sample) =>
    sample.kind !== kind || sample.label !== label
  ));
}

export function parseTrainingImport(value) {
  const parsed = JSON.parse(value);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Training import must be a model object or sample array.');
  }
  const samples = Array.isArray(parsed) ? parsed : parsed.samples;
  if (!Array.isArray(parsed) && (
    parsed.featureVersion !== FEATURE_VERSION ||
    parsed.featureCount !== FEATURE_COUNT
  )) {
    throw new Error('Training import uses an unsupported feature version or feature count.');
  }
  if (!Array.isArray(samples) || !samples.every((sample) =>
    (sample.kind === 'gesture' || sample.kind === 'sign') &&
    isValidSample(sample, sample.kind)
  )) {
    throw new Error(`Training import must contain valid ${FEATURE_COUNT}-feature samples.`);
  }
  return samples;
}

export { FEATURE_COUNT, FEATURE_VERSION, extractHandFeatures, rotationInvariantCoordinates };
