"use client";

import { useEffect, useRef, useState } from "react";
import { HighlightedHeading } from "../components/HighlightedHeading";
import { NeoButton } from "../components/NeoButton";
import { attachMediaStream } from "../lib/cameraStream";
import { startHandTracking, type GestureFeedback, type HandLandmark } from "../lib/gesture";

const CHECKS = [
  { id: "pinch", icon: "👌", title: "Pinch", copy: "Bring your thumb and index finger together." },
  { id: "palm", icon: "✋", title: "Open palm", copy: "Hold a relaxed open palm toward the camera." },
  { id: "range", icon: "↔", title: "Movement range", copy: "Move comfortably from side to side." },
] as const;

function drawLandmarks(canvas: HTMLCanvasElement, landmarks: HandLandmark[]) {
  const context = canvas.getContext("2d");
  if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ff5c9a";
  context.strokeStyle = "#ffd84d";
  context.lineWidth = Math.max(3, canvas.width / 220);
  landmarks.forEach((point, index) => {
    const x = (1 - point.x) * canvas.width;
    const y = point.y * canvas.height;
    if (index > 0) {
      const previous = landmarks[index - 1];
      context.beginPath();
      context.moveTo((1 - previous.x) * canvas.width, previous.y * canvas.height);
      context.lineTo(x, y);
      context.stroke();
    }
    context.beginPath();
    context.arc(x, y, Math.max(4, canvas.width / 170), 0, Math.PI * 2);
    context.fill();
  });
}

export function CalibrationStage({ demoMode, stream, completed, onConfirm, onFinish }: { demoMode: boolean; stream: MediaStream | null; completed: number; onConfirm: () => void; onFinish: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [previewError, setPreviewError] = useState("");
  const [retry, setRetry] = useState(0);
  const [trackingReady, setTrackingReady] = useState(demoMode);
  const [feedback, setFeedback] = useState<GestureFeedback>({
    gesture: "none",
    confidence: 0,
    readiness: demoMode ? 0.88 : 0,
    handDetected: demoMode,
    guidance: demoMode ? "Great tracking" : "No hand detected",
  });
  const current = CHECKS[Math.min(completed, CHECKS.length - 1)];
  const readiness = feedback.readiness;
  const readinessPercent = Math.round(readiness * 100);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream || demoMode) return;
    setPreviewError("");
    void attachMediaStream(video, stream).catch(() => setPreviewError("The live preview could not start. Check camera access, then retry."));
  }, [stream, demoMode, current.id, retry]);

  useEffect(() => {
    const video = videoRef.current;
    const overlay = overlayRef.current;
    if (!video || !overlay || !stream || demoMode) return;
    let stopTracking: (() => void) | undefined;
    let cancelled = false;
    const start = async () => {
      try {
        stopTracking = await startHandTracking(video, (nextFeedback) => {
          if (!cancelled) setFeedback(nextFeedback);
        }, (landmarks) => {
          if (cancelled) return;
          overlay.width = video.videoWidth || 1280;
          overlay.height = video.videoHeight || 720;
          drawLandmarks(overlay, landmarks);
        });
        if (!cancelled) setTrackingReady(true);
      } catch {
        if (!cancelled) setTrackingReady(false);
      }
    };
    void start();
    return () => { cancelled = true; stopTracking?.(); };
  }, [stream, demoMode]);

  return (
    <main className="app-screen section-shell calibration-screen" onKeyDown={(event) => event.code === "Space" && onConfirm()} tabIndex={-1}>
      <div className="stage-heading stage-heading--compact">
        <span className="step-kicker">STEP 2 / VIBE CHECK</span>
        <HighlightedHeading as="h1" lines={[{ text: "A QUICK" }, { text: "HANDSHAKE", tone: "pink" }]} />
        <p>Vibe Check — calibrate your hand gestures with three comfortable checks. Every gesture has an on-screen and keyboard alternative.</p>
      </div>
      <div className="calibration-grid">
        <section className="calibration-camera neo-card">
          <header><span className="live-dot" /> {demoMode ? "SIMULATED TRACKING" : trackingReady ? "HAND TRACKING" : "LIVE CAMERA"}<b>{readinessPercent}% HAND READINESS</b></header>
          <div className="hand-stage">
            {demoMode ? <div className="calibration-demo-art" aria-label="Simulated camera preview"><span>{current.icon}</span></div> : <video ref={videoRef} playsInline muted aria-label={`Live mirrored camera preview for ${current.title} calibration`} />}
            {!demoMode ? <canvas ref={overlayRef} className="landmark-overlay" aria-hidden="true" /> : null}
            <div className="tracking-frame" aria-hidden="true"><i /><i /><i /><i /></div>
            <div className="tracking-label">{completed >= 3 ? "VIBE CHECK COMPLETE" : `${current.title.toUpperCase()} — TRY NOW`}</div>
          </div>
          {previewError ? <div className="calibration-retry" role="alert"><span>{previewError}</span><NeoButton tone="yellow" compact onClick={() => setRetry((value) => value + 1)}>Retry preview</NeoButton></div> : null}
          <div className="confidence-meter" aria-label={`Hand readiness ${readinessPercent} percent`}><span style={{ width: `${readinessPercent}%` }} /></div>
          <p className="tracking-guidance" aria-live="polite">{completed >= 3 ? "All checks passed. Your alternatives remain available." : demoMode ? current.copy : feedback.guidance}</p>
        </section>
        <aside className="calibration-checklist">
          {CHECKS.map((check, index) => <div className={`calibration-item ${index < completed ? "is-complete" : index === completed ? "is-active" : ""}`} key={check.id}><span>{index < completed ? "✓" : index + 1}</span><div><b>{check.title}</b><small>{check.copy}</small></div><i>{index < completed ? "READY" : index === completed ? "TRY NOW" : "WAITING"}</i></div>)}
          {completed < 3 ? <NeoButton tone="blue" icon="✓" onClick={onConfirm}>Confirm {current.title.toLowerCase()}</NeoButton> : <NeoButton tone="green" icon="→" onClick={onFinish}>Finish Vibe Check</NeoButton>}
          <p className="keyboard-hint"><kbd>Space</kbd> confirms the current gesture</p>
        </aside>
      </div>
    </main>
  );
}
