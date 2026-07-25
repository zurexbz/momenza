"use client";

import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "../supabase/browser";
import type { RoomSnapshot, TogetherParticipant, TogetherPhotoSlot, TogetherPuzzleAttempt, TogetherRemix, TogetherRoom } from "./types";

function resultOrThrow<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null) throw new Error("The room state is unavailable.");
  return result.data;
}

export async function fetchRoomSnapshot(roomId: string): Promise<RoomSnapshot> {
  const supabase = getSupabaseBrowserClient();
  const [roomResult, participantsResult, slotsResult, attemptsResult, remixesResult] = await Promise.all([
    supabase.from("rooms").select("*").eq("id", roomId).single(),
    supabase.from("participants").select("*").eq("room_id", roomId).order("join_order"),
    supabase.from("photo_slots").select("*").eq("room_id", roomId).order("slot_index"),
    supabase.from("puzzle_attempts").select("*").eq("room_id", roomId),
    supabase.from("remixes").select("*").eq("room_id", roomId),
  ]);
  return {
    room: resultOrThrow(roomResult) as TogetherRoom,
    participants: resultOrThrow(participantsResult) as TogetherParticipant[],
    photoSlots: resultOrThrow(slotsResult) as TogetherPhotoSlot[],
    puzzleAttempts: resultOrThrow(attemptsResult) as TogetherPuzzleAttempt[],
    remixes: resultOrThrow(remixesResult) as TogetherRemix[],
  };
}

export function subscribeToRoom(roomId: string, onChange: () => void): RealtimeChannel {
  const supabase = getSupabaseBrowserClient();
  return supabase.channel(`momenza-room-${roomId}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "rooms", filter: `id=eq.${roomId}` }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "participants", filter: `room_id=eq.${roomId}` }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "photo_slots", filter: `room_id=eq.${roomId}` }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "puzzle_attempts", filter: `room_id=eq.${roomId}` }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "remixes", filter: `room_id=eq.${roomId}` }, onChange)
    .subscribe();
}

export async function signedRoomPhotoUrls(slots: readonly TogetherPhotoSlot[]): Promise<Map<string, string>> {
  const paths = slots.flatMap((slot) => slot.storage_object_path ? [slot.storage_object_path] : []);
  if (paths.length === 0) return new Map();
  const result = await getSupabaseBrowserClient().storage.from("room-photos").createSignedUrls(paths, 10 * 60);
  if (result.error) throw new Error(result.error.message);
  return new Map(result.data.flatMap((entry) => entry.path && entry.signedUrl ? [[entry.path, entry.signedUrl] as const] : []));
}

export async function uploadAcceptedRoomPhoto(roomId: string, slotId: string, blob: Blob): Promise<string> {
  const path = `${roomId}/${slotId}/${crypto.randomUUID()}.jpg`;
  const result = await getSupabaseBrowserClient().storage.from("room-photos").upload(path, blob, {
    contentType: "image/jpeg",
    upsert: false,
    cacheControl: "3600",
  });
  if (result.error) throw new Error(result.error.message);
  return result.data.path;
}

export async function uploadRemixExport(roomId: string, participantId: string, blob: Blob): Promise<string> {
  const path = `${roomId}/${participantId}/export-${Date.now()}.png`;
  const result = await getSupabaseBrowserClient().storage.from("remix-exports").upload(path, blob, {
    contentType: "image/png",
    upsert: false,
    cacheControl: "3600",
  });
  if (result.error) throw new Error(result.error.message);
  return result.data.path;
}
