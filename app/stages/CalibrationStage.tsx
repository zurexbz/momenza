"use client";

import { NeoButton } from "../components/NeoButton";

const CHECKS = [
  { id: "pinch", icon: "👌", title: "Pinch", copy: "Bring your thumb and index finger together." },
  { id: "palm", icon: "✋", title: "Open palm", copy: "Hold a relaxed open palm toward the camera." },
  { id: "range", icon: "↔", title: "Movement range", copy: "Move comfortably from side to side." },
] as const;

export function CalibrationStage({
  demoMode,
  completed,
  onConfirm,
  onFinish,
}: {
  demoMode: boolean;
  completed: number;
  onConfirm: () => void;
  onFinish: () => void;
}) {
  const current = CHECKS[Math.min(completed, CHECKS.length - 1)];
  const confidence = completed >= 3 ? 94 : 58 + completed * 12;
  return (
    <main className="app-screen section-shell calibration-screen" onKeyDown={(event) => event.code === "Space" && onConfirm()} tabIndex={-1}>
      <div className="stage-heading stage-heading--compact">
        <span className="step-kicker">STEP 2 / GESTURE CALIBRATION</span>
        <h1>A QUICK <mark className="highlight-pink">HANDSHAKE.</mark></h1>
        <p>Three comfortable checks help tune feedback. Every gesture has an on-screen and keyboard alternative.</p>
      </div>
      <div className="calibration-grid">
        <section className="calibration-camera neo-card">
          <header><span className="live-dot" /> {demoMode ? "SIMULATED TRACKING" : "HAND TRACKING"}<b>{confidence}% CONFIDENCE</b></header>
          <div className="hand-stage">
            <div className="tracking-frame"><span>{current.icon}</span><i /><i /><i /><i /></div>
            <div className="tracking-label">{completed >= 3 ? "CALIBRATION COMPLETE" : `${current.title.toUpperCase()} DETECTED?`}</div>
          </div>
          <div className="confidence-meter" aria-label={`Tracking confidence ${confidence} percent`}><span style={{ width: `${confidence}%` }} /></div>
          <p aria-live="polite">{completed >= 3 ? "All checks passed. Your alternatives remain available." : current.copy}</p>
        </section>
        <aside className="calibration-checklist">
          {CHECKS.map((check, index) => (
            <div className={`calibration-item ${index < completed ? "is-complete" : index === completed ? "is-active" : ""}`} key={check.id}>
              <span>{index < completed ? "✓" : index + 1}</span><div><b>{check.title}</b><small>{check.copy}</small></div><i>{index < completed ? "READY" : index === completed ? "TRY NOW" : "WAITING"}</i>
            </div>
          ))}
          {completed < 3 ? (
            <NeoButton tone="blue" icon="✓" onClick={onConfirm}>Confirm {current.title.toLowerCase()}</NeoButton>
          ) : (
            <NeoButton tone="green" icon="→" onClick={onFinish}>Finish calibration</NeoButton>
          )}
          <p className="keyboard-hint"><kbd>Space</kbd> confirms the current gesture</p>
        </aside>
      </div>
    </main>
  );
}
