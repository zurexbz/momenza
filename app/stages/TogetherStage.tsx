"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HighlightedHeading } from "../components/HighlightedHeading";
import { NeoButton } from "../components/NeoButton";
import { TurnstileWidget } from "../components/TurnstileWidget";
import { recommendDifficulty } from "../lib/adaptive";
import { attachMediaStream, stopMediaStream } from "../lib/cameraStream";
import { type EditorSnapshot } from "../lib/editorHistory";
import { downloadBlob, renderMemory } from "../lib/export";
import { LAYOUTS, getLayout } from "../lib/layouts";
import { DEFAULT_SETTINGS, SUPPORTED_PUZZLE_SIZES } from "../lib/settings";
import { ensureAnonymousSession, getSupabaseBrowserClient, hasSupabaseBrowserConfig } from "../lib/supabase/browser";
import { fetchRoomSnapshot, signedRoomPhotoUrls, subscribeToRoom, uploadAcceptedRoomPhoto, uploadRemixExport } from "../lib/together/client";
import { buildLeaderboard, participantPresence, roomCapacity, roomIsExpired, TURN_LIMIT_MS } from "../lib/together/domain";
import { compressAcceptedPhoto } from "../lib/together/photo";
import type { RoomSnapshot, TogetherPhotoSlot } from "../lib/together/types";
import type { FilterChoice, LayoutChoice, PuzzleSize } from "../types";
import { EditorStage } from "./EditorStage";
import { PuzzleStage } from "./PuzzleStage";

type RoomIdentity = { room_id: string; room_code: string; participant_id: string };
type EntryAction = "create" | "join";

const SAVED_ROOM_KEY = "momenza-together-session";

function createFallbackFrame(slotIndex: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 960;
  const context = canvas.getContext("2d");
  if (!context) return "";
  const palettes = ["#ff5c9a", "#ffd84d", "#4d96ff", "#75d86a", "#9d7cff", "#ff8c42"];
  context.fillStyle = palettes[slotIndex % palettes.length];
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#111111";
  context.beginPath();
  context.arc(640, 410, 190, 0, Math.PI * 2);
  context.fill();
  context.fillRect(410, 580, 460, 250);
  context.fillStyle = "#fffdf5";
  context.font = "900 52px Arial";
  context.fillText(`MOMENZA TOGETHER / FRAME ${slotIndex + 1}`, 72, 875);
  return canvas.toDataURL("image/jpeg", 0.9);
}

function editorSnapshotFrom(value: unknown): EditorSnapshot {
  if (!value || typeof value !== "object") return { decorations: [], background: "#ffd84d", frame: "#111111" };
  const candidate = value as Partial<EditorSnapshot>;
  return {
    decorations: Array.isArray(candidate.decorations) ? candidate.decorations : [],
    background: typeof candidate.background === "string" ? candidate.background : "#ffd84d",
    frame: typeof candidate.frame === "string" ? candidate.frame : "#111111",
    drawing: typeof candidate.drawing === "string" ? candidate.drawing : undefined,
  };
}

