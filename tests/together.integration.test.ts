import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { allocatePhotoSlots, buildLeaderboard, canAcceptCurrentTurn, canDeletePhoto, roomCapacity, roomIsExpired, serverPuzzleDuration } from "../app/lib/together/domain";
import type { TogetherParticipant, TogetherPhotoSlot, TogetherPuzzleAttempt } from "../app/lib/together/types";

const slot = (owner: string, status: TogetherPhotoSlot["status"] = "capturing"): TogetherPhotoSlot => ({ id: "slot", room_id: "room", slot_index: 0, owner_participant_id: owner, storage_object_path: status === "accepted" ? "room/slot/photo.jpg" : null, status, accepted_at: status === "accepted" ? "2026-07-25T00:00:00Z" : null });

describe("Momenza Together rules", () => {
  it("enforces layout capacity and gives unused slots to the host", () => {
    expect(roomCapacity("strip-1x3")).toBe(3);
    expect(roomCapacity("square-2x2")).toBe(4);
    expect(roomCapacity("strip-2x3")).toBe(6);
    expect(allocatePhotoSlots(["A", "B"], "A", 3)).toEqual(["A", "B", "A"]);
    expect(allocatePhotoSlots(["A", "B", "C"], "A", 4)).toEqual(["A", "B", "C", "A"]);
    expect(allocatePhotoSlots(["A", "B", "C", "D"], "A", 6)).toEqual(["A", "B", "C", "D", "A", "A"]);
    expect(() => allocatePhotoSlots(["A", "B", "C", "D"], "A", 3)).toThrow(/capacity/i);
  });

  it("authorizes only the current owner and protects accepted guest photos from the host", () => {
    expect(canAcceptCurrentTurn(slot("guest"), "guest", 0)).toBe(true);
    expect(canAcceptCurrentTurn(slot("guest"), "host", 0)).toBe(false);
    expect(canDeletePhoto(slot("guest", "accepted"), "host")).toBe(false);
    expect(canDeletePhoto(slot("guest", "accepted"), "guest")).toBe(false);
  });

  it("uses server timestamps and isolates participant leaderboard records", () => {
    expect(serverPuzzleDuration("2026-07-25T00:00:00.000Z", "2026-07-25T00:00:04.250Z")).toBe(4250);
    expect(roomIsExpired("2026-07-24T00:00:00Z", new Date("2026-07-25T00:00:00Z").getTime())).toBe(true);
    const participants = [{ id: "A", display_name: "A" }, { id: "B", display_name: "B" }] as TogetherParticipant[];
    const attempts = [
      { participant_id: "A", completion_status: "completed", duration_ms: 4200 },
      { participant_id: "B", completion_status: "solving", duration_ms: null },
    ] as TogetherPuzzleAttempt[];
    expect(buildLeaderboard(attempts, participants).map((entry) => [entry.displayName, entry.status])).toEqual([["A", "completed"], ["B", "solving"]]);
  });

  it("marks a stale unfinished participant as disconnected", () => {
    const participants = [{ id: "B", display_name: "B", presence_status: "online", last_seen_at: "2026-07-25T00:00:00Z" }] as TogetherParticipant[];
    const attempts = [{ participant_id: "B", completion_status: "solving", duration_ms: null }] as TogetherPuzzleAttempt[];
    const leaderboard = buildLeaderboard(attempts, participants, new Date("2026-07-25T00:01:00Z").getTime());
    expect(leaderboard[0].status).toBe("disconnected");
  });

  it("ships RLS, private buckets, expiry rejection, and remix ownership policies", () => {
    const sql = readFileSync("supabase/migrations/202607250001_momenza_together.sql", "utf8");
    expect(sql).toContain("enable row level security");
    expect(sql).toContain("room_photo_owner_delete_unaccepted");
    expect(sql).toContain("remixes_owner_update");
    expect(sql).toContain("expires_at <= now()");
    expect(sql).toContain("Only the host can start the room");
    expect(sql).toContain("room.current_slot_index = slot.slot_index");
    expect(sql).toContain("grant execute on function public.accept_together_photo(uuid, text, uuid) to service_role");
    expect(sql).toContain("grant execute on function public.create_together_room(text, integer, text, uuid) to service_role");
    expect(sql).toContain("('room-photos', 'room-photos', false");
  });
});
