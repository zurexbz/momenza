"use client";

import { useCallback, useEffect, useState } from "react";
import { HighlightedHeading } from "../components/HighlightedHeading";
import { NeoButton } from "../components/NeoButton";
import { deleteProject, eraseAllLocalData, listProjects } from "../lib/storage";
import type { MemoryProject } from "../types";

export function ArchiveStage({ onNew, onOpen }: { onNew: () => void; onOpen: (project: MemoryProject) => void }) {
  const [projects, setProjects] = useState<MemoryProject[]>([]);
  const [status, setStatus] = useState("Opening Moment Vault…");

  const refresh = useCallback(async () => {
    try {
      const saved = await listProjects();
      setProjects(saved);
      setStatus(saved.length ? `${saved.length} project${saved.length === 1 ? "" : "s"} stored on this device.` : "Your Moment Vault is empty.");
    } catch {
      setStatus("Local storage is unavailable or full. You can still create and download memories.");
    }
  }, []);

  useEffect(() => {
    let active = true;
    listProjects()
      .then((saved) => {
        if (!active) return;
        setProjects(saved);
        setStatus(saved.length ? `${saved.length} project${saved.length === 1 ? "" : "s"} stored on this device.` : "Your Moment Vault is empty.");
      })
      .catch(() => active && setStatus("Local storage is unavailable or full. You can still create and download memories."));
    return () => { active = false; };
  }, []);

  const remove = async (id: string) => {
    if (!window.confirm("Delete this local project? This cannot be undone.")) return;
    await deleteProject(id);
    await refresh();
  };

  const erase = async () => {
    if (!window.confirm("Erase every Momenza project and setting stored in this browser? This cannot be undone.")) return;
    await eraseAllLocalData();
    await refresh();
  };

  return (
    <main className="app-screen section-shell archive-screen">
      <div className="stage-heading stage-heading--compact">
        <span className="step-kicker">MOMENT VAULT</span>
        <HighlightedHeading as="h1" lines={[{ text: "MEMORIES THAT LIVE" }, { text: "RIGHT HERE", tone: "blue" }]} />
        <p>Projects below are stored in this browser&apos;s IndexedDB. Clearing browser data may remove them, so download the keepers.</p>
      </div>
      <div className="archive-toolbar"><p role="status">{status}</p><div><NeoButton tone="yellow" compact onClick={onNew}>+ New memory</NeoButton><NeoButton tone="white" compact onClick={() => void erase()} disabled={projects.length === 0}>Erase all local data</NeoButton></div></div>
      {projects.length === 0 ? (
        <section className="empty-archive neo-card"><div>□</div><h2>Nothing tucked away yet</h2><p>Start a camera-free demo or use Momenza Cam to make your first memory.</p><NeoButton tone="pink" onClick={onNew}>Start the Moment</NeoButton></section>
      ) : (
        <div className="archive-grid">
          {projects.map((project) => (
            <article className="archive-card" key={project.id}>
              <div className={`archive-preview archive-preview--${project.settings.layout}`}>
                {project.photos.slice(0, 6).map((photo, index) => <img src={photo} alt="" key={index} />)}
              </div>
              <div className="archive-copy"><span>LOCAL PROJECT</span><h2>{project.title}</h2><p>{new Date(project.updatedAt).toLocaleString()} · {project.photos.length} frames</p></div>
              <div className="archive-actions"><NeoButton tone="blue" compact onClick={() => onOpen(project)}>Open preview</NeoButton><button onClick={() => void remove(project.id)} aria-label={`Delete ${project.title}`}>Delete</button></div>
            </article>
          ))}
        </div>
      )}
      <section className="archive-privacy-note"><span>⌂</span><div><b>MOMENT VAULT IS DEVICE-LOCAL</b><p>No account, cloud sync, analytics trail, or remote backup is attached to these memories.</p></div></section>
    </main>
  );
}
