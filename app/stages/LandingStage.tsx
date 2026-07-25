"use client";

import { useState } from "react";
import { BrowserPanel } from "../components/BrowserPanel";
import { Logo } from "../components/Logo";
import { NeoButton } from "../components/NeoButton";

export function LandingStage({ onStart, onDemo, onArchive }: { onStart: () => void; onDemo: () => void; onArchive: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="landing">
      <div className="announcement" role="status">
        <span aria-hidden="true">✦</span> YOUR CAMERA ROLL DESERVES A PLOT TWIST <span aria-hidden="true">✦</span>
      </div>
      <nav className="site-nav" aria-label="Main navigation">
        <a href="#top" className="nav-logo">
          <Logo />
        </a>
        <button
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="nav-links"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span> Menu
        </button>
        <div className={`nav-links ${menuOpen ? "is-open" : ""}`} id="nav-links">
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
          <a href="#how" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="#privacy" onClick={() => setMenuOpen(false)}>Privacy</a>
          <button className="nav-link-button" onClick={onDemo}>Try demo</button>
        </div>
        <NeoButton tone="yellow" compact onClick={onStart} className="nav-cta">Start creating <span aria-hidden="true">→</span></NeoButton>
      </nav>

      <main id="top">
        <section className="hero section-shell">
          <div className="hero-copy reveal">
            <div className="eyebrow"><span>NO UPLOADS</span><span>ALL PLAY</span></div>
            <h1>
              SNAP IT.<br />
              <mark className="highlight-yellow">SOLVE IT.</mark><br />
              <mark className="highlight-pink">KEEP IT.</mark>
            </h1>
            <p className="hero-lede">
              A gesture-powered photo booth that turns quick captures into puzzles, playful edits, and a memory story that stays on your device.
            </p>
            <div className="button-row">
              <NeoButton tone="pink" icon="✦" onClick={onStart}>Make a memory</NeoButton>
              <NeoButton tone="white" icon="▶" onClick={onDemo}>Try camera-free demo</NeoButton>
            </div>
            <div className="trust-row" aria-label="Privacy promises">
              <span><b>✓</b> Browser processed</span>
              <span><b>✓</b> No photo uploads</span>
              <span><b>✓</b> Works offline</span>
            </div>
          </div>

          <div className="hero-preview reveal reveal--delay">
            <span className="sticker sticker--blue">GESTURE READY!</span>
            <BrowserPanel title="memory-mosaic.local" badge="LIVE PREVIEW">
              <div className="preview-stage">
                <div className="preview-photo preview-photo--one">
                  <div className="photo-sun" />
                  <div className="photo-person"><i /><b /></div>
                  <span>FRAME 01</span>
                </div>
                <div className="preview-photo preview-photo--two">
                  <div className="photo-sun" />
                  <div className="photo-person"><i /><b /></div>
                  <span>FRAME 02</span>
                </div>
                <div className="preview-puzzle" aria-label="Animated puzzle preview">
                  {Array.from({ length: 9 }, (_, index) => <i key={index} className={`piece piece--${index}`} />)}
                </div>
                <div className="preview-toolbar">
                  <span>☺</span><span>★</span><span>✎</span><span>♥</span>
                </div>
              </div>
            </BrowserPanel>
            <span className="sticker sticker--yellow">100% LOCAL</span>
          </div>
        </section>

        <section className="marquee-strip" aria-label="Memory Mosaic features">
          <div>GESTURE CAPTURE <span>✦</span> ADAPTIVE PUZZLES <span>✦</span> CREATIVE TOOLS <span>✦</span> PRIVATE BY DESIGN <span>✦</span></div>
        </section>

        <section className="section-shell features-section" id="features">
          <div className="section-heading">
            <span className="eyebrow-tag">THE FUN PARTS</span>
            <h2>ONE BOOTH.<br /><mark className="highlight-yellow">FOUR WAYS TO PLAY.</mark></h2>
            <p>No accounts, no feeds, no fiddly setup. Just a tiny creative studio inside your browser.</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card feature-card--pink">
              <span className="feature-number">01</span><div className="feature-icon">☝</div>
              <h3>Gesture capture</h3><p>Pinch to start the timer or use the equally capable keyboard and touch controls.</p>
              <span className="feature-link">HANDS FREE, NOT CHOICE FREE</span>
            </article>
            <article className="feature-card feature-card--yellow">
              <span className="feature-number">02</span><div className="feature-icon puzzle-icon">▦</div>
              <h3>Puzzles that listen</h3><p>Your next grid recommendation responds to pace, hints, and misses—never mid-puzzle.</p>
              <span className="feature-link">2×2 · 3×3 · 4×4</span>
            </article>
            <article className="feature-card feature-card--blue">
              <span className="feature-number">03</span><div className="feature-icon">✎</div>
              <h3>Make it yours</h3><p>Layer captions, color, moods, stickers, doodles, and an optional little voice note.</p>
              <span className="feature-link">UNDO IS YOUR BEST FRIEND</span>
            </article>
            <article className="feature-card feature-card--green">
              <span className="feature-number">04</span><div className="feature-icon">⌂</div>
              <h3>Privacy with proof</h3><p>See active permissions and local storage at a glance. Erase everything in two taps.</p>
              <span className="feature-link">YOUR DEVICE, YOUR DATA</span>
            </article>
          </div>
        </section>

        <section className="how-section" id="how">
          <div className="section-shell">
            <div className="section-heading section-heading--center">
              <span className="eyebrow-tag eyebrow-tag--pink">A TINY ADVENTURE</span>
              <h2>FROM POSE TO <mark className="highlight-pink">KEEPSAKE</mark></h2>
            </div>
            <ol className="steps-grid">
              <li><span>1</span><div className="step-visual step-visual--camera">●</div><h3>Pick your vibe</h3><p>Choose a layout, filter, and puzzle mood.</p></li>
              <li><span>2</span><div className="step-visual step-visual--gesture">☝</div><h3>Strike & snap</h3><p>Use a gesture, Space key, or big capture button.</p></li>
              <li><span>3</span><div className="step-visual step-visual--puzzle">▦</div><h3>Crack the mosaic</h3><p>Slide your new image back into place.</p></li>
              <li><span>4</span><div className="step-visual step-visual--edit">★</div><h3>Remix & export</h3><p>Decorate, save locally, and download in crisp PNG.</p></li>
            </ol>
          </div>
        </section>

        <section className="section-shell privacy-section" id="privacy">
          <div className="privacy-card">
            <div>
              <span className="eyebrow-tag eyebrow-tag--green">PRIVATE BY DEFAULT</span>
              <h2>YOUR MOMENT<br />DOESN&apos;T LEAVE<br /><mark className="highlight-green">YOUR DEVICE.</mark></h2>
              <p>Camera frames, gesture detection, puzzle logic, edits, and exports happen in your browser. The local archive uses your device&apos;s private IndexedDB storage.</p>
              <NeoButton tone="white" onClick={onStart}>See the privacy panel →</NeoButton>
            </div>
            <div className="privacy-proof" aria-label="Privacy architecture summary">
              <div className="device-box"><span className="device-camera">●</span><span className="device-photo">☺</span></div>
              <div className="blocked-arrow"><span>NO CLOUD TRIP</span><b>×</b></div>
              <ul>
                <li><b>CAMERA</b><span>Only while the studio is open</span><i>LOCAL</i></li>
                <li><b>PHOTOS</b><span>Saved only when you choose</span><i>LOCAL</i></li>
                <li><b>VOICE</b><span>Completely optional</span><i>OPTIONAL</i></li>
              </ul>
            </div>
          </div>
        </section>

        <section className="final-cta section-shell">
          <span className="sticker sticker--pink">YOUR TURN!</span>
          <h2>READY TO MAKE<br /><mark className="highlight-yellow">A MEMORY MOVE?</mark></h2>
          <p>Bring a camera or bring nothing. The demo has everything you need to play through the whole story.</p>
          <div className="button-row button-row--center">
            <NeoButton tone="pink" icon="✦" onClick={onStart}>Start creating</NeoButton>
            <NeoButton tone="white" onClick={onDemo}>Explore demo</NeoButton>
          </div>
        </section>
      </main>

      <footer>
        <div className="footer-main section-shell">
          <Logo />
          <p>Play with the moment.<br />Keep the memory.</p>
          <div><a href="#features">Features</a><a href="#how">How it works</a><button onClick={onArchive}>Local archive</button></div>
          <div><a href="#privacy">Privacy</a><button onClick={onDemo}>Demo mode</button><a href="#top">Back to top ↑</a></div>
        </div>
        <div className="footer-note section-shell"><span>© 2026 Memory Mosaic</span><span>Made for playful, private moments.</span></div>
      </footer>
    </div>
  );
}
