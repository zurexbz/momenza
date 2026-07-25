"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { NeoButton } from "../components/NeoButton";
import { HighlightedHeading } from "../components/HighlightedHeading";
import { type DifficultyRecommendation } from "../lib/adaptive";
import { correctTileForHint, generateSolvablePuzzle, isSolved, moveTile, type PuzzleSize } from "../lib/puzzle";
import type { PuzzleResult } from "../types";

export function PuzzleStage({
  photo,
  size,
  demoMode,
  recommendation,
  onFinish,
}: {
  photo: string;
  size: PuzzleSize;
  demoMode: boolean;
  recommendation: DifficultyRecommendation;
  onFinish: (result: PuzzleResult) => void;
}) {
  const [tiles, setTiles] = useState(() => generateSolvablePuzzle(size));
  const [history, setHistory] = useState<number[][]>([]);
  const [moves, setMoves] = useState(0);
  const [incorrectMoves, setIncorrectMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [showNumbers, setShowNumbers] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [highlightEdges, setHighlightEdges] = useState(false);
  const startedAt = useRef(0);
  const complete = isSolved(tiles);

  useEffect(() => {
    if (complete) return;
    if (startedAt.current === 0) startedAt.current = Date.now();
    const timer = window.setInterval(() => setSeconds(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [complete]);

  const formattedTime = useMemo(() => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`, [seconds]);

  const selectTile = (index: number) => {
    const next = moveTile(tiles, index, size);
    if (next === tiles) {
      setIncorrectMoves((count) => count + 1);
      return;
    }
    setHistory((past) => [...past, tiles].slice(-30));
    setTiles(next);
    setMoves((count) => count + 1);
  };

  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    setTiles(previous);
    setHistory((past) => past.slice(0, -1));
    setMoves((count) => Math.max(0, count - 1));
  };

  const hint = () => {
    setHints((count) => count + 1);
    const index = correctTileForHint(tiles, size);
    if (index === null) {
      setShowPreview(true);
      window.setTimeout(() => setShowPreview(false), 1100);
      return;
    }
    selectTile(index);
  };

  const finish = () => onFinish({ size, seconds: Math.max(1, seconds), incorrectMoves, hints });

  return (
    <main className="app-screen section-shell puzzle-screen">
      <div className="stage-heading stage-heading--compact">
        <span className="step-kicker">STEP 5 / PUZZLE RUSH</span>
        <HighlightedHeading as="h1" lines={[{ text: "PUT THE MOMENT" }, { text: "BACK TOGETHER", tone: "green" }]} />
        <p>The {size}×{size} grid is locked for this round. Your next recommendation is explained before it is ever applied.</p>
      </div>
      <div className="recommendation-banner">
        <span>ADAPTIVE NOTE</span><b>Next suggestion: {recommendation.label} ({recommendation.size}×{recommendation.size})</b><p>{recommendation.reason}</p>
      </div>
      <div className="puzzle-layout">
        <section className="puzzle-board-card neo-card">
          <header><span>PUZZLE RUSH / {size}×{size}</span><div><b>{formattedTime}</b><b>{moves} MOVES</b></div></header>
          <div className="puzzle-wrap">
            <div
              className={`puzzle-board ${highlightEdges ? "show-edges" : ""} ${complete ? "is-complete" : ""}`}
              style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}
              aria-label={`${size} by ${size} sliding image puzzle`}
              aria-live="polite"
            >
              {tiles.map((tile, index) => {
                if (tile === 0) return <span className="puzzle-tile puzzle-tile--empty" key="empty" aria-label="Empty puzzle space" />;
                const solvedIndex = tile - 1;
                const row = Math.floor(solvedIndex / size);
                const column = solvedIndex % size;
                return (
                  <button
                    key={tile}
                    className="puzzle-tile"
                    onClick={() => selectTile(index)}
                    aria-label={`Move puzzle tile ${tile}`}
                    style={{
                      backgroundImage: `url(${photo})`,
                      backgroundSize: `${size * 100}% ${size * 100}%`,
                      backgroundPosition: `${(column / (size - 1)) * 100}% ${(row / (size - 1)) * 100}%`,
                    }}
                  >
                    {showNumbers ? <span>{tile}</span> : null}
                  </button>
                );
              })}
            </div>
            {showPreview ? <div className="puzzle-preview-overlay" style={{ backgroundImage: `url(${photo})` }}><span>QUICK PEEK</span></div> : null}
            {complete ? <div className="puzzle-success"><span>★</span><h2>PUZZLE RUSH COMPLETE!</h2><p>{formattedTime} · {moves} moves · {hints} hints</p><NeoButton tone="green" onClick={finish}>Open Remix Studio →</NeoButton></div> : null}
          </div>
        </section>
        <aside className="puzzle-tools">
          <div className="puzzle-stats"><div><small>TIME</small><b>{formattedTime}</b></div><div><small>MOVES</small><b>{moves}</b></div><div><small>MISSES</small><b>{incorrectMoves}</b></div></div>
          <div className="tool-card"><h3>Helpful views</h3><label><input type="checkbox" checked={showNumbers} onChange={(event) => setShowNumbers(event.target.checked)} /><span>Tile numbers</span></label><label><input type="checkbox" checked={highlightEdges} onChange={(event) => setHighlightEdges(event.target.checked)} /><span>Edge highlighting</span></label></div>
          <NeoButton tone="white" icon="↶" onClick={undo} disabled={history.length === 0}>Undo move</NeoButton>
          <NeoButton tone="yellow" icon="?" onClick={hint}>Use a hint</NeoButton>
          <NeoButton tone="blue" icon="◉" onClick={() => { setShowPreview(true); window.setTimeout(() => setShowPreview(false), 1200); }}>Preview image</NeoButton>
          {demoMode ? <NeoButton tone="pink" icon="★" data-testid="demo-solve" onClick={() => setTiles(Array.from({ length: size * size }, (_, index) => (index + 1) % (size * size)))}>Solve with demo assist</NeoButton> : null}
          <p className="microcopy">Hints are included in the next recommendation. Difficulty never changes mid-puzzle.</p>
        </aside>
      </div>
    </main>
  );
}