function TogetherCaptureCard({
  roomId,
  slot,
  stream,
  onRequestCamera,
  onAccepted,
}: {
  roomId: string;
  slot: TogetherPhotoSlot;
  stream: MediaStream | null;
  onRequestCamera: () => Promise<void>;
  onAccepted: () => Promise<void>;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const acceptingRef = useRef(false);
  const [draft, setDraft] = useState("");
  const [decisionSeconds, setDecisionSeconds] = useState(10);
  const [status, setStatus] = useState("Capture a frame when you are ready.");

  useEffect(() => {
    if (!stream || !videoRef.current) return;
    void attachMediaStream(videoRef.current, stream).catch(() => setStatus("The camera preview could not start. Use the camera-free fallback or retry."));
  }, [stream]);

  const accept = useCallback(async () => {
    if (!draft || acceptingRef.current) return;
    acceptingRef.current = true;
    setStatus("Compressing and privately uploading the accepted frame…");
    try {
      const blob = await compressAcceptedPhoto(draft);
      const path = await uploadAcceptedRoomPhoto(roomId, slot.id, blob);
      const session = await getSupabaseBrowserClient().auth.getSession();
      const accessToken = session.data.session?.access_token;
      if (!accessToken) throw new Error("Your anonymous room session expired. Reopen the invitation link to reconnect.");
      const response = await fetch("/api/together/photos/accept", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ slotId: slot.id, storagePath: path }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok || result.error) throw new Error(result.error || "The accepted frame could not be validated.");
      setStatus("Frame accepted. Advancing to the next turn…");
      await onAccepted();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The accepted frame could not be uploaded.");
      acceptingRef.current = false;
    }
  }, [draft, onAccepted, roomId, slot.id]);

  useEffect(() => {
    if (!draft) return;
    const timer = window.setInterval(() => {
      setDecisionSeconds((seconds) => {
        if (seconds <= 1) {
          window.clearInterval(timer);
          void accept();
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [accept, draft]);

  const capture = () => {
    const video = videoRef.current;
    if (stream && video?.videoWidth) {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      canvas.getContext("2d")?.drawImage(video, 0, 0);
      setDecisionSeconds(10);
      setDraft(canvas.toDataURL("image/jpeg", 0.92));
    } else {
      setDecisionSeconds(10);
      setDraft(createFallbackFrame(slot.slot_index));
    }
    setStatus("Review the frame. It stays local until you choose Next or the timer reaches zero.");
  };

  return (
    <section className="together-capture-card neo-card">
      <header><span>YOUR TURN · SLOT {slot.slot_index + 1}</span><b>{draft ? `${decisionSeconds}s TO DECIDE` : "READY"}</b></header>
      <div className="together-camera-view">
        {draft ? <img src={draft} alt="Captured frame awaiting your decision" /> : stream ? <video ref={videoRef} playsInline muted aria-label="Live Together camera preview" /> : <div><span>●</span><b>CAMERA READY WHEN YOU ARE</b></div>}
      </div>
      <p role="status" aria-live="polite">{status}</p>
      <div className="button-row">
        {!stream && !draft ? <NeoButton tone="yellow" onClick={() => void onRequestCamera()}>Use my camera</NeoButton> : null}
        {!draft ? <NeoButton tone="pink" onClick={capture}>{stream ? "Capture frame" : "Use camera-free frame"}</NeoButton> : null}
        {draft ? <NeoButton tone="white" onClick={() => { setDraft(""); setStatus("Retake locally—nothing was uploaded."); }}>Retake</NeoButton> : null}
        {draft ? <NeoButton tone="green" onClick={() => void accept()}>Next · accept frame</NeoButton> : null}
      </div>
    </section>
  );
}

export function TogetherStage({ onExit }: { onExit: () => void }) {
  const configured = hasSupabaseBrowserConfig();
  const turnstileConfigured = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
  const [action, setAction] = useState<EntryAction>("create");
  const [displayName, setDisplayName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [layout, setLayout] = useState<LayoutChoice>(DEFAULT_SETTINGS.layout);
  const [puzzleSize, setPuzzleSize] = useState<PuzzleSize>(DEFAULT_SETTINGS.puzzleSize);
  const [consent, setConsent] = useState(false);
  const [authTurnstileToken, setAuthTurnstileToken] = useState("");
  const [actionTurnstileToken, setActionTurnstileToken] = useState("");
  const [turnstileEpoch, setTurnstileEpoch] = useState(0);
  const [identity, setIdentity] = useState<RoomIdentity | null>(null);
  const [snapshot, setSnapshot] = useState<RoomSnapshot | null>(null);
  const [photoUrls, setPhotoUrls] = useState<Map<string, string>>(new Map());
  const [status, setStatus] = useState(configured ? "Create a room or join with a six-character code." : "Momenza Together needs Supabase configuration before it can connect.");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(0);
  const [remixing, setRemixing] = useState(false);
  const [remixReady, setRemixReady] = useState<EditorSnapshot | null>(null);
  const [filter, setFilter] = useState<FilterChoice>("normal");
  const togetherStreamRef = useRef<MediaStream | null>(null);
  const refreshVersionRef = useRef(0);
  const [togetherStream, setTogetherStream] = useState<MediaStream | null>(null);

  const refresh = useCallback(async (roomId = identity?.room_id) => {
    if (!roomId) return;
    const requestVersion = ++refreshVersionRef.current;
    const next = await fetchRoomSnapshot(roomId);
    const urls = await signedRoomPhotoUrls(next.photoSlots);
    if (requestVersion !== refreshVersionRef.current) return;
    setSnapshot(next);
    setPhotoUrls(urls);
  }, [identity?.room_id]);

  useEffect(() => {
    const queryCode = new URLSearchParams(window.location.search).get("room");
    if (queryCode) queueMicrotask(() => { setAction("join"); setRoomCode(queryCode.toUpperCase().slice(0, 6)); });
    if (!configured) return;
    const restore = async () => {
      const saved = window.localStorage.getItem(SAVED_ROOM_KEY);
      if (!saved) return;
      try {
        const parsed = JSON.parse(saved) as RoomIdentity;
        const session = await getSupabaseBrowserClient().auth.getSession();
        if (!session.data.session) return;
        setIdentity(parsed);
        await refresh(parsed.room_id);
        setStatus("Your anonymous room session was restored.");
      } catch {
        window.localStorage.removeItem(SAVED_ROOM_KEY);
      }
    };
    void restore();
  // Restore once. Realtime refreshes take over after the saved identity is loaded.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configured]);

  useEffect(() => {
    if (!identity) return;
    const channel = subscribeToRoom(identity.room_id, () => void refresh(identity.room_id));
    const heartbeat = window.setInterval(() => {
      void getSupabaseBrowserClient().rpc("heartbeat_together", { requested_room_id: identity.room_id, requested_stage: snapshot?.room.status ?? "lobby" });
    }, 20_000);
    const onVisibility = () => {
      const state = document.hidden ? "away" : "online";
      void getSupabaseBrowserClient().from("participants").update({ presence_status: state, last_seen_at: new Date().toISOString() }).eq("id", identity.participant_id);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", onVisibility);
      void getSupabaseBrowserClient().removeChannel(channel);
    };
  }, [identity, refresh, snapshot?.room.status]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (snapshot?.room.status === "capturing") return;
    stopMediaStream(togetherStreamRef.current);
    togetherStreamRef.current = null;
  }, [snapshot?.room.status]);

  useEffect(() => () => stopMediaStream(togetherStreamRef.current), []);

  const submitEntry = async () => {
    if (!configured || !consent || busy) return;
    setBusy(true);
    setStatus("Starting a private anonymous room session…");
    try {
      const session = await ensureAnonymousSession(authTurnstileToken || undefined);
      const response = await fetch("/api/together/rooms", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action, displayName, roomCode, layout, puzzleSize, turnstileToken: actionTurnstileToken }),
      });
      const result = await response.json() as RoomIdentity & { error?: string };
      if (!response.ok || result.error) throw new Error(result.error || "The room request failed.");
      setIdentity(result);
      window.localStorage.setItem(SAVED_ROOM_KEY, JSON.stringify(result));
      await refresh(result.room_id);
      setStatus(action === "create" ? "Room created. Invite at least one guest." : "You joined the room.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Momenza Together could not connect.");
    } finally {
      if (turnstileConfigured) {
        setAuthTurnstileToken("");
        setActionTurnstileToken("");
        setTurnstileEpoch((value) => value + 1);
      }
      setBusy(false);
    }
  };

  const startRoom = async () => {
    if (!identity) return;
    setBusy(true);
    const result = await getSupabaseBrowserClient().rpc("start_together_room", { requested_room_id: identity.room_id });
    if (result.error) setStatus(result.error.message); else await refresh();
    setBusy(false);
  };

  const requestTogetherCamera = async () => {
    if (togetherStreamRef.current) return;
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
      togetherStreamRef.current = next;
      setTogetherStream(next);
    } catch {
      setStatus("Camera access was unavailable. The camera-free frame remains available for this turn.");
    }
  };

  const completePuzzle = async () => {
    if (!identity) return;
    const completion = await getSupabaseBrowserClient().rpc("complete_together_puzzle", { requested_room_id: identity.room_id });
    if (completion.error) setStatus(completion.error.message); else { setStatus("Puzzle time frozen on the server."); await refresh(); }
  };

  const saveRemix = async (editor: EditorSnapshot) => {
    if (!identity) return;
    const result = await getSupabaseBrowserClient().rpc("save_together_remix", {
      requested_room_id: identity.room_id,
      requested_editor_state: editor,
      requested_preview_path: null,
      requested_export_path: null,
    });
    if (result.error) { setStatus(result.error.message); return; }
    setRemixReady(editor);
    setStatus("Your independent remix state is saved.");
  };

  const exportRemix = async () => {
    if (!identity || !snapshot || !remixReady) return;
    setBusy(true);
    try {
      const photos = snapshot.photoSlots.map((slot) => slot.storage_object_path ? photoUrls.get(slot.storage_object_path) ?? "" : "").filter(Boolean);
      const blob = await renderMemory(photos, remixReady.decorations, "story", snapshot.room.layout_identifier, remixReady.drawing, remixReady.background, remixReady.frame, filter);
      const path = await uploadRemixExport(identity.room_id, identity.participant_id, blob);
      const saved = await getSupabaseBrowserClient().rpc("save_together_remix", {
        requested_room_id: identity.room_id,
        requested_editor_state: remixReady,
        requested_preview_path: null,
        requested_export_path: path,
      });
      if (saved.error) throw new Error(saved.error.message);
      downloadBlob(blob, `momenza-together-${snapshot.room.code}-${Date.now()}.png`);
      setStatus("Your private remix export is ready and saved at this deliberate checkpoint.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Your remix could not be exported.");
    } finally {
      setBusy(false);
    }
  };

  const handleAuthTurnstile = useCallback((token: string) => setAuthTurnstileToken(token), []);
  const handleActionTurnstile = useCallback((token: string) => setActionTurnstileToken(token), []);
  const participant = snapshot?.participants.find((item) => item.id === identity?.participant_id);
  const isHost = participant?.role === "host";
  const currentSlot = snapshot?.photoSlots.find((slot) => slot.slot_index === snapshot.room.current_slot_index);
  const currentOwner = snapshot?.participants.find((item) => item.id === currentSlot?.owner_participant_id);
  const myAttempt = snapshot?.puzzleAttempts.find((attempt) => attempt.participant_id === identity?.participant_id);
  const myRemix = snapshot?.remixes.find((remix) => remix.participant_id === identity?.participant_id);
  const acceptedPhotos = snapshot?.photoSlots.map((slot) => slot.storage_object_path ? photoUrls.get(slot.storage_object_path) ?? "" : "").filter(Boolean) ?? [];
  const invitationLink = typeof window === "undefined" || !snapshot ? "" : `${window.location.origin}/?room=${snapshot.room.code}`;
  const turnRemaining = snapshot?.room.turn_started_at ? Math.min(TURN_LIMIT_MS, Math.max(0, TURN_LIMIT_MS - (now - new Date(snapshot.room.turn_started_at).getTime()))) : TURN_LIMIT_MS;

  useEffect(() => {
    if (!snapshot || !identity || !myAttempt || myAttempt.server_started_at !== null || myAttempt.completion_status === "completed") return;
    let cancelled = false;
    const start = async () => {
      const result = await getSupabaseBrowserClient().rpc("start_together_puzzle", { requested_room_id: snapshot.room.id });
      if (!cancelled && !result.error) await refresh(snapshot.room.id);
      if (!cancelled && result.error) setStatus(result.error.message);
    };
    void start();
    return () => { cancelled = true; };
  }, [identity, myAttempt, refresh, snapshot]);

  if (!configured) {
    return <main className="app-screen section-shell together-screen"><div className="stage-heading"><span className="step-kicker">MOMENZA TOGETHER</span><HighlightedHeading as="h1" lines={[{ text: "READY FOR" }, { text: "SUPABASE", tone: "blue" }]} /><p>The complete Together interface is installed, but this deployment has no Supabase browser configuration yet. Solo Mode remains fully device-local.</p></div><div className="together-config-note neo-card"><h2>Account setup required</h2><p>Add the four Supabase and site variables from <code>.env.example</code>, run the versioned migration, enable anonymous sign-ins, and configure Turnstile before creating a room.</p><NeoButton tone="white" onClick={onExit}>Return to Solo Mode</NeoButton></div></main>;
  }

  if (!snapshot || !identity) {
    return (
      <main className="app-screen section-shell together-screen">
        <div className="stage-heading stage-heading--compact"><span className="step-kicker">MOMENZA TOGETHER / CONSENT</span><HighlightedHeading as="h1" lines={[{ text: "MAKE A ROOM" }, { text: "SHARE A MOMENT", tone: "blue" }]} /><p>Accepted photos are temporarily uploaded and shared only with participants in this room. Room data and photos are deleted after 24 hours.</p></div>
        <div className="together-entry-grid">
          <section className="together-entry-card neo-card">
            <div className="mode-tabs"><button className={action === "create" ? "is-active" : ""} onClick={() => setAction("create")}>Create room</button><button className={action === "join" ? "is-active" : ""} onClick={() => setAction("join")}>Join room</button></div>
            <label className="field-label">Display name<input value={displayName} maxLength={32} autoComplete="nickname" onChange={(event) => setDisplayName(event.target.value)} /></label>
            {action === "join" ? <label className="field-label">Six-character room code<input value={roomCode} maxLength={6} autoCapitalize="characters" onChange={(event) => setRoomCode(event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))} /></label> : null}
            {action === "create" ? <><h2>Layout</h2><div className="together-layout-options">{LAYOUTS.map((option) => <button key={option.id} className={layout === option.id ? "is-selected" : ""} onClick={() => setLayout(option.id)} aria-pressed={layout === option.id}><span className={`layout-preview layout-preview--${option.id}`}>{Array.from({ length: option.photoCount }, (_, index) => <i key={index} />)}</span><b>{option.title}</b><small>{option.photoCount} participant slots</small></button>)}</div><h2>Puzzle size</h2><div className="together-size-options">{SUPPORTED_PUZZLE_SIZES.map((size) => <button key={size} className={puzzleSize === size ? "is-selected" : ""} onClick={() => setPuzzleSize(size)} aria-pressed={puzzleSize === size}>{size}×{size}</button>)}</div></> : null}
            <label className="consent-check"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} /><span>I consent to accepted photos being privately shared with this room for up to 24 hours.</span></label>
            {turnstileConfigured ? (
              <div className="together-verification-group">
                <TurnstileWidget key={`auth-${turnstileEpoch}`} label="Anonymous session verification" onToken={handleAuthTurnstile} />
                <TurnstileWidget key={`action-${turnstileEpoch}`} label="Room action verification" onToken={handleActionTurnstile} />
              </div>
            ) : <TurnstileWidget onToken={handleActionTurnstile} />}
            <NeoButton tone="blue" onClick={() => void submitEntry()} disabled={!consent || !displayName.trim() || (action === "join" && roomCode.length !== 6) || busy}>{busy ? "Connecting…" : action === "create" ? "Create private room" : "Join private room"}</NeoButton>
            <p className="status-message" role="status">{status}</p>
          </section>
          <aside className="together-privacy-card"><span>24H</span><h2>Temporary by design</h2><p>The room code finds the room, but your anonymous authenticated session authorizes access. Only accepted captures leave your device; retakes stay local.</p><ul><li>Private storage</li><li>Participant-only reads</li><li>Independent remixes</li><li>Automatic expiration</li></ul><NeoButton tone="white" compact onClick={onExit}>Back to Solo Mode</NeoButton></aside>
        </div>
      </main>
    );
  }

  if (roomIsExpired(snapshot.room.expires_at)) {
    return <main className="app-screen section-shell together-screen"><div className="stage-heading"><HighlightedHeading as="h1" lines={[{ text: "ROOM" }, { text: "EXPIRED", tone: "pink" }]} /><p>This room has reached its 24-hour retention limit and no longer accepts writes.</p></div><NeoButton tone="white" onClick={onExit}>Return home</NeoButton></main>;
  }

  if (snapshot.room.status === "lobby") {
    const guestCount = snapshot.participants.filter((item) => item.role === "guest").length;
    return (
      <main className="app-screen section-shell together-screen">
        <div className="stage-heading stage-heading--compact">
          <span className="step-kicker">MOMENZA TOGETHER / WAITING ROOM</span>
          <HighlightedHeading as="h1" lines={[{ text: "ROOM" }, { text: snapshot.room.code, tone: "yellow" }]} />
          <p>{getLayout(snapshot.room.layout_identifier).title} / {snapshot.room.puzzle_grid_size}x{snapshot.room.puzzle_grid_size} Puzzle Rush / expires {new Date(snapshot.room.expires_at).toLocaleString()}</p>
        </div>
        <section className="waiting-room-grid">
          <div className="room-share neo-card">
            <h2>Invite your people</h2>
            <div className="room-code" aria-label={`Room code ${snapshot.room.code}`}>{snapshot.room.code}</div>
            <div className="button-row">
              <NeoButton tone="yellow" compact onClick={() => void navigator.clipboard.writeText(snapshot.room.code)}>Copy code</NeoButton>
              <NeoButton tone="blue" compact onClick={() => void navigator.clipboard.writeText(invitationLink)}>Copy link</NeoButton>
            </div>
            <p>Configuration is frozen for this room.</p>
          </div>
          <div className="participant-list neo-card">
            <header><h2>Participants</h2><b>{snapshot.participants.length} / {roomCapacity(snapshot.room.layout_identifier)}</b></header>
            {snapshot.participants.map((item) => {
              const presence = participantPresence(item, now);
              return <div key={item.id}><span>{item.join_order}</span><b>{item.display_name}</b>{item.role === "host" ? <em>HOST</em> : null}<i className={`presence presence--${presence}`}>{presence}</i></div>;
            })}
            <p>{roomCapacity(snapshot.room.layout_identifier) - snapshot.participants.length} slots available</p>
            {isHost ? <NeoButton tone="green" onClick={() => void startRoom()} disabled={guestCount === 0 || busy}>{guestCount === 0 ? "Waiting for a guest" : "Start room"}</NeoButton> : <p className="status-message">Waiting for the host to start...</p>}
          </div>
        </section>
      </main>
    );
  }

  if (snapshot.room.status === "capturing") {
    const ownsCurrentTurn = currentSlot?.owner_participant_id === identity.participant_id;
    return (
      <main className="app-screen section-shell together-screen">
        <div className="stage-heading stage-heading--compact">
          <span className="step-kicker">MOMENZA TOGETHER / TURN-BASED CAPTURE</span>
          <HighlightedHeading as="h1" lines={[
            { text: ownsCurrentTurn ? "YOUR TURN" : `${currentOwner?.display_name ?? "NEXT"}'S TURN` },
            { text: `${Math.ceil(turnRemaining / 1000)} SECONDS`, tone: "pink" },
          ]} />
          <p>Only the owner of the current slot can accept its photo. Rejected retakes remain local and accepted photos cannot be silently removed.</p>
        </div>
        <div className="together-progress" aria-label="Photo slot progress">
          {snapshot.photoSlots.map((slot) => (
            <div key={slot.id} className={`${slot.status === "accepted" ? "is-complete" : ""} ${slot.id === currentSlot?.id ? "is-current" : ""}`}>
              <span>{slot.slot_index + 1}</span>
              <b>{snapshot.participants.find((item) => item.id === slot.owner_participant_id)?.display_name ?? "Unassigned"}</b>
              <small>{slot.status}</small>
            </div>
          ))}
        </div>
        {ownsCurrentTurn && currentSlot ? (
          <TogetherCaptureCard key={currentSlot.id} roomId={snapshot.room.id} slot={currentSlot} stream={togetherStream} onRequestCamera={requestTogetherCamera} onAccepted={() => refresh()} />
        ) : (
          <section className="turn-wait-card neo-card">
            <span aria-hidden="true">*</span>
            <h2>Keep this tab nearby</h2>
            <p>{currentOwner?.display_name ?? "Another participant"} is choosing the next accepted frame. The room updates automatically.</p>
            {turnRemaining === 0 ? <NeoButton tone="yellow" onClick={async () => { const result = await getSupabaseBrowserClient().rpc("reassign_expired_turn", { requested_room_id: snapshot.room.id }); if (result.error) setStatus(result.error.message); else await refresh(); }}>Use expired-turn fallback</NeoButton> : null}
          </section>
        )}
        <p className="status-message" role="status">{status}</p>
      </main>
    );
  }

  if (myAttempt && myAttempt.completion_status !== "completed" && !remixing) {
    const sourceSlot = snapshot.photoSlots.find((slot) => slot.id === myAttempt.source_photo_slot_id);
    const source = sourceSlot?.storage_object_path ? photoUrls.get(sourceSlot.storage_object_path) : undefined;
    return source ? <PuzzleStage photo={source} size={snapshot.room.puzzle_grid_size} demoMode={process.env.NEXT_PUBLIC_MOMENZA_E2E_MOCK === "1"} recommendation={recommendDifficulty([])} onFinish={() => void completePuzzle()} /> : <main className="app-screen section-shell together-screen"><p className="status-message">Preparing your participant-owned puzzle photo…</p></main>;
  }

  if (!remixing && !remixReady) {
    const leaderboard = buildLeaderboard(snapshot.puzzleAttempts, snapshot.participants, now);
    return <main className="app-screen section-shell together-screen"><div className="stage-heading stage-heading--compact"><span className="step-kicker">MULTIPLAYER PUZZLE RUSH</span><HighlightedHeading as="h1" lines={[{ text: "LIVE" }, { text: "LEADERBOARD", tone: "green" }]} /><p>Your duration was measured and frozen on the server. Remix Studio time is not included.</p></div><ol className="leaderboard neo-card">{leaderboard.map((entry) => <li key={entry.participantId}><span>{entry.rank ?? "—"}</span><b>{entry.displayName}</b><em>{entry.status === "completed" && entry.durationMs !== null ? `${(entry.durationMs / 1000).toFixed(1)}s` : entry.status === "disconnected" ? "Disconnected" : "Still solving"}</em></li>)}</ol><NeoButton tone="pink" onClick={() => { setRemixing(true); if (myRemix) setRemixReady(editorSnapshotFrom(myRemix.editor_state)); }}>Open my Remix Studio</NeoButton></main>;
  }

  if (remixing && !remixReady) {
    return <EditorStage photos={acceptedPhotos} layout={snapshot.room.layout_identifier} filter={filter} onFilterChange={setFilter} initialSnapshot={editorSnapshotFrom(myRemix?.editor_state)} onFinish={(editor) => void saveRemix(editor)} />;
  }

  return <main className="app-screen section-shell together-screen"><div className="stage-heading stage-heading--compact"><span className="step-kicker">MY MOMENZA TOGETHER REMIX</span><HighlightedHeading as="h1" lines={[{ text: "YOURS TO" }, { text: "KEEP", tone: "yellow" }]} /><p>Your editor state is isolated from every other participant. Exporting now creates one deliberate private checkpoint and downloads your PNG.</p></div><section className="together-export-card neo-card"><div className={`final-preview final-preview--${snapshot.room.layout_identifier}`}><div className={`final-preview-grid photo-filter--${filter}`}>{acceptedPhotos.map((photo, index) => <img src={photo} alt={`Shared room frame ${index + 1}`} key={photo} />)}</div></div><div><h2>Private participant export</h2><p>{status}</p><NeoButton tone="green" onClick={() => void exportRemix()} disabled={busy}>{busy ? "Preparing…" : "Save & download my remix"}</NeoButton><NeoButton tone="white" onClick={() => { setRemixReady(null); setRemixing(true); }}>Back to my editor</NeoButton></div></section></main>;
}
