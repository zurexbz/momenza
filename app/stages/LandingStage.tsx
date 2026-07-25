"use client";

import { useState } from "react";
import { BrowserPanel } from "../components/BrowserPanel";
import { HighlightedHeading } from "../components/HighlightedHeading";
import { Logo } from "../components/Logo";
import { NeoButton } from "../components/NeoButton";

const MARQUEE_COPY = (
  <>
    SNAP IT <span>✦</span> PLAY IT <span>✦</span> KEEP IT <span>✦</span> MOMENZA CAM <span>✦</span> VIBE CHECK <span>✦</span> PUZZLE RUSH <span>✦</span> REMIX STUDIO <span>✦</span> VIBE LAB <span>✦</span> MOMENT VAULT <span>✦</span> PRIVACY HUB <span>✦</span>
  </>
);

export function LandingStage({ onStart, onTogether, onDemo, onArchive }: { onStart: () => void; onTogether: () => void; onDemo: () => void; onArchive: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="landing">
      <header className="landing-header">
        <div className="announcement" role="status">
          <span aria-hidden="true">✦</span> SNAP IT. PLAY IT. KEEP IT. <span aria-hidden="true">✦</span>
        </div>
        <nav className="site-nav" aria-label="Main navigation">
        <a href="#top" className="nav-logo" aria-label="Momenza home">
          <Logo decorative />
        </a>
        <button className="menu-toggle" aria-expanded={menuOpen} aria-controls="nav-links" onClick={() => setMenuOpen((open) => !open)}>
          <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span> Menu
        </button>
        <div className={`nav-links ${menuOpen ? "is-open" : ""}`} id="nav-links">
          <a href="#features" onClick={() => setMenuOpen(false)}>Features</a>
          <a href="#how" onClick={() => setMenuOpen(false)}>How it works</a>
          <a href="#privacy" onClick={() => setMenuOpen(false)}>Privacy Hub</a>
          <button className="nav-link-button" onClick={onDemo}>Try demo</button>
        </div>
          <NeoButton tone="yellow" compact onClick={onStart} className="nav-cta">Solo Mode <span aria-hidden="true">→</span></NeoButton>
        </nav>
      </header>

      <main id="top">
        <section className="hero section-shell">
          <div className="hero-copy reveal">
            <div className="eyebrow"><span>SOLO OR TOGETHER</span><span>ALL PLAY</span></div>
            <HighlightedHeading as="h1" lines={[
              { text: "SNAP IT." },
              { text: "PLAY IT.", tone: "yellow" },
              { text: "KEEP IT.", tone: "pink" },
            ]} />
            <p className="hero-lede">Momenza turns quick captures into Puzzle Rush, playful edits, and keepsakes—privately on one device in Solo Mode, or temporarily shared with your invited room in Momenza Together.</p>
            <div className="button-row">
              <NeoButton tone="pink" icon="✦" onClick={onStart}>Start Solo Mode</NeoButton>
              <NeoButton tone="blue" icon="＋" onClick={onTogether}>Momenza Together</NeoButton>
              <NeoButton tone="white" icon="▶" onClick={onDemo}>Try camera-free demo</NeoButton>
            </div>
            <div className="trust-row" aria-label="Mode privacy summary">
              <span><b>✓</b> Solo stays local</span><span><b>✓</b> Together expires in 24h</span><span><b>✓</b> Consent first</span>
            </div>
          </div>

          <div className="hero-preview reveal reveal--delay">
            <span className="sticker sticker--blue">VIBE READY!</span>
            <BrowserPanel title="momenza.local" badge="LIVE PREVIEW">
              <div className="preview-stage">
                <div className="preview-photo preview-photo--one"><div className="photo-sun" /><div className="photo-person"><i /><b /></div><span>FRAME 01</span></div>
                <div className="preview-photo preview-photo--two"><div className="photo-sun" /><div className="photo-person"><i /><b /></div><span>FRAME 02</span></div>
                <div className="preview-puzzle" aria-label="Animated Puzzle Rush preview">{Array.from({ length: 9 }, (_, index) => <i key={index} className={`piece piece--${index}`} />)}</div>
                <div className="preview-toolbar"><span>☺</span><span>★</span><span>✎</span><span>♥</span></div>
              </div>
            </BrowserPanel>
            <span className="sticker sticker--yellow">SOLO = LOCAL</span>
          </div>
        </section>

        <section className="marquee-strip" aria-label="Momenza features">
          <div className="marquee-track">
            <div className="marquee-group">{MARQUEE_COPY}</div>
            <div className="marquee-group" aria-hidden="true">{MARQUEE_COPY}</div>
          </div>
        </section>

        <section className="section-shell features-section" id="features">
          <div className="section-heading">
            <span className="eyebrow-tag">THE FUN PARTS</span>
            <HighlightedHeading as="h2" lines={[{ text: "ONE BOOTH." }, { text: "FOUR WAYS TO PLAY.", tone: "yellow" }]} />
            <p>No accounts, no feeds, no fiddly setup. Just a tiny creative studio inside your browser.</p>
          </div>
          <div className="feature-grid">
            <article className="feature-card feature-card--pink"><span className="feature-number">01</span><div className="feature-icon">☝</div><h3>Momenza Cam</h3><p>Pinch to start the timer or use equally capable keyboard and touch controls.</p><span className="feature-link">HANDS FREE, NOT CHOICE FREE</span></article>
            <article className="feature-card feature-card--yellow"><span className="feature-number">02</span><div className="feature-icon puzzle-icon">◦</div><h3>Puzzle Rush</h3><p>Your next grid recommendation responds to pace, hints, and misses—never mid-puzzle.</p><span className="feature-link">2×2 · 3×3 · 4×4</span></article>
            <article className="feature-card feature-card--blue"><span className="feature-number">03</span><div className="feature-icon">✎</div><h3>Remix Studio</h3><p>Layer captions, color, moods, stickers, doodles, and a Vibe Lab filter.</p><span className="feature-link">UNDO IS YOUR BEST FRIEND</span></article>
            <article className="feature-card feature-card--green"><span className="feature-number">04</span><div className="feature-icon">⌂</div><h3>Privacy Hub</h3><p>See active permissions and local storage at a glance. Erase everything in two taps.</p><span className="feature-link">MODE-AWARE CONTROLS</span></article>
          </div>
        </section>

        <section className="how-section" id="how">
          <div className="section-shell">
            <div className="section-heading section-heading--center">
              <span className="eyebrow-tag eyebrow-tag--pink">A TINY ADVENTURE</span>
              <HighlightedHeading as="h2" align="center" lines={[{ text: "FROM POSE" }, { text: "TO KEEPSAKE", tone: "pink" }]} />
            </div>
            <ol className="steps-grid">
              <li><span>1</span><div className="step-visual step-visual--camera">●</div><h3>Pick your recipe</h3><p>Choose one of three layouts and a puzzle grid size.</p></li>
              <li><span>2</span><div className="step-visual step-visual--gesture">☝</div><h3>Strike & snap</h3><p>Use a gesture, Space key, or big capture button.</p></li>
              <li><span>3</span><div className="step-visual step-visual--puzzle">◦</div><h3>Puzzle Rush</h3><p>Slide your new image back into place.</p></li>
              <li><span>4</span><div className="step-visual step-visual--edit">★</div><h3>Remix & export</h3><p>Decorate, filter, save locally, and download in crisp PNG.</p></li>
            </ol>
          </div>
        </section>

        <section className="section-shell privacy-section" id="privacy">
          <div className="privacy-card">
            <div>
              <span className="eyebrow-tag eyebrow-tag--green">PRIVACY HUB</span>
              <HighlightedHeading as="h2" lines={[{ text: "YOUR MOMENT" }, { text: "YOUR MODE" }, { text: "YOUR CONTROL.", tone: "green" }]} />
              <p><b>Solo Mode:</b> Your photos stay on this device. <b>Momenza Together:</b> Accepted photos are temporarily uploaded and shared only with participants in your room, then deleted after 24 hours.</p>
              <NeoButton tone="white" onClick={onStart}>See the Privacy Hub →</NeoButton>
            </div>
            <div className="privacy-proof" aria-label="Privacy architecture summary">
              <div className="device-box"><span className="device-camera">●</span><span className="device-photo">☺</span></div>
              <div className="blocked-arrow"><span>MODE AWARE</span><b>✓</b></div>
              <ul><li><b>SOLO</b><span>Your photos stay on this device</span><i>LOCAL</i></li><li><b>TOGETHER</b><span>Accepted photos expire after 24 hours</span><i>PRIVATE</i></li><li><b>VOICE</b><span>Completely optional</span><i>OPTIONAL</i></li></ul>
            </div>
          </div>
        </section>

        <section className="final-cta section-shell">
          <span className="sticker sticker--pink">YOUR TURN!</span>
          <HighlightedHeading as="h2" align="center" lines={[{ text: "READY TO MAKE" }, { text: "A MOMENT MOVE?", tone: "yellow" }]} />
          <p>Bring a camera or bring nothing. The demo has everything you need to play through the whole story.</p>
          <div className="button-row button-row--center"><NeoButton tone="pink" icon="✦" onClick={onStart}>Start Solo Mode</NeoButton><NeoButton tone="blue" onClick={onTogether}>Play Together</NeoButton><NeoButton tone="white" onClick={onDemo}>Explore demo</NeoButton></div>
        </section>
      </main>

      <footer>
        <div className="footer-main section-shell">
          <div className="footer-logo-badge"><Logo /></div>
          <p>SNAP IT. PLAY IT.<br />KEEP IT.</p>
          <div><a href="#features">Features</a><a href="#how">How it works</a><button onClick={onArchive}>Moment Vault</button></div>
          <div><a href="#privacy">Privacy Hub</a><button onClick={onDemo}>Demo mode</button><a href="#top">Back to top ↑</a></div>
        </div>
        <div className="footer-note section-shell"><span>© 2026 Momenza</span><span>SNAP IT. PLAY IT. KEEP IT.</span></div>
      </footer>
    </div>
  );
}
