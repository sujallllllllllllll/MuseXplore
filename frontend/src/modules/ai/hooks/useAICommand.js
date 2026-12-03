/**
 * useAICommand — Subscribe to AI Commands from Any Component
 *
 * Usage:
 *   useAICommand(AI_COMMAND.NEXT_EXHIBIT, () => navigate(nextId));
 *   useAICommand(AI_COMMAND.PLAY_AUDIO, () => player.play());
 *
 * This hook completely decouples AI logic from UI components.
 * A component that calls this hook has zero knowledge of MediaPipe,
 * camera streams, or gesture classification.
 *
 * Auto-unsubscribes on component unmount — no memory leaks.
 */

import { useEffect } from 'react';
import { subscribe } from '../core/CommandDispatcher.js';

/**
 * @param {string} command - An AI_COMMAND value to listen for
 * @param {(payload: Object) => void} handler - Callback when command is received
 * @param {Array} deps - Additional deps for the handler (default: [])
 */
export function useAICommand(command, handler, deps = []) {
  useEffect(() => {
    const unsubscribe = subscribe((detail) => {
      if (detail.command === command) {
        handler(detail.payload);
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command, ...deps]);
}
