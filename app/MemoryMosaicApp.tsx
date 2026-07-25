"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppTopbar } from "./components/AppTopbar";
import { recommendDifficulty } from "./lib/adaptive";
import type { PuzzleSize } from "./lib/puzzle";
import { saveProject } from "./lib/storage";
import { stopMediaStream } from "./lib/cameraStream";
import { DEFAULT_SETTINGS, normalizeSettings } from "./lib/settings";
import { ArchiveStage } from "./stages/ArchiveStage";
import { CalibrationStage } from "./stages/CalibrationStage";
import { CameraStage } from "./stages/CameraStage";
import { EditorStage } from "./stages/EditorStage";
import { ExportStage } from "./stages/ExportStage";
import { LandingStage } from "./stages/LandingStage";
import { PermissionStage } from "./stages/PermissionStage";
import { PuzzleStage } from "./stages/PuzzleStage";
import { SetupStage } from "./stages/SetupStage";
import { TogetherStage } from "./stages/TogetherStage";
import type { EditorSnapshot } from "./lib/editorHistory";
import type { MemoryProject, ProjectSettings, PuzzleResult, Stage } from "./types";

function newProjectId() {
  return `momenza-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

export default function MemoryMosaicApp() {
  const [stage, setStage] = useState<Stage>("landing");
  const [demoMode, setDemoMode] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<"idle" | "requesting" | "granted" | "denied" | "unavailable">("idle");
  const [cameraError, setCameraError] = useState("");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [calibrationCompleted, setCalibrationCompleted] = useState(0);
  const [settings, setSettings] = useState<ProjectSettings>(DEFAULT_SETTINGS);
  const [photos, setPhotos] = useState<string[]>([]);
  const [puzzleResults, setPuzzleResults] = useState<PuzzleResult[]>([]);
  const [editorSnapshot, setEditorSnapshot] = useState<EditorSnapshot>({ decorations: [], background: "#ffd84d", frame: "#111111" });
  const [project, setProject] = useState<MemoryProject | null>(null);
  const [offline, setOffline] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraRequestRef = useRef<Promise<MediaStream> | null>(null);

  const goTo = useCallback((next: Stage) => {
    setStage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const stopCamera = useCallback(() => {
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    setStream(null);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.momenzaReady = "true";
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const updateConnection = () => setOffline(!navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      delete document.documentElement.dataset.momenzaReady;
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
      stopMediaStream(streamRef.current);
    };
  }, []);

  const begin = (demo: boolean) => {
    stopCamera();
    setDemoMode(demo);
    setCameraStatus("idle");
    setCameraError("");
    setCalibrationCompleted(0);
    setPhotos([]);
    setPuzzleResults([]);
    setEditorSnapshot({ decorations: [], background: "#ffd84d", frame: "#111111" });
    setProject(null);
    goTo("permission");
  };

  const requestCamera = async () => {
    if (cameraStatus === "granted" && stream) {
      goTo("calibration");
      return;
    }
    if (cameraRequestRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus("unavailable");
      return;
    }
    setCameraStatus("requesting");
    try {
      cameraRequestRef.current = navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      const nextStream = await cameraRequestRef.current;
      streamRef.current = nextStream;
      setStream(nextStream);
      setDemoMode(false);
      setCameraStatus("granted");
      goTo("calibration");
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      setCameraStatus(name === "NotFoundError" || name === "NotReadableError" ? "unavailable" : "denied");
    } finally {
      cameraRequestRef.current = null;
    }
  };

  const continueDemo = () => {
    stopCamera();
    setDemoMode(true);
    goTo("calibration");
  };

  const puzzleSize: PuzzleSize = settings.puzzleSize;
  const recommendation = useMemo(() => recommendDifficulty(puzzleResults), [puzzleResults]);

  const finishPuzzle = (result: PuzzleResult) => {
    setPuzzleResults((items) => [...items, result]);
    goTo("editor");
  };

  const finishEditor = async (snapshot: EditorSnapshot) => {
    const now = new Date();
    const nextProject: MemoryProject = {
      id: project?.id ?? newProjectId(),
      title: project?.title ?? `Momenza · ${now.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`,
      createdAt: project?.createdAt ?? now.toISOString(),
      updatedAt: now.toISOString(),
      settings,
      photos,
      decorations: snapshot.decorations,
      drawing: snapshot.drawing,
      background: snapshot.background,
      frame: snapshot.frame,
      puzzleResults,
    };
    setEditorSnapshot(snapshot);
    setProject(nextProject);
    try {
      await saveProject(nextProject);
    } catch {
      // Export remains available even when browser storage is unavailable or full.
    }
    stopCamera();
    goTo("export");
  };

  const openProject = (saved: MemoryProject) => {
    stopCamera();
    setProject(saved);
    setSettings(normalizeSettings(saved.settings));
    setPhotos(saved.photos);
    setPuzzleResults(saved.puzzleResults);
    setEditorSnapshot({ decorations: saved.decorations, drawing: saved.drawing, background: saved.background ?? "#ffd84d", frame: saved.frame ?? "#111111" });
    goTo("export");
  };

  const home = () => {
    stopCamera();
    goTo("landing");
  };

  return (
    <div className={`site-root ${stage !== "landing" ? "site-root--journey" : ""} ${settings.highContrast ? "high-contrast" : ""}`}>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      {offline ? <div className="offline-banner" role="status">Offline mode: the local demo and saved projects still work.</div> : null}
      {stage !== "landing" ? <AppTopbar stage={stage} highContrast={settings.highContrast} onToggleContrast={() => setSettings((value) => ({ ...value, highContrast: !value.highContrast }))} onHome={home} onArchive={() => { stopCamera(); goTo("archive"); }} /> : null}
      <div id="main-content">
        {stage === "landing" ? <LandingStage onStart={() => begin(false)} onTogether={() => goTo("together")} onDemo={() => begin(true)} onArchive={() => goTo("archive")} /> : null}
        {stage === "permission" ? <PermissionStage demoMode={demoMode} status={cameraStatus} onRequestCamera={() => void requestCamera()} onDemo={continueDemo} /> : null}
        {stage === "calibration" ? <CalibrationStage demoMode={demoMode} stream={stream} completed={calibrationCompleted} onConfirm={() => setCalibrationCompleted((value) => Math.min(3, value + 1))} onFinish={() => goTo("setup")} /> : null}
        {stage === "setup" ? <SetupStage settings={settings} onChange={setSettings} onContinue={() => goTo("camera")} /> : null}
        {stage === "camera" ? <CameraStage demoMode={demoMode} stream={stream} layout={settings.layout} photos={photos} onPhotosChange={setPhotos} onContinue={() => { stopCamera(); goTo("puzzle"); }} onCameraError={setCameraError} /> : null}
        {stage === "camera" && cameraError ? <div className="global-toast" role="alert">{cameraError}<button onClick={() => setCameraError("")}>Dismiss</button></div> : null}
        {stage === "puzzle" ? <PuzzleStage photo={photos[0]} size={puzzleSize} demoMode={demoMode} recommendation={recommendation} onFinish={finishPuzzle} /> : null}
        {stage === "editor" ? <EditorStage photos={photos} layout={settings.layout} filter={settings.filter} onFilterChange={(filter) => setSettings((value) => ({ ...value, filter }))} initialSnapshot={editorSnapshot} onFinish={(snapshot) => void finishEditor(snapshot)} /> : null}
        {stage === "export" && project ? <ExportStage project={project} cameraPermission={cameraStatus} cameraRunning={Boolean(stream?.active)} onArchive={() => goTo("archive")} onEdit={() => goTo("editor")} /> : null}
        {stage === "archive" ? <ArchiveStage onNew={() => begin(true)} onOpen={openProject} /> : null}
        {stage === "together" ? <TogetherStage onExit={home} /> : null}
      </div>
    </div>
  );
}
