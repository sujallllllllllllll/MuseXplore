/**
 * CameraService — Shared Camera Lifecycle Manager
 *
 * Responsibilities:
 *  - Request camera permission with correct constraints
 *  - Provide a MediaStream to the AI pipeline
 *  - Fully release camera tracks on stop (no leaks)
 *  - Handle all error states (Permission Denied, No Camera, Busy)
 *
 * This service is shared by BOTH the Gesture and Sign Language engines.
 * The QR Scanner in /components/QRScanner.jsx manages its own separate
 * rear-facing camera stream and is NOT touched by this service.
 */

import { CAMERA_CONSTRAINTS } from './constants.js';

export const CameraError = Object.freeze({
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  NO_CAMERA: 'NO_CAMERA',
  CAMERA_BUSY: 'CAMERA_BUSY',
  NOT_SUPPORTED: 'NOT_SUPPORTED',
  UNKNOWN: 'UNKNOWN',
});

/**
 * Starts the front-facing camera stream for AI gesture/sign detection.
 * @returns {Promise<MediaStream>} Resolved stream on success
 * @throws {{ code: CameraError, message: string }}
 */
export async function startCameraStream() {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw {
      code: CameraError.NOT_SUPPORTED,
      message: 'Camera access is not supported in this browser.',
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia(CAMERA_CONSTRAINTS);
    return stream;
  } catch (err) {
    switch (err.name) {
      case 'NotAllowedError':
      case 'PermissionDeniedError':
        throw { code: CameraError.PERMISSION_DENIED, message: 'Camera permission denied by user.' };
      case 'NotFoundError':
      case 'DevicesNotFoundError':
        throw { code: CameraError.NO_CAMERA, message: 'No front-facing camera found on this device.' };
      case 'NotReadableError':
      case 'TrackStartError':
        throw { code: CameraError.CAMERA_BUSY, message: 'Camera is already in use by another application.' };
      default:
        throw { code: CameraError.UNKNOWN, message: `Camera error: ${err.message}` };
    }
  }
}

/**
 * Stops all tracks on a MediaStream and releases the camera hardware.
 * Safe to call multiple times or with null.
 * @param {MediaStream|null} stream
 */
export function stopCameraStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    track.stop();
  });
}
