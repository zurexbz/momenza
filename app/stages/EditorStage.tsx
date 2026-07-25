"use client";

import { useEffect, useRef, useState } from "react";
import { HighlightedHeading } from "../components/HighlightedHeading";
import { NeoButton } from "../components/NeoButton";
import { commitHistory, createHistory, redoHistory, undoHistory, type EditorSnapshot } from "../lib/editorHistory";
import type { Decoration, DecorationKind, FilterChoice, LayoutChoice } from "../types";

const COLORS = ["#ff5c9a", "#ffd84d", "#4d96ff", "#75d86a", "#fffdf5"];
const FILTERS: { id: FilterChoice; label: string }[] = [
  { id: "normal", label: "Original" },
  { id: "warm", label: "Warm" },
  { id: "mono", label: "Monochrome" },
  { id: "contrast", label: "High Contrast" },
];

function makeDecoration(kind: DecorationKind, value: string, color = "#fffdf5"): Decoration {
  return {
    id: `${kind}-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    kind,
    value,
    x: 50,
    y: 50,
    scale: 1,
    rotation: kind === "sticker" ? -8 : 0,
    color,
  };
}

export function EditorStage({
  photos,
  layout,
  filter,
  onFilterChange,
  initialSnapshot,
  onFinish,
}: {
  photos: string[];
  layout: LayoutChoice;
  filter: FilterChoice;
  onFilterChange: (filter: FilterChoice) => void;
  initialSnapshot?: EditorSnapshot;
  onFinish: (snapshot: EditorSnapshot) => void;
}) {
  const [history, setHistory] = useState(() => createHistory(initialSnapshot ?? { decorations: [], background: "#ffd84d", frame: "#111111" }));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [caption, setCaption] = useState("THIS ONE FELT LIKE SUMMER");
  const [zoom, setZoom] = useState(1);
  const [drawMode, setDrawMode] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; originX: number; originY: number; snapshot: EditorSnapshot } | null>(null);
  const [voiceState, setVoiceState] = useState<"idle" | "requesting" | "recording" | "ready" | "denied" | "unsupported">("idle");
  const [voiceUrl, setVoiceUrl] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const voiceStreamRef = useRef<MediaStream | null>(null);

  const current = history.present;
  const selected = current.decorations.find((item) => item.id === selectedId);

  useEffect(() => () => {
    voiceStreamRef.current?.getTracks().forEach((track) => track.stop());
    if (voiceUrl) URL.revokeObjectURL(voiceUrl);
  }, [voiceUrl]);

  const apply = (next: EditorSnapshot) => setHistory((value) => commitHistory(value, next));
  const add = (decoration: Decoration) => {
    apply({ ...current, decorations: [...current.decorations, decoration] });
    setSelectedId(decoration.id);
  };
  const updateSelected = (patch: Partial<Decoration>) => {
    if (!selectedId) return;
    apply({ ...current, decorations: current.decorations.map((item) => (item.id === selectedId ? { ...item, ...patch } : item)) });
  };
  const removeSelected = () => {
    if (!selectedId) return;
    apply({ ...current, decorations: current.decorations.filter((item) => item.id !== selectedId) });
    setSelectedId(null);
  };

  const startVoice = async () => {
    if (!("MediaRecorder" in window) || !navigator.mediaDevices?.getUserMedia) {
      setVoiceState("unsupported");
      return;
    }
    setVoiceState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      voiceStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => event.data.size && chunksRef.current.push(event.data);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setVoiceUrl(URL.createObjectURL(blob));
        setVoiceState("ready");
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      setVoiceState("recording");
    } catch {
      setVoiceState("denied");
    }
  };

  const stopVoice = () => recorderRef.current?.state === "recording" && recorderRef.current.stop();

  const canvasPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const bounds = canvas.getBoundingClientRect();
    return { x: ((event.clientX - bounds.left) / bounds.width) * canvas.width, y: ((event.clientY - bounds.top) / bounds.height) * canvas.height };
  };

  const startDrawing = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawMode) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = canvasPoint(event);
    context.strokeStyle = "#ff5c9a";
    context.lineWidth = 14;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.beginPath();
    context.moveTo(point.x, point.y);
    setDrawing(true);
  };

  const continueDrawing = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const context = canvasRef.current?.getContext("2d");
    if (!context) return;
    const point = canvasPoint(event);
    context.lineTo(point.x, point.y);
    context.stroke();
  };

  const finishDrawing = () => {
    if (!drawing) return;
    setDrawing(false);
    const data = canvasRef.current?.toDataURL("image/png");
    if (data) apply({ ...current, drawing: data });
  };

  const moveDecoration = (event: React.PointerEvent<HTMLButtonElement>, decoration: Decoration) => {
    if (drawMode) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedId(decoration.id);
    setDrag({ id: decoration.id, x: event.clientX, y: event.clientY, originX: decoration.x, originY: decoration.y, snapshot: current });
  };

  const dragDecoration = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!drag) return;
    const bounds = event.currentTarget.parentElement?.getBoundingClientRect();
    if (!bounds) return;
    const x = Math.min(96, Math.max(4, drag.originX + ((event.clientX - drag.x) / bounds.width) * 100));
    const y = Math.min(96, Math.max(4, drag.originY + ((event.clientY - drag.y) / bounds.height) * 100));
    setHistory((value) => ({ ...value, present: { ...value.present, decorations: value.present.decorations.map((item) => (item.id === drag.id ? { ...item, x, y } : item)) } }));
  };

  const finishDrag = () => {
    if (!drag) return;
    setHistory((value) => ({ past: [...value.past, drag.snapshot].slice(-40), present: value.present, future: [] }));
    setDrag(null);
  };

  return (
    <main className="app-screen editor-screen">
      <div className="section-shell stage-heading stage-heading--compact">
        <span className="step-kicker">STEP 6 / REMIX STUDIO</span>
        <HighlightedHeading as="h1" lines={[{ text: "MAKE IT FEEL" }, { text: "LIKE YOURS", tone: "pink" }]} />
        <p>Tap a layer to move it. Use the controls to scale, rotate, recolor, or remove it.</p>
      </div>
      <div className="editor-toolbar" aria-label="Remix Studio tools">
        <div className="toolbar-group"><b>ADD</b><button onClick={() => add(makeDecoration("caption", caption, "#fffdf5"))}>Aa Caption</button><button onClick={() => add(makeDecoration("date", new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }).toUpperCase(), "#ffd84d"))}>▣ Date</button><button onClick={() => add(makeDecoration("shape", "●", "#4d96ff"))}>● Shape</button></div>
        <div className="toolbar-group"><b>STICKERS</b>{["★", "♥", "☺", "✦"].map((sticker) => <button key={sticker} onClick={() => add(makeDecoration("sticker", sticker, COLORS[Math.floor(Math.random() * 4)]))}>{sticker}</button>)}</div>
        <div className="toolbar-group"><b>HISTORY</b><button disabled={history.past.length === 0} onClick={() => setHistory((value) => undoHistory(value))}>↶ Undo</button><button disabled={history.future.length === 0} onClick={() => setHistory((value) => redoHistory(value))}>↷ Redo</button></div>
        <div className="toolbar-group"><b>VIEW</b><button onClick={() => setZoom((value) => Math.max(0.75, value - 0.1))}>−</button><span>{Math.round(zoom * 100)}%</span><button onClick={() => setZoom((value) => Math.min(1.4, value + 0.1))}>+</button></div>
      </div>

      <section className="vibe-lab section-shell" aria-labelledby="vibe-lab-heading">
        <div><span>VIBE LAB</span><h2 id="vibe-lab-heading">Choose the complete layout filter</h2><p>Filters are non-destructive: your original captures stay untouched, and every export uses the selected look.</p></div>
        <div className="vibe-filter-grid">
          {FILTERS.map((option) => <button key={option.id} className={filter === option.id ? "is-selected" : ""} onClick={() => onFilterChange(option.id)} aria-pressed={filter === option.id} aria-label={`Apply ${option.label} filter to the complete layout`}><span className={`vibe-filter-preview photo-filter--${option.id}`}>{photos[0] ? <img src={photos[0]} alt="" /> : null}</span><b>{option.label}</b><em>{filter === option.id ? "✓ SELECTED" : "APPLY"}</em></button>)}
        </div>
      </section>

      <div className="editor-layout section-shell">
        <aside className="editor-sidebar editor-sidebar--left neo-card">
          <h2>Creative kit</h2>
          <label className="field-label">Caption<input value={caption} maxLength={42} onChange={(event) => setCaption(event.target.value)} /></label>
          <div className="editor-action-grid"><button onClick={() => add(makeDecoration("caption", caption, "#fffdf5"))}>ADD TEXT</button><button className={drawMode ? "is-active" : ""} onClick={() => setDrawMode((value) => !value)}>✎ {drawMode ? "DRAWING ON" : "DOODLE"}</button></div>
          <h3>Mood label</h3>
          <div className="mood-grid">{["JOYFUL", "CHAOTIC", "COZY", "ICONIC"].map((mood) => <button key={mood} onClick={() => add(makeDecoration("mood", mood, "#111111"))}>{mood}</button>)}</div>
          <h3>Background</h3>
          <div className="color-row">{COLORS.map((color) => <button key={color} aria-label={`Set background ${color}`} className={current.background === color ? "is-selected" : ""} style={{ background: color }} onClick={() => apply({ ...current, background: color })} />)}</div>
          <h3>Frame</h3>
          <div className="color-row">{["#111111", "#ff5c9a", "#4d96ff", "#75d86a"].map((color) => <button key={color} aria-label={`Set frame ${color}`} className={current.frame === color ? "is-selected" : ""} style={{ background: color }} onClick={() => apply({ ...current, frame: color })} />)}</div>
          <h3>Voice note <span>OPTIONAL</span></h3>
          {voiceState === "recording" ? <NeoButton tone="pink" compact onClick={stopVoice}>■ Stop recording</NeoButton> : <NeoButton tone="white" compact onClick={() => void startVoice()} disabled={voiceState === "requesting"}>● {voiceState === "requesting" ? "Requesting…" : voiceState === "ready" ? "Record again" : "Record a note"}</NeoButton>}
          {voiceUrl ? <audio src={voiceUrl} controls aria-label="Recorded voice note" /> : null}
          {voiceState === "denied" || voiceState === "unsupported" ? <p className="microcopy" role="status">Microphone unavailable. Everything else still works.</p> : null}
        </aside>

        <section className="editor-canvas-shell" style={{ background: current.background }}>
          <div
            className={`memory-canvas memory-canvas--${layout}`}
            style={{ transform: `scale(${zoom})`, borderColor: current.frame }}
          >
            <div className={`memory-photo-grid photo-filter--${filter}`} data-testid={`editor-filter-${filter}`}>
              {photos.map((photo, index) => <img src={photo} alt={`Momenza frame ${index + 1}`} key={index} />)}
            </div>
            {current.decorations.map((decoration) => (
              <button
                key={decoration.id}
                className={`canvas-decoration canvas-decoration--${decoration.kind} ${selectedId === decoration.id ? "is-selected" : ""}`}
                style={{ left: `${decoration.x}%`, top: `${decoration.y}%`, transform: `translate(-50%, -50%) rotate(${decoration.rotation}deg) scale(${decoration.scale})`, color: decoration.color }}
                onPointerDown={(event) => moveDecoration(event, decoration)}
                onPointerMove={dragDecoration}
                onPointerUp={finishDrag}
                aria-label={`Select and move ${decoration.kind} ${decoration.value}`}
              >{decoration.value}</button>
            ))}
            {current.drawing ? <img className="drawing-layer" src={current.drawing} alt="Your freehand drawing" /> : null}
            <canvas
              ref={canvasRef}
              className={`drawing-canvas ${drawMode ? "is-active" : ""}`}
              width={900}
              height={900}
              aria-label="Freehand drawing layer"
              onPointerDown={startDrawing}
              onPointerMove={continueDrawing}
              onPointerUp={finishDrawing}
              onPointerCancel={finishDrawing}
            />
            <span className="memory-signature">MOMENZA / REMIX STUDIO</span>
          </div>
        </section>

        <aside className="editor-sidebar editor-sidebar--right neo-card">
          <div className="layers-heading"><h2>Layers</h2><span>{current.decorations.length + (current.drawing ? 1 : 0)}</span></div>
          <div className="layers-list">
            {current.decorations.length === 0 ? <p>Add text, moods, or stickers to begin.</p> : current.decorations.map((item, index) => <button className={selectedId === item.id ? "is-selected" : ""} onClick={() => setSelectedId(item.id)} key={item.id}><span>{item.kind === "sticker" ? item.value : "▤"}</span><div><b>{item.kind}</b><small>{item.value}</small></div><em>{index + 1}</em></button>)}
          </div>
          {selected ? <div className="layer-controls"><h3>Selected layer</h3><label>Scale <input type="range" min="0.5" max="2" step="0.05" value={selected.scale} onChange={(event) => updateSelected({ scale: Number(event.target.value) })} /></label><label>Rotation <input type="range" min="-45" max="45" value={selected.rotation} onChange={(event) => updateSelected({ rotation: Number(event.target.value) })} /></label><div className="color-row">{COLORS.map((color) => <button key={color} aria-label={`Set layer color ${color}`} style={{ background: color }} onClick={() => updateSelected({ color })} />)}</div><NeoButton tone="white" compact onClick={removeSelected}>× Remove layer</NeoButton></div> : null}
          <NeoButton tone="white" compact onClick={() => { if (window.confirm("Reset every decoration and drawing?")) { const canvas = canvasRef.current; canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height); apply({ ...current, decorations: [], drawing: undefined }); setSelectedId(null); } }}>Reset canvas</NeoButton>
        </aside>
      </div>
      <div className="editor-submit section-shell"><span><b>{current.decorations.length}</b> decoration layers · auto-saved when you continue</span><NeoButton tone="green" icon="→" onClick={() => onFinish(history.present)}>Preview & export</NeoButton></div>
    </main>
  );
}
