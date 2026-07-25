import type { LayoutChoice, PuzzleSize } from "../../types";

export type RoomStatus = "lobby" | "capturing" | "puzzle" | "remix" | "complete" | "expired";
export type PresenceStatus = "online" | "away" | "disconnected";

export type TogetherRoom = {
  id: string;
  code: string;
  host_participant_id: string | null;
  layout_identifier: LayoutChoice;
  slot_count: number;
  puzzle_grid_size: PuzzleSize;
  status: RoomStatus;
  configuration_version: number;
  current_slot_index: number | null;
  turn_started_at: string | null;
  created_at: string;
  started_at: string | null;
  expires_at: string;
};

export type TogetherParticipant = {
  id: string;
  user_id: string;
  room_id: string;
  display_name: string;
  role: "host" | "guest";
  join_order: number;
  presence_status: PresenceStatus;
  current_stage: string;
  last_seen_at: string;
};

export type TogetherPhotoSlot = {
  id: string;
  room_id: string;
  slot_index: number;
  owner_participant_id: string | null;
  storage_object_path: string | null;
  status: "waiting" | "capturing" | "accepted";
  accepted_at: string | null;
};

export type TogetherPuzzleAttempt = {
  id: string;
  room_id: string;
  participant_id: string;
  source_photo_slot_id: string;
  puzzle_seed: number;
  grid_size: PuzzleSize;
  server_started_at: string | null;
  server_completed_at: string | null;
  duration_ms: number | null;
  completion_status: "waiting" | "solving" | "completed" | "disconnected";
};

export type TogetherRemix = {
  id: string;
  room_id: string;
  participant_id: string;
  editor_state: Record<string, unknown>;
  preview_object_path: string | null;
  export_object_path: string | null;
  updated_at: string;
};

export type RoomSnapshot = {
  room: TogetherRoom;
  participants: TogetherParticipant[];
  photoSlots: TogetherPhotoSlot[];
  puzzleAttempts: TogetherPuzzleAttempt[];
  remixes: TogetherRemix[];
};
