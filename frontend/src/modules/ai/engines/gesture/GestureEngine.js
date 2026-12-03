/**
 * GestureEngine — Rule-Based Gesture Recognition
 *
 * Responsibilities:
 *  - Accept 21 MediaPipe hand landmarks for the current frame
 *  - Apply pure geometric math to classify the hand pose
 *  - Track wrist movement over a rolling window for swipe detection
 *  - Return a GESTURE constant or GESTURE.NONE if nothing is detected
 *
 * This file contains ZERO React, ZERO DOM manipulation, ZERO side effects.
 * It is a pure function that maps landmarks → gesture label.
 *
 * HOW LANDMARK GEOMETRY WORKS:
 *  MediaPipe gives us 21 (x, y, z) points on the hand.
 *  All coordinates are normalized 0.0–1.0 relative to the video frame.
 *  - x: 0 = left edge, 1 = right edge
 *  - y: 0 = top edge, 1 = bottom edge (INVERTED from intuition!)
 *  - z: depth relative to wrist (not used here)
 *
 *  A finger is "extended" if its tip's Y coord is LESS than its PIP joint's Y
 *  (tip is higher on screen = smaller Y value in normalized coords).
 */

import { GESTURE, LM, FINGER_EXTENSION_THRESHOLD, SWIPE_VELOCITY_THRESHOLD, SWIPE_WINDOW_FRAMES } from '../../core/constants.js';

// Rolling wrist X position history for swipe detection
const wristXHistory = [];

/**
 * Returns true if the specified finger is extended.
 * Uses: tip.y < pip.y - threshold
 *
 * @param {Array<{x:number,y:number,z:number}>} lm - 21 landmarks array
 * @param {number} tipIdx - Landmark index of the fingertip
 * @param {number} pipIdx - Landmark index of the PIP joint
 * @returns {boolean}
 */
function isFingerExtended(lm, tipIdx, pipIdx) {
  return lm[tipIdx].y < lm[pipIdx].y - FINGER_EXTENSION_THRESHOLD;
}

/**
 * Returns true if thumb is extended upward (tip Y much less than IP joint Y).
 * We use the CMC as the base for a more reliable thumb check.
 * @param {Array<{x:number,y:number,z:number}>} lm
 * @returns {boolean}
 */
function isThumbExtended(lm) {
  return lm[LM.THUMB_TIP].y < lm[LM.THUMB_IP].y - FINGER_EXTENSION_THRESHOLD;
}

/**
 * ─── Static Gesture Classifiers ───────────────────────────────────────────────
 */

function isOpenPalm(lm) {
  // All 4 fingers extended, thumb also extended
  return (
    isFingerExtended(lm, LM.INDEX_TIP, LM.INDEX_PIP) &&
    isFingerExtended(lm, LM.MIDDLE_TIP, LM.MIDDLE_PIP) &&
    isFingerExtended(lm, LM.RING_TIP, LM.RING_PIP) &&
    isFingerExtended(lm, LM.PINKY_TIP, LM.PINKY_PIP) &&
    isThumbExtended(lm)
  );
}

function isClosedFist(lm) {
  // All 4 fingers curled AND thumb tucked
  return (
    !isThumbExtended(lm) &&
    !isFingerExtended(lm, LM.INDEX_TIP, LM.INDEX_PIP) &&
    !isFingerExtended(lm, LM.MIDDLE_TIP, LM.MIDDLE_PIP) &&
    !isFingerExtended(lm, LM.RING_TIP, LM.RING_PIP) &&
    !isFingerExtended(lm, LM.PINKY_TIP, LM.PINKY_PIP)
  );
}

function isThumbsUp(lm) {
  // Thumb extended AND all 4 fingers curled
  return (
    isThumbExtended(lm) &&
    !isFingerExtended(lm, LM.INDEX_TIP, LM.INDEX_PIP) &&
    !isFingerExtended(lm, LM.MIDDLE_TIP, LM.MIDDLE_PIP) &&
    !isFingerExtended(lm, LM.RING_TIP, LM.RING_PIP) &&
    !isFingerExtended(lm, LM.PINKY_TIP, LM.PINKY_PIP)
  );
}

function isVictory(lm) {
  // Index + Middle extended, Ring + Pinky curled
  return (
    isFingerExtended(lm, LM.INDEX_TIP, LM.INDEX_PIP) &&
    isFingerExtended(lm, LM.MIDDLE_TIP, LM.MIDDLE_PIP) &&
    !isFingerExtended(lm, LM.RING_TIP, LM.RING_PIP) &&
    !isFingerExtended(lm, LM.PINKY_TIP, LM.PINKY_PIP)
  );
}

/**
 * ─── Dynamic Gesture: Swipe Detection ─────────────────────────────────────────
 * Tracks wrist X over a rolling window and computes net horizontal velocity.
 */

function updateSwipeHistory(wristX) {
  wristXHistory.push(wristX);
  if (wristXHistory.length > SWIPE_WINDOW_FRAMES) {
    wristXHistory.shift();
  }
}

function detectSwipe() {
  if (wristXHistory.length < SWIPE_WINDOW_FRAMES) return GESTURE.NONE;

  const first = wristXHistory[0];
  const last = wristXHistory[wristXHistory.length - 1];
  const delta = last - first;

  if (delta > SWIPE_VELOCITY_THRESHOLD * SWIPE_WINDOW_FRAMES) {
    return GESTURE.SWIPE_LEFT;
  }
  if (delta < -(SWIPE_VELOCITY_THRESHOLD * SWIPE_WINDOW_FRAMES)) {
    return GESTURE.SWIPE_RIGHT;
  }
  return GESTURE.NONE;
}

/**
 * ─── Main Classify Function ───────────────────────────────────────────────────
 *
 * @param {Array<{x:number,y:number,z:number}>} landmarks - 21 normalized landmarks
 * @returns {string} A GESTURE constant
 */
export function classifyGesture(landmarks) {
  if (!landmarks || landmarks.length < 21) return GESTURE.NONE;

  // Update swipe tracking with current wrist position
  updateSwipeHistory(landmarks[LM.WRIST].x);

  // 1. Thumbs Up and Victory take highest priority
  if (isThumbsUp(landmarks)) return GESTURE.THUMBS_UP;
  if (isVictory(landmarks)) return GESTURE.VICTORY;
  if (isClosedFist(landmarks)) return GESTURE.CLOSED_FIST;

  // 2. Dynamic swipe check (evaluated before static open palm so waving triggers swipe)
  const swipe = detectSwipe();
  if (swipe !== GESTURE.NONE) {
    wristXHistory.length = 0; // Clear history on successful swipe trigger
    return swipe;
  }

  // 3. Static open palm (when hand is stationary)
  if (isOpenPalm(landmarks)) return GESTURE.OPEN_PALM;

  return GESTURE.NONE;
}

/**
 * Resets the swipe tracking history.
 * Call when AI mode is disabled or between sessions.
 */
export function resetGestureEngine() {
  wristXHistory.length = 0;
}
