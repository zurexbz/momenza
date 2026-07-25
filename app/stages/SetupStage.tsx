"use client";

import { HighlightedHeading } from "../components/HighlightedHeading";
import { NeoButton } from "../components/NeoButton";
import { LAYOUTS, photoCountForLayout } from "../lib/layouts";
import { SUPPORTED_PUZZLE_SIZES } from "../lib/settings";
import type { ProjectSettings } from "../types";

export function SetupStage({ settings, onChange, onContinue }: { settings: ProjectSettings; onChange: (settings: ProjectSettings) => void; onContinue: () => void }) {
  const update = <K extends keyof ProjectSettings>(key: K, value: ProjectSettings[K]) => onChange({ ...settings, [key]: value });
  return (
    <main className="app-screen section-shell setup-screen">
      <div className="stage-heading stage-heading--compact">
        <span className="step-kicker">STEP 3 / PHOTO RECIPE</span>
        <HighlightedHeading as="h1" lines={[{ text: "BUILD YOUR" }, { text: "PHOTO RECIPE", tone: "blue" }]} />
        <p>Choose the photo layout and Puzzle Rush grid size. You can still retake and reorder frames later.</p>
      </div>
      <section className="setup-section">
        <div className="setup-label"><span>01</span><div><h2>Choose a layout</h2><p>How should your memory frames sit together?</p></div></div>
        <div className="choice-grid choice-grid--three" data-testid="layout-options">
          {LAYOUTS.map((layout) => (
            <button key={layout.id} className={`choice-card ${settings.layout === layout.id ? "is-selected" : ""}`} onClick={() => update("layout", layout.id)} aria-pressed={settings.layout === layout.id} aria-label={`Select ${layout.title}`}>
              <div className={`layout-preview layout-preview--${layout.id}`} aria-hidden="true">
                {Array.from({ length: layout.photoCount }, (_, index) => <i key={index} />)}
              </div>
              <b>{layout.title}</b><span>{layout.description}</span><em>{settings.layout === layout.id ? "✓ SELECTED" : "SELECT"}</em>
            </button>
          ))}
        </div>
      </section>
      <section className="setup-section">
        <div className="setup-label"><span>02</span><div><h2>Choose a grid size</h2><p>The grid remains fixed once Puzzle Rush starts.</p></div></div>
        <div className="choice-grid choice-grid--three" data-testid="puzzle-size-options">
          {SUPPORTED_PUZZLE_SIZES.map((size) => <button key={size} className={`choice-card puzzle-choice ${settings.puzzleSize === size ? "is-selected" : ""}`} onClick={() => update("puzzleSize", size)} aria-pressed={settings.puzzleSize === size} aria-label={`Select ${size} by ${size} puzzle`}><span className="grid-badge">{size}×{size}</span><b>{size === 2 ? "Quick" : size === 3 ? "Classic" : "Bold"}</b><span>{size * size - 1} sliding photo tiles.</span><em>{settings.puzzleSize === size ? "✓ SELECTED" : "SELECT"}</em></button>)}
        </div>
      </section>
      <div className="setup-submit"><NeoButton tone="pink" icon="●" onClick={onContinue}>Open Momenza Cam</NeoButton><span>{photoCountForLayout(settings.layout)} frames · {settings.puzzleSize}×{settings.puzzleSize}</span></div>
    </main>
  );
}
