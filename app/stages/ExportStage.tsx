"use client";

import { useEffect, useMemo, useState } from "react";
import { BrowserPanel } from "../components/BrowserPanel";
import { HighlightedHeading } from "../components/HighlightedHeading";
import { NeoButton } from "../components/NeoButton";
import { downloadBlob, renderMemory, type ExportFormat } from "../lib/export";
import type { MemoryProject } from "../types";

export function ExportStage({
  project,
  cameraPermission,
  cameraRunning,
  onArchive,
  onEdit,
}: {
  project: MemoryProject;
  cameraPermission: string;
  cameraRunning: boolean;
  onArchive: () => void;
  onEdit: () => void;
}) {
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [status, setStatus] = useState("Project saved to this device.");
  const [storageUsage, setStorageUsage] = useState("Checking…");

  useEffect(() => {
    const estimate = async () => {
      if (!navigator.storage?.estimate) {
        setStorageUsage("Available");
        return;
      }
      const value = await navigator.storage.estimate();
      const megabytes = ((value.usage ?? 0) / 1024 / 1024).toFixed(1);
      setStorageUsage(`${megabytes} MB used by this origin`);
    };
    void estimate();
  }, []);

  const exportOptions = useMemo(() => [
    { id: "story" as const, icon: "▣", title: "High-resolution PNG", copy: "Full-quality keepsake for your camera roll.", label: "Download PNG" },
    { id: "square" as const, icon: "□", title: "Share-friendly square", copy: "A crisp 1:1 composition for social sharing.", label: "Download square" },
    { id: "strip" as const, icon: "▥", title: "Printable photo strip", copy: "Tall print layout with generous resolution.", label: "Download strip" },
  ], []);

  const exportFile = async (format: ExportFormat) => {
    setExporting(format);
    setStatus(`Preparing ${format} export…`);
    try {
      const blob = await renderMemory(project.photos, project.decorations, format, project.settings.layout, project.drawing, project.background, project.frame, project.settings.filter);
      const timestamp = project.updatedAt.replace(/\D/g, "").slice(0, 14);
      downloadBlob(blob, `momenza-memory-${timestamp}.png`);
      setStatus("Export ready. Your download should begin now.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Export failed. Please try another format.");
    } finally {
      setExporting(null);
    }
  };

  return (
    <main className="app-screen section-shell export-screen">
      <div className="stage-heading stage-heading--compact">
        <span className="step-kicker">STEP 7 / PREVIEW & EXPORT</span>
        <HighlightedHeading as="h1" lines={[{ text: "YOUR MEMORY IS" }, { text: "READY TO GO", tone: "yellow" }]} />
        <p>Choose a download shape. The photo order, {project.settings.filter} Vibe Lab filter, captions, and decorations below are rendered on this device.</p>
      </div>
      <div className="export-layout">
        <BrowserPanel title="final-memory.preview" badge="LOCAL RENDER">
          <div className={`final-preview final-preview--${project.settings.layout}`} style={{ background: project.background, borderColor: project.frame }}>
            <div className={`final-preview-grid photo-filter--${project.settings.filter}`} data-testid={`final-filter-${project.settings.filter}`}>
              {project.photos.map((photo, index) => <img src={photo} alt={`Final Momenza frame ${index + 1}`} data-testid={`final-photo-${index + 1}`} key={index} />)}
            </div>
            {project.decorations.map((decoration) => <span key={decoration.id} className={`final-decoration final-decoration--${decoration.kind}`} style={{ left: `${decoration.x}%`, top: `${decoration.y}%`, transform: `translate(-50%, -50%) rotate(${decoration.rotation}deg) scale(${decoration.scale})`, color: decoration.color }}>{decoration.value}</span>)}
            {project.drawing ? <img className="drawing-layer" src={project.drawing} alt="Freehand drawing" /> : null}
            <b className="final-signature">MOMENZA / {new Date(project.createdAt).toLocaleDateString()}</b>
          </div>
        </BrowserPanel>
        <section className="export-options">
          {exportOptions.map((option) => (
            <article className="export-card" key={option.id}>
              <span>{option.icon}</span><div><h2>{option.title}</h2><p>{option.copy}</p></div>
              <NeoButton tone={option.id === "story" ? "pink" : option.id === "square" ? "blue" : "yellow"} compact onClick={() => void exportFile(option.id)} disabled={exporting !== null}>{exporting === option.id ? "Rendering…" : option.label}</NeoButton>
            </article>
          ))}
          <article className="export-card export-card--muted"><span>▶</span><div><h2>Momenza Reel</h2><p>Animated memory exports are on the next studio roadmap.</p></div><button disabled>COMING NEXT</button></article>
          <p className="status-message" role="status" aria-live="polite">{status}</p>
          <div className="button-row"><NeoButton tone="white" onClick={onEdit}>← Back to Remix Studio</NeoButton><NeoButton tone="green" onClick={onArchive}>Open Moment Vault →</NeoButton></div>
        </section>
      </div>

      <section className="privacy-dashboard">
        <div className="privacy-dashboard__heading"><span>PRIVACY HUB</span><h2>What&apos;s active right now</h2><p>A plain-language view of permissions, streams, and local storage.</p></div>
        <div className="privacy-metrics">
          <div><span className={cameraPermission === "granted" ? "status-dot status-dot--green" : "status-dot"} /><small>CAMERA PERMISSION</small><b>{cameraPermission}</b></div>
          <div><span className={cameraRunning ? "status-dot status-dot--pink" : "status-dot status-dot--green"} /><small>CAMERA STREAM</small><b>{cameraRunning ? "Running" : "Stopped"}</b></div>
          <div><span className="status-dot status-dot--green" /><small>MICROPHONE STREAM</small><b>Stopped</b></div>
          <div><span className="status-dot status-dot--blue" /><small>LOCAL STORAGE</small><b>{storageUsage}</b></div>
        </div>
        <p><b>NO NETWORK UPLOADS:</b> captured photos and recordings remain within browser-managed storage on this device.</p>
      </section>
    </main>
  );
}
