"use client";

import { NeoButton } from "../components/NeoButton";
import type { FilterChoice, ProjectSettings, PuzzleMode } from "../types";

const FILTERS: { id: FilterChoice; label: string; color: string }[] = [
  { id: "normal", label: "Natural", color: "#fffdf5" },
  { id: "warm", label: "Warm pop", color: "#ffd84d" },
  { id: "mono", label: "Mono", color: "#d7d7d7" },
  { id: "contrast", label: "Bold contrast", color: "#4d96ff" },
];

export function SetupStage({ settings, onChange, onContinue }: { settings: ProjectSettings; onChange: (settings: ProjectSettings) => void; onContinue: () => void }) {
  const update = <K extends keyof ProjectSettings>(key: K, value: ProjectSettings[K]) => onChange({ ...settings, [key]: value });
  return (
    <main className="app-screen section-shell setup-screen">
      <div className="stage-heading stage-heading--compact">
        <span className="step-kicker">STEP 3 / SESSION SETUP</span>
        <h1>BUILD YOUR <mark className="highlight-blue">PHOTO RECIPE.</mark></h1>
        <p>Choose a format and feel. You can still retake frames later.</p>
      </div>
      <section className="setup-section">
        <div className="setup-label"><span>01</span><div><h2>Choose a layout</h2><p>How should your memory frames sit together?</p></div></div>
        <div className="choice-grid choice-grid--two">
          <button className={`choice-card ${settings.layout === "strip" ? "is-selected" : ""}`} onClick={() => update("layout", "strip")} aria-pressed={settings.layout === "strip"}>
            <div className="layout-preview layout-preview--strip"><i /><i /><i /></div><b>Three-photo strip</b><span>Classic, tall, printable</span><em>{settings.layout === "strip" ? "✓ SELECTED" : "SELECT"}</em>
          </button>
          <button className={`choice-card ${settings.layout === "grid" ? "is-selected" : ""}`} onClick={() => update("layout", "grid")} aria-pressed={settings.layout === "grid"}>
            <div className="layout-preview layout-preview--grid"><i /><i /><i /><i /></div><b>Four-photo grid</b><span>Bold, square, shareable</span><em>{settings.layout === "grid" ? "✓ SELECTED" : "SELECT"}</em>
          </button>
        </div>
      </section>
      <section className="setup-section">
        <div className="setup-label"><span>02</span><div><h2>Pick a filter</h2><p>Applied locally to previews and exports.</p></div></div>
        <div className="filter-grid">
          {FILTERS.map((filter) => (
            <button key={filter.id} className={`filter-card ${settings.filter === filter.id ? "is-selected" : ""}`} onClick={() => update("filter", filter.id)} aria-pressed={settings.filter === filter.id}>
              <span style={{ background: filter.color }}><i /></span><b>{filter.label}</b>
            </button>
          ))}
        </div>
      </section>
      <section className="setup-section">
        <div className="setup-label"><span>03</span><div><h2>Set the puzzle mood</h2><p>The grid stays fixed once a puzzle starts.</p></div></div>
        <div className="choice-grid choice-grid--three">
          {([
            ["relaxed", "2×2", "Relaxed", "A breezy four-piece warm-up."],
            ["standard", "3×3", "Standard", "The sweet spot for most memories."],
            ["challenge", "4×4", "Challenge", "Sixteen pieces and bragging rights."],
          ] as [PuzzleMode, string, string, string][]).map(([id, grid, title, copy]) => (
            <button key={id} className={`choice-card puzzle-choice ${settings.puzzleMode === id ? "is-selected" : ""}`} onClick={() => update("puzzleMode", id)} aria-pressed={settings.puzzleMode === id}>
              <span className="grid-badge">{grid}</span><b>{title}</b><span>{copy}</span><em>{settings.puzzleMode === id ? "✓ SELECTED" : "SELECT"}</em>
            </button>
          ))}
        </div>
      </section>
      <div className="setup-submit"><NeoButton tone="pink" icon="●" onClick={onContinue}>Open capture studio</NeoButton><span>{settings.layout === "strip" ? "3" : "4"} frames · {settings.filter} filter · {settings.puzzleMode} puzzle</span></div>
    </main>
  );
}
