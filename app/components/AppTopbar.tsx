import type { Stage } from "../types";
import { Logo } from "./Logo";

const FLOW: Stage[] = ["permission", "calibration", "setup", "camera", "puzzle", "editor", "export"];

export function AppTopbar({ stage, highContrast, onToggleContrast, onHome, onArchive }: { stage: Stage; highContrast: boolean; onToggleContrast: () => void; onHome: () => void; onArchive: () => void }) {
  const index = FLOW.indexOf(stage);
  const progress = index < 0 ? 100 : ((index + 1) / FLOW.length) * 100;
  return (
    <header className="app-topbar">
      <button className="logo-button" onClick={onHome} aria-label="Return to Momenza landing page">
        <Logo decorative />
      </button>
      <div className="journey-progress" aria-label={`Journey progress ${Math.round(progress)} percent`}>
        <span style={{ width: `${progress}%` }} />
      </div>
      <div className="app-topbar__actions"><button className="text-button" onClick={onToggleContrast} aria-pressed={highContrast}>Contrast: {highContrast ? "on" : "off"}</button><button className="text-button" onClick={onArchive}>Moment Vault</button></div>
    </header>
  );
}
