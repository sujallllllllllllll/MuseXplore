export const FEATURE_VERSION = 1;
export const COORDINATE_FEATURE_COUNT = 63;
export const ANGLE_FEATURE_COUNT = 15;
export const FEATURE_COUNT = COORDINATE_FEATURE_COUNT + ANGLE_FEATURE_COUNT;

const ANGLE_TRIPLETS = [
  [1, 2, 3], [2, 3, 4], [3, 4, 5],
  [5, 6, 7], [6, 7, 8],
  [9, 10, 11], [10, 11, 12],
  [13, 14, 15], [14, 15, 16],
  [17, 18, 19], [18, 19, 20],
  [0, 5, 9], [0, 9, 13], [0, 13, 17], [5, 9, 13],
];

function isValidLandmark(point) {
  return point &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    Number.isFinite(point.z);
}

function angleCosine(a, b, c) {
  const first = [a.x - b.x, a.y - b.y, a.z - b.z];
  const second = [c.x - b.x, c.y - b.y, c.z - b.z];
  const firstLength = Math.hypot(...first);
  const secondLength = Math.hypot(...second);
  if (firstLength === 0 || secondLength === 0) return 0;
  const dot = first.reduce((sum, value, index) => sum + value * second[index], 0);
  return dot / (firstLength * secondLength);
}

function normalize(vector) {
  const length = Math.hypot(...vector);
  return length > Number.EPSILON ? vector.map((value) => value / length) : null;
}

function dot(first, second) {
  return first.reduce((sum, value, index) => sum + value * second[index], 0);
}

function cross(first, second) {
  return [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0],
  ];
}

/**
 * Wrist-centers and palm-scales all landmarks, then appends 3D joint-angle
 * cosines. The coordinates retain the 63-D normalized representation while
 * the angle descriptor provides rotation-invariant shape information.
 */
export function extractHandFeatures(landmarks) {
  if (!Array.isArray(landmarks) || landmarks.length < 21 || !landmarks.slice(0, 21).every(isValidLandmark)) {
    return null;
  }

  const wrist = landmarks[0];
  const middleMcp = landmarks[9];
  const palmScale = Math.hypot(
    middleMcp.x - wrist.x,
    middleMcp.y - wrist.y,
    middleMcp.z - wrist.z
  );
  if (!Number.isFinite(palmScale) || palmScale <= Number.EPSILON) return null;

  const coordinates = landmarks.slice(0, 21).flatMap((point) => [
    (point.x - wrist.x) / palmScale,
    (point.y - wrist.y) / palmScale,
    (point.z - wrist.z) / palmScale,
  ]);
  const angles = ANGLE_TRIPLETS.map(([a, b, c]) =>
    angleCosine(landmarks[a], landmarks[b], landmarks[c])
  );
  return [...coordinates, ...angles];
}

export function rotationInvariantCoordinates(features) {
  if (!Array.isArray(features) || features.length < COORDINATE_FEATURE_COUNT) return null;
  const point = (index) => features.slice(index * 3, index * 3 + 3);
  const longitudinal = normalize(point(9));
  if (!longitudinal) return null;

  const indexMcp = point(5);
  const pinkyMcp = point(17);
  const lateralVector = indexMcp.map((value, axis) => value - pinkyMcp[axis]);
  const projection = dot(lateralVector, longitudinal);
  const lateral = normalize(lateralVector.map((value, axis) =>
    value - projection * longitudinal[axis]
  ));
  if (!lateral) return null;
  const normal = normalize(cross(lateral, longitudinal));
  if (!normal) return null;

  return Array.from({ length: 21 }, (_, index) => {
    const relative = point(index);
    return [dot(relative, lateral), dot(relative, longitudinal), dot(relative, normal)];
  }).flat();
}
