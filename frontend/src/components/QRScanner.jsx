import { useEffect, useRef, useState, useCallback } from 'react';
import jsQR from 'jsqr';
import { useNavigate } from 'react-router-dom';
import { trackAnalyticsEvent } from '../services/api';

/**
 * QRScanner — Camera-based QR code reader using jsQR (pure JS, no native deps).
 *
 * Flow:
 *   1. Requests rear camera via getUserMedia
 *   2. Streams video to a hidden <video> element
 *   3. Every animation frame: captures a frame to <canvas> → runs jsQR
 *   4. On a valid exhibit URL → navigates; on invalid → shows error for 2s
 */
export default function QRScanner({ onClose }) {
  const videoRef   = useRef(null);
  const canvasRef  = useRef(null);
  const streamRef  = useRef(null);
  const rafRef     = useRef(null);

  const [status, setStatus]   = useState('starting');  // starting | scanning | error | success
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  // ── Parse exhibit ID from QR text ──────────────────────────────────────────
  function parseExhibitId(text) {
    // Accepts: full URL (https://…/exhibit/4), path (/exhibit/4), or bare ID (4)
    const urlMatch = text.match(/\/exhibit\/(\w+)/);
    if (urlMatch) return urlMatch[1];
    if (/^\d+$/.test(text.trim())) return text.trim();
    return null;
  }

  // ── Stop camera + cancel scan loop ─────────────────────────────────────────
  const stopCamera = useCallback(() => {
    if (rafRef.current)  cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  // ── Main scan loop (runs every rAF) ────────────────────────────────────────
  const tick = useCallback(function tickFn() {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(tickFn);
      return;
    }

    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code      = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: 'dontInvert',
    });

    if (code) {
      const exhibitId = parseExhibitId(code.data);
      if (exhibitId) {
        setStatus('success');
        stopCamera();
        trackAnalyticsEvent('qr_scan', { exhibitId, source: 'in_app_scanner' });
        setTimeout(() => {
          onClose();
          navigate(`/exhibit/${exhibitId}`);
        }, 500);
      } else {
        // Valid QR but wrong content — show error then resume
        setStatus('error');
        setErrorMsg('Not a MuseXplore QR code. Please scan an exhibit QR code.');
        setTimeout(() => {
          setStatus('scanning');
          rafRef.current = requestAnimationFrame(tickFn);
        }, 2000);
        return;
      }
    } else {
      rafRef.current = requestAnimationFrame(tickFn);
    }
  }, [navigate, onClose, stopCamera]);

  // ── Start camera on mount ──────────────────────────────────────────────────
  useEffect(() => {
    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setErrorMsg('Camera access is not supported in this browser.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        streamRef.current      = stream;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStatus('scanning');
        rafRef.current = requestAnimationFrame(tick);
      } catch (err) {
        setStatus('error');
        if (err.name === 'NotAllowedError') {
          setErrorMsg('Camera permission denied. Please allow camera access and try again.');
        } else if (err.name === 'NotFoundError') {
          setErrorMsg('No camera found on this device.');
        } else {
          setErrorMsg(`Camera error: ${err.message}`);
        }
      }
    }
    startCamera();
    return () => stopCamera();
  }, [tick, stopCamera]);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="QR Code Scanner"
    >
      <div className="w-full max-w-sm flex flex-col gap-5">

        {/* Header */}
        <div className="text-center">
          <h2 className="text-2xl font-black text-white mb-1">Scan QR Code</h2>
          <p className="text-sm text-white/60">
            Point your camera at an exhibit QR code
          </p>
        </div>

        {/* Viewfinder */}
        <div className="relative rounded-3xl overflow-hidden bg-black
          border-2 border-primary-500 shadow-glow shadow-primary-500/40"
          style={{ aspectRatio: '1' }}>

          {/* Live camera feed */}
          <video
            ref={videoRef}
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
            style={{ display: status === 'error' ? 'none' : 'block' }}
          />

          {/* Hidden canvas used by jsQR */}
          <canvas ref={canvasRef} className="hidden" />

          {/* Corner brackets */}
          {status === 'scanning' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-56 h-56">
                {/* TL */}
                <span className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-primary-400 rounded-tl-xl" />
                {/* TR */}
                <span className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-primary-400 rounded-tr-xl" />
                {/* BL */}
                <span className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-primary-400 rounded-bl-xl" />
                {/* BR */}
                <span className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-primary-400 rounded-br-xl" />
                {/* Laser line */}
                <div className="absolute left-0 right-0 h-0.5 bg-primary-400/70 animate-scan-line" />
              </div>
            </div>
          )}

          {/* Starting overlay */}
          {status === 'starting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/60">
              <div className="w-10 h-10 rounded-full border-4 border-white/20 border-t-white animate-spin" />
              <p className="text-white text-sm font-semibold">Starting camera…</p>
            </div>
          )}

          {/* Error overlay */}
          {status === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 bg-red-950">
              <span className="text-5xl">⚠️</span>
              <p className="text-white font-bold text-center text-sm">{errorMsg}</p>
            </div>
          )}

          {/* Success flash */}
          {status === 'success' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-green-900/90">
              <span className="text-5xl animate-bounce">✅</span>
              <p className="text-white font-bold">QR Code Detected!</p>
              <p className="text-white/70 text-sm">Opening exhibit…</p>
            </div>
          )}
        </div>

        {/* Status text */}
        {status === 'scanning' && (
          <div className="flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <p className="text-white/70 text-sm font-medium">Camera active — scanning for QR codes</p>
          </div>
        )}

        {/* Tips */}
        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: '💡', tip: 'Ensure good lighting' },
            { icon: '📐', tip: 'Centre the QR in frame' },
          ].map(({ icon, tip }) => (
            <div key={tip} className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2.5">
              <span className="text-lg flex-shrink-0">{icon}</span>
              <p className="text-white/60 text-xs">{tip}</p>
            </div>
          ))}
        </div>

        {/* Cancel */}
        <button
          onClick={() => { stopCamera(); onClose(); }}
          className="w-full py-4 rounded-xl bg-white/10 text-white font-bold
            hover:bg-white/20 transition-all duration-200 border border-white/15
            active:scale-95"
        >
          Cancel
        </button>

      </div>
    </div>
  );
}
