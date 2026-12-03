/**
 * CommandDispatcher — AI Event Bus
 *
 * Responsibilities:
 *  - Receive recognized gestures/signs from any engine
 *  - Enforce per-command cooldown (prevents double-firing)
 *  - Dispatch AICommand events to any subscriber
 *  - Decouple AI engines from React completely
 *
 * Pattern: Publish/Subscribe using EventTarget
 *
 * The Gesture Engine and Sign Language Engine both dispatch to this.
 * React components subscribe via the useAICommand() hook.
 * Neither engine has any knowledge of React, routing, or audio APIs.
 */

import { AI_COMMAND, GESTURE_COOLDOWN_MS } from './constants.js';

// Re-export for consumer convenience
export { AI_COMMAND };

const EVENT_NAME = 'ai:command';

// EventTarget acts as our typed event bus
const eventBus = new EventTarget();

// Track last fire time per command to enforce cooldowns
const lastFiredAt = {};

/**
 * Dispatches an AI command through the event bus.
 * Respects the global cooldown to prevent repeated triggers.
 *
 * @param {string} command - One of AI_COMMAND values
 * @param {Object} [payload] - Optional metadata (gesture name, confidence, etc.)
 */
export function dispatch(command, payload = {}) {
  const now = Date.now();
  const lastTime = lastFiredAt[command] || 0;

  if (now - lastTime < GESTURE_COOLDOWN_MS) return; // Cooldown active — ignore

  lastFiredAt[command] = now;

  const event = new CustomEvent(EVENT_NAME, {
    detail: { command, payload, timestamp: now },
  });
  eventBus.dispatchEvent(event);
}

/**
 * Subscribe to AI commands.
 * Returns an unsubscribe function.
 *
 * @param {(detail: { command: string, payload: Object, timestamp: number }) => void} callback
 * @returns {() => void} Unsubscribe function
 */
export function subscribe(callback) {
  const handler = (e) => callback(e.detail);
  eventBus.addEventListener(EVENT_NAME, handler);
  return () => eventBus.removeEventListener(EVENT_NAME, handler);
}

/**
 * Resets all cooldown timers.
 * Call when switching modes or disabling AI to ensure clean state.
 */
export function resetCooldowns() {
  Object.keys(lastFiredAt).forEach((k) => delete lastFiredAt[k]);
}
