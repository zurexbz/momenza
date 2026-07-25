"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserPanel } from "../components/BrowserPanel";
import { HighlightedHeading } from "../components/HighlightedHeading";
import { NeoButton } from "../components/NeoButton";
import { attachMediaStream } from "../lib/cameraStream";
import { GESTURE_THRESHOLDS, startHandTracking, type GestureFeedback } from "../lib/gesture";
import { photoCountForLayout } from "../lib/layouts";
import { movePhoto } from "../lib/photoOrder";
import type { LayoutChoice } from "../types";

function generateDemoPhoto(index: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 900;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const palettes = [["#ffd84d", "#ff5c9a", "#4d96ff"], ["#4d96ff", "#75d86a", "#ffd84d"], ["#ff5c9a", "#fffdf5", "#75d86a"], ["#75d86a", "#4d96ff", "#ff5c9a"]];
  const [background, foreground, accent] = palettes[index % palettes.length];
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = accent;
  context.beginPath();
  context.arc(915 - index * 32, 190 + index * 20, 175, 0, Math.PI * 2);
  context.fill();
  context.save();
  context.translate(560, 495);
  context.rotate(((index - 1) * 7 * Math.PI) / 180);
  context.fillStyle = "#111111";
  context.fillRect(-220, -230, 440, 530);
  context.fillStyle = foreground;
  context.fillRect(-205, -215, 410, 500);
  context.fillStyle = "#111111";
  context.beginPath();
  context.arc(0, -75, 110, 0, Math.PI * 2);
  context.fill();
  context.fillRect(-145, 55, 290, 205);
  context.fillStyle = "#fffdf5";
  context.beginPath();
  context.arc(-38, -92, 12, 0, Math.PI * 2);
  context.arc(38, -92, 12, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#fffdf5";
  context.lineWidth = 12;
  context.beginPath();
  context.arc(0, -60, 48, 0.15, Math.PI - 0.15);
  context.stroke();
  context.restore();
  context.fillStyle = "#111111";
  context.font = "900 44px Arial";
  context.fillText(`MOMENZA FRAME 0${index + 1}`, 58, 820);
  return canvas.toDataURL("image/jpeg", 0.92);
}

export function CameraStage({ demoMode, stream, layout, photos, onPhotosChange, onContinue, onCameraError }: { demoMode: boolean; stream: MediaStream | null; layout: LayoutChoice; photos: string[]; onPhotosChange: (photos: string[]) => void; onContinue: () => void; onCameraError: (message: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastGestureRef = useRef(0);
  const [feedback, setFeedback] = useState<GestureFeedback>({ gesture: "none", confidence: 0, readiness: 0, handDetected: false, guidance: "No hand detected" });
  const [trackingState, setTrackingState] = useState<"idle" | "loading" | "ready" | "failed">(demoMode ? "ready" : "idle");
  const [countdown, setCountdown] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [lastOrder, setLastOrder] = useState<string[] | null>(null);
  const target = photoCountForLayout(layout);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream || demoMode) return;
    void attachMediaStream(video, stream).catch(() => onCameraError("The Momenza Cam preview could not start. Retry from the camera check."));
  }, [stream, demoMode, onCameraError]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !stream || demoMode) return;
    let stopTracking: (() => void) | undefined;
    let cancelled = false;
    setTrackingState("loading");
    const start = async () => {
      try {
        stopTracking = await startHandTracking(video, (next) => { if (!cancelled) setFeedback(next); });
        if (!cancelled) setTrackingState("ready");
      } catch {
        if (!cancelled) setTrackingState("failed");
      }
    };
    void start();
    return () => { cancelled = true; stopTracking?.(); };
  }, [stream, demoMode]);

  const takeFrame = useCallback(async () => {
    if (busy || photos.length >= target) return;
    setBusy(true);
    setLastOrder(null);
    for (const number of [3, 2, 1]) {
      setCountdown(number);
      await new Promise((resolve) => window.setTimeout(resolve, demoMode ? 240 : 650));
    }
    setCountdown(null);
    let source = "";
    if (demoMode) source = generateDemoPhoto(photos.length);
    else {
      const video = videoRef.current;
      if (!video || video.videoWidth === 0) {
        onCameraError("The camera is still warming up. Try again in a moment.");
        setBusy(false);
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0);
      source = canvas.toDataURL("image/jpeg", 0.92);
    }
    onPhotosChange([...photos, source]);
    setBusy(false);
  }, [busy, demoMode, onCameraError, onPhotosChange, photos, target]);

  useEffect(() => {
    if (feedback.gesture !== "pinch" || feedback.confidence < GESTURE_THRESHOLDS.confidence) return;
    const now = Date.now();
    if (now - lastGestureRef.current < GESTURE_THRESHOLDS.cooldownMs) return;
    lastGestureRef.current = now;
    void takeFrame();
  }, [feedback, takeFrame]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.code === "Space" && !(event.target instanceof HTMLInputElement)) {
        event.preventDefault();
        void takeFrame();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [takeFrame]);

  const reorder = (from: number, to: number) => {
    if (from === to || !photos[from] || !photos[to]) { setSelectedIndex(null); return; }
    setLastOrder([...photos]);
    onPhotosChange(movePhoto(photos, from, to));
    setSelectedIndex(null);
  };

  const remove = (index: number) => {
    setLastOrder(null);
    setSelectedIndex(null);
    onPhotosChange(photos.filter((_, photoIndex) => photoIndex !== index));
  };

  return (
    <main className="app-screen section-shell camera-screen">
      <div className="stage-heading stage-heading--compact">
        <span className="step-kicker">STEP 4 / MOMENZA CAM</span>
        <HighlightedHeading as="h1" lines={[{ text: "GIVE US YOUR" }, { text: "BEST FRAME", tone: "yellow" }]} />
        <p>Pinch, press Space, tap the preview, or use the capture button. Reorder every frame before Puzzle Rush; exports preserve natural, non-mirrored text.</p>
      </div>
      <div className="camera-layout">
        <BrowserPanel title={demoMode ? "momenza-cam.demo" : "momenza-cam.local"} badge={`${photos.length} / ${target} CAPTURED`} className="camera-panel">
          <button className="camera-view" onClick={() => void takeFrame()} aria-label="Capture photo">
            {demoMode ? <div className="demo-camera-art"><div className="demo-face"><i /><i /><b /></div><span>DEMO SUBJECT</span></div> : <video ref={videoRef} playsInline muted aria-label="Live mirrored Momenza Cam preview" />}
            <span className="camera-corner camera-corner--one" /><span className="camera-corner camera-corner--two" /><span className="camera-corner camera-corner--three" /><span className="camera-corner camera-corner--four" />
            {countdown ? <span className="countdown" aria-live="assertive">{countdown}</span> : null}
            <span className="camera-instruction">{busy ? "HOLD THAT POSE…" : photos.length >= target ? "ALL FRAMES READY" : "PINCH OR TAP TO CAPTURE"}</span>
          </button>
        </BrowserPanel>
        <aside className="capture-sidebar">
          <div className={`gesture-status gesture-status--${trackingState}`}><span className="gesture-symbol">{feedback.gesture === "pinch" ? "👌" : "✋"}</span><div><small>HAND READINESS</small><b>{demoMode ? "Demo alternative ready" : trackingState === "failed" ? "Tracking unavailable" : feedback.guidance}</b><em>{trackingState === "failed" ? "Use Space, touch, or the button" : `${Math.round((demoMode ? 0.88 : feedback.readiness) * 100)}% ready`}</em></div></div>
          <div className="capture-slots" aria-label="Reorder captured photos">
            {Array.from({ length: target }, (_, index) => {
              const filled = Boolean(photos[index]);
              const selected = selectedIndex === index;
              return (
                <div key={index} className={`capture-slot ${filled ? "is-filled" : ""} ${selected ? "is-selected" : ""} ${selectedIndex !== null && selectedIndex !== index && filled ? "is-destination" : ""}`} draggable={filled} onDragStart={() => setDragIndex(index)} onDragEnd={() => setDragIndex(null)} onDragOver={(event) => filled && event.preventDefault()} onDrop={() => { if (dragIndex !== null) reorder(dragIndex, index); setDragIndex(null); }}>
                  <span className="slot-number">{String(index + 1).padStart(2, "0")}</span>
                  {filled ? <img src={photos[index]} alt={`Captured Momenza frame in position ${index + 1}`} /> : <span className="empty-slot-label">EMPTY</span>}
                  {filled ? <div className="slot-controls"><button onClick={() => setSelectedIndex(selected ? null : index)} aria-label={`Select frame ${index + 1} to move`} aria-pressed={selected}>↕</button><button onClick={() => reorder(index, index - 1)} disabled={index === 0} aria-label={`Move frame ${index + 1} left`}>←</button><button onClick={() => reorder(index, index + 1)} disabled={index === photos.length - 1} aria-label={`Move frame ${index + 1} right`}>→</button><button onClick={() => remove(index)} aria-label={`Retake frame ${index + 1}`}>×</button></div> : null}
                  {selectedIndex !== null && selectedIndex !== index && filled ? <button className="slot-destination" onClick={() => reorder(selectedIndex, index)} aria-label={`Move selected frame to position ${index + 1}`}>PLACE {index + 1}</button> : null}
                </div>
              );
            })}
          </div>
          <div className="reorder-status" aria-live="polite">{selectedIndex === null ? "Drag a photo, or select it and choose a destination." : `Frame ${selectedIndex + 1} selected. Choose a destination.`}{lastOrder ? <button onClick={() => { onPhotosChange(lastOrder); setLastOrder(null); setSelectedIndex(null); }}>Undo reorder</button> : null}</div>
          <NeoButton tone="pink" icon="●" onClick={() => void takeFrame()} disabled={busy || photos.length >= target}>{busy ? "Counting down…" : "Capture frame"}</NeoButton>
          <NeoButton tone="green" icon="→" onClick={onContinue} disabled={photos.length < target}>Start Puzzle Rush</NeoButton>
          <p className="keyboard-hint"><kbd>Space</kbd> capture · arrow buttons reorder</p>
        </aside>
      </div>
    </main>
  );
}
