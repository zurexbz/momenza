import { getLayout } from "../layouts";
import type { LayoutChoice, PuzzleSize } from "../../types";
import type { TogetherParticipant, TogetherPhotoSlot, TogetherPuzzleAttempt } from "./types";

export const ROOM_RETENTION_MS = 24 * 60 * 60 * 1000;
export const TURN_LIMIT_MS = 2 * 60 * 1000;
export const RECONNECT_GRACE_MS = 30 * 1000;
export const PRESENCE_STALE_MS = 45 * 1000;

export function roomCapacity(layout: LayoutChoice): number {
  return getLayout(layout).photoCount;
}

export function isSupportedTogetherConfig(layout: LayoutChoice, puzzleSize: PuzzleSize): boolean {
  return ["strip-1x3", "strip-2x3", "square-2x2"].includes(layout) && [2, 3, 4].includes(puzzleSize);
}

export function allocatePhotoSlots(participantIds: readonly string[], hostParticipantId: string, slotCount: number): string[] {
  if (participantIds.length === 0 || !participantIds.includes(hostParticipantId)) throw new Error("A room needs a host participant.");
  if (participantIds.length > slotCount) throw new Error("The room is over capacity.");
  return Array.from({ length: slotCount }, (_, index) => participantIds[index] ?? hostParticipantId);
}

export function canAcceptCurrentTurn(slot: TogetherPhotoSlot, participantId: string, currentSlotIndex: number | null): boolean {
  return slot.slot_index === currentSlotIndex && slot.owner_participant_id === participantId && slot.status !== "accepted";
}

export function canDeletePhoto(slot: TogetherPhotoSlot, participantId: string): boolean {
  return slot.owner_participant_id === participantId && slot.status !== "accepted";
}

export function serverPuzzleDuration(startedAt: string, completedAt: string): number {
  return Math.max(0, new Date(completedAt).getTime() - new Date(startedAt).getTime());
}

export function roomIsExpired(expiresAt: string, now = Date.now()): boolean {
  return new Date(expiresAt).getTime() <= now;
}

export function participantPresence(participant: TogetherParticipant, now = Date.now()): TogetherParticipant["presence_status"] {
  const lastSeen = new Date(participant.last_seen_at).getTime();
  if (participant.presence_status === "disconnected" || (Number.isFinite(lastSeen) && now - lastSeen > PRESENCE_STALE_MS)) return "disconnected";
  return participant.presence_status;
}

export function deterministicPuzzleSeed(roomId: string, participantId: string): number {
  let hash = 2166136261;
  for (const character of `${roomId}:${participantId}`) {
    hash ^= character.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function buildLeaderboard(attempts: readonly TogetherPuzzleAttempt[], participants: readonly TogetherParticipant[], now = Date.now()) {
  const participantById = new Map(participants.map((participant) => [participant.id, participant]));
  return [...attempts]
    .sort((left, right) => {
      if (left.completion_status === "completed" && right.completion_status !== "completed") return -1;
      if (right.completion_status === "completed" && left.completion_status !== "completed") return 1;
      return (left.duration_ms ?? Number.POSITIVE_INFINITY) - (right.duration_ms ?? Number.POSITIVE_INFINITY);
    })
    .map((attempt, index) => {
      const participant = participantById.get(attempt.participant_id);
      const status = attempt.completion_status !== "completed" && participant && participantPresence(participant, now) === "disconnected"
        ? "disconnected"
        : attempt.completion_status;
      return {
        rank: attempt.completion_status === "completed" ? index + 1 : null,
        participantId: attempt.participant_id,
        displayName: participant?.display_name ?? "Participant",
        status,
        durationMs: attempt.duration_ms,
      };
    });
}
