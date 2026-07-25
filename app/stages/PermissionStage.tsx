"use client";

import { BrowserPanel } from "../components/BrowserPanel";
import { HighlightedHeading } from "../components/HighlightedHeading";
import { NeoButton } from "../components/NeoButton";

export function PermissionStage({
  demoMode,
  status,
  onRequestCamera,
  onDemo,
}: {
  demoMode: boolean;
  status: "idle" | "requesting" | "granted" | "denied" | "unavailable";
  onRequestCamera: () => void;
  onDemo: () => void;
}) {
  return (
    <main className="app-screen section-shell">
      <div className="stage-heading">
        <span className="step-kicker">STEP 1 / MOMENZA CAM</span>
        <HighlightedHeading as="h1" lines={[{ text: "YOUR CAMERA" }, { text: "YOUR CALL", tone: "yellow" }]} />
        <p>Momenza only reads the camera while Momenza Cam is open. In Solo Mode, frames are processed in this browser and are never uploaded.</p>
      </div>
      <div className="permission-layout">
        <BrowserPanel title="momenza-cam.permission" badge={demoMode ? "DEMO ON" : "PRIVATE"}>
          <div className="permission-visual">
            <div className="camera-shape"><span>●</span><i /></div>
            <span className="privacy-orbit privacy-orbit--one">LOCAL</span><span className="privacy-orbit privacy-orbit--two">NO CLOUD</span><span className="privacy-orbit privacy-orbit--three">YOU CONTROL IT</span>
          </div>
        </BrowserPanel>
        <div className="permission-copy">
          <div className="callout-card callout-card--green"><b>WHAT WE USE</b><span>Live camera frames for your photos and optional hand gestures.</span></div>
          <div className="callout-card callout-card--blue"><b>WHAT WE KEEP</b><span>Only the projects you explicitly save to this device.</span></div>
          <div className="callout-card callout-card--pink"><b>WHAT IF I SAY NO?</b><span>The generated demo journey remains completely usable.</span></div>
          {status === "denied" ? <p className="status-message status-message--error" role="alert">Camera access was declined. That&apos;s okay—demo mode has the full experience.</p> : null}
          {status === "unavailable" ? <p className="status-message status-message--error" role="alert">No camera is available in this browser. Demo mode is ready instead.</p> : null}
          <div className="button-stack">
            <NeoButton tone="yellow" icon="●" onClick={onRequestCamera} disabled={status === "requesting"}>{status === "requesting" ? "Asking for permission…" : status === "granted" ? "Camera ready—continue" : status === "denied" || status === "unavailable" ? "Retry camera access" : "Use my camera"}</NeoButton>
            <NeoButton tone="white" icon="▶" onClick={onDemo}>Continue with demo mode</NeoButton>
          </div>
          <p className="microcopy">You can revoke camera permission in browser settings at any time.</p>
        </div>
      </div>
    </main>
  );
}
