"use client";

import { HighlightedHeading } from "../components/HighlightedHeading";
import { NeoButton } from "../components/NeoButton";
import { SUPPORTED_PUZZLE_SIZES } from "../lib/settings";
import type { ProjectSettings, PuzzleMode } from "../types";

const MOODS: { id: PuzzleMode; title: string; copy: string }[] = [
  { id: "relaxed", title: "Relaxed", copy: "Hints stay close for a breezy warm-up." },
  { id: "standard", title: "Standard", copy: "The sweet spot for most memories." },
  { id: "challenge", title: "Challenge", copy: "Fewer assists and full bragging rights." },
];

export function SetupStage({ settings, onChange, onContinue }: { settings: ProjectSettings; onChange: (settings: ProjectSettings) => void; onContinue: () => void }) {
  const update = <K extends keyof ProjectSettings>(key: K, value: ProjectSettings[K]) => onChange({ ...settings, [key]: value });
  return (
    <main className="app-screen section-shell setup-screen">
      <div className="stage-heading stage-heading--compact">
        <span className="step-kicker">STEP 3 / PHOTO RECIPE</span>
        <HighlightedHeading as="h1" lines={[{ text: "BUILD YOUR" }, { text: "PHOTO RECIPE", tone: "blue" }]} />
        <p>Choose the frame arrangement, Puzzle Rush mood, and grid size. You can still retake frames later.</p>
      </div>
      <section className="setup-section">
        <div className="setup-label"><span>01</span><div><h2>Choose a layout</h2><p>How should your memory frames sit together?</p></div></div>
        <div className="choice-grid choice-grid--two">
          <button className={`choice-card ${settings.layout === "strip" ? "is-selected" : ""}`} onClick={() => update("layout", "strip")} aria-pressed={settings.layout === "strip"}><div className="layout-preview layout-preview--strip"><i /><i /><i /></div><b>Three-photo strip</b><span>Classic, tall, printable</span><em>{settings.layout === "strip" ? "✓ SELECTED" : "SELECT"}</em></button>
          <button className={`choice-card ${settings.layout === "grid" ? "is-selected" : ""}`} onClick={() => update("layout", "grid")} aria-pressed={settings.layout === "grid"}><div className="layout-preview layout-preview--grid"><i /><i /><i /><i /></div><b>Four-photo grid</b><span>Bold, square, shareable</span><em>{settings.layout === "grid" ? "✓ SELECTED" : "SELECT"}</em></button>
        </div>
      </section>
      <section className="setup-section">
        <div className="setup-label"><span>02</span><div><h2>Set the Puzzle Rush mood</h2><p>Mood controls guidance, while grid size controls the board.</p></div></div>
        <div className="choice-grid choice-grid--three">
          {MOODS.map((mood) => <button key={mood.id} className={`choice-card puzzle-choice ${settings.puzzleMode === mood.id ? "is-selected" : ""}`} onClick={() => update("puzzleMode", mood.id)} aria-pressed={settings.puzzleMode === mood.id}><span className="mood-badge">{mood.id === "relaxed" ? "☺" : mood.id === "standard" ? "★" : "⚡"}</span><b>{mood.title}</b><span>{mood.copy}</span><em>{settings.puzzleMode === mood.id ? "✓ SELECTED" : "SELECT"}</em></button>)}
        </div>
      </section>
      <section className="setup-section">
        <div className="setup-label"><span>03</span><div><h2>Choose a grid size</h2><p>The grid remains fixed once Puzzle Rush starts.</p></div></div>
        <div className="choice-grid choice-grid--three" data-testid="puzzle-size-options">
          {SUPPORTED_PUZZLE_SIZES.map((size) => <button key={size} className={`choice-card puzzle-choice ${settings.puzzleSize === size ? "is-selected" : ""}`} onClick={() => update("puzzleSize", size)} aria-pressed={settings.puzzleSize === size} aria-label={`Select ${size} by ${size} puzzle`}><span className="grid-badge">{size}×{size}</span><b>{size === 3 ? "Quick" : size === 4 ? "Classic" : "Epic"}</b><span>{size * size - 1} sliding photo tiles.</span><em>{settings.puzzleSize === size ? "✓ SELECTED" : "SELECT"}</em></button>)}
        </div>
      </section>
      <div className="setup-submit"><NeoButton tone="pink" icon="●" onClick={onContinue}>Open Momenza Cam</NeoButton><span>{settings.layout === "strip" ? "3" : "4"} frames · {settings.puzzleMode} · {settings.puzzleSize}×{settings.puzzleSize}</span></div>
    </main>
  );
}
