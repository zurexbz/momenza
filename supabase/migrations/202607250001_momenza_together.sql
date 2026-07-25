-- Momenza Together v1: authoritative rooms, private media, realtime state, and cleanup.
create extension if not exists pgcrypto with schema extensions;

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{6}$'),
  host_participant_id uuid,
  layout_identifier text not null check (layout_identifier in ('strip-1x3', 'strip-2x3', 'square-2x2')),
  slot_count smallint not null check (slot_count in (3, 4, 6)),
  puzzle_grid_size smallint not null check (puzzle_grid_size in (2, 3, 4)),
  status text not null default 'lobby' check (status in ('lobby', 'capturing', 'puzzle', 'remix', 'complete', 'expired')),
  configuration_version integer not null default 1,
  current_slot_index smallint,
  turn_started_at timestamptz,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  expires_at timestamptz not null default (now() + interval '24 hours'),
  constraint layout_capacity_matches check (
    (layout_identifier = 'strip-1x3' and slot_count = 3) or
    (layout_identifier = 'square-2x2' and slot_count = 4) or
    (layout_identifier = 'strip-2x3' and slot_count = 6)
  ),
  constraint current_slot_in_range check (current_slot_index is null or (current_slot_index >= 0 and current_slot_index < slot_count))
);

create table public.participants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 32),
  role text not null check (role in ('host', 'guest')),
  join_order smallint not null check (join_order > 0),
  presence_status text not null default 'online' check (presence_status in ('online', 'away', 'disconnected')),
  current_stage text not null default 'lobby',
  last_seen_at timestamptz not null default now(),
  unique (room_id, user_id),
  unique (room_id, join_order)
);

alter table public.rooms
  add constraint rooms_host_participant_fk foreign key (host_participant_id) references public.participants(id) on delete set null;

create table public.photo_slots (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  slot_index smallint not null check (slot_index >= 0),
  owner_participant_id uuid references public.participants(id) on delete restrict,
  storage_object_path text,
  status text not null default 'waiting' check (status in ('waiting', 'capturing', 'accepted')),
  accepted_at timestamptz,
  unique (room_id, slot_index),
  unique (room_id, owner_participant_id, slot_index),
  constraint accepted_photo_is_complete check (
    (status = 'accepted' and storage_object_path is not null and accepted_at is not null) or status <> 'accepted'
  )
);

create table public.puzzle_attempts (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  source_photo_slot_id uuid not null references public.photo_slots(id) on delete restrict,
  puzzle_seed bigint not null,
  grid_size smallint not null check (grid_size in (2, 3, 4)),
  server_started_at timestamptz,
  server_completed_at timestamptz,
  duration_ms bigint,
  completion_status text not null default 'waiting' check (completion_status in ('waiting', 'solving', 'completed', 'disconnected')),
  unique (room_id, participant_id),
  constraint completed_attempt_is_frozen check (
    (completion_status = 'completed' and server_started_at is not null and server_completed_at is not null and duration_ms is not null) or completion_status <> 'completed'
  )
);

create table public.remixes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  editor_state jsonb not null default '{}'::jsonb,
  preview_object_path text,
  export_object_path text,
  updated_at timestamptz not null default now(),
  unique (room_id, participant_id)
);

create table public.rate_limit_events (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  action text not null,
  created_at timestamptz not null default now()
);

create index rooms_code_idx on public.rooms (code);
create index rooms_expiration_idx on public.rooms (expires_at, status);
create index participants_room_membership_idx on public.participants (room_id, user_id);
create index participants_presence_idx on public.participants (room_id, presence_status, last_seen_at);
create index photo_slots_owner_idx on public.photo_slots (room_id, owner_participant_id, slot_index);
create index puzzle_leaderboard_idx on public.puzzle_attempts (room_id, completion_status, duration_ms);
create index remixes_owner_idx on public.remixes (room_id, participant_id);
create index rate_limit_lookup_idx on public.rate_limit_events (user_id, action, created_at desc);

create or replace function public.is_room_participant(requested_room_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.participants where room_id = requested_room_id and user_id = auth.uid()) $$;

create or replace function public.current_participant_id(requested_room_id uuid)
returns uuid language sql stable security definer set search_path = public
as $$ select id from public.participants where room_id = requested_room_id and user_id = auth.uid() limit 1 $$;

create or replace function public.room_accepts_writes(requested_room_id uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.rooms where id = requested_room_id and expires_at > now() and status <> 'expired') $$;

alter table public.rooms enable row level security;
alter table public.participants enable row level security;
alter table public.photo_slots enable row level security;
alter table public.puzzle_attempts enable row level security;
alter table public.remixes enable row level security;
alter table public.rate_limit_events enable row level security;

create policy rooms_member_read on public.rooms for select to authenticated using (public.is_room_participant(id));
create policy participants_member_read on public.participants for select to authenticated using (public.is_room_participant(room_id));
create policy participants_update_self on public.participants for update to authenticated
  using (user_id = auth.uid() and public.room_accepts_writes(room_id))
  with check (user_id = auth.uid() and public.room_accepts_writes(room_id));
create policy photo_slots_member_read on public.photo_slots for select to authenticated using (public.is_room_participant(room_id));
create policy puzzle_attempts_member_read on public.puzzle_attempts for select to authenticated using (public.is_room_participant(room_id));
create policy remixes_member_read on public.remixes for select to authenticated using (public.is_room_participant(room_id));
create policy remixes_owner_insert on public.remixes for insert to authenticated
  with check (participant_id = public.current_participant_id(room_id) and public.room_accepts_writes(room_id));
create policy remixes_owner_update on public.remixes for update to authenticated
  using (participant_id = public.current_participant_id(room_id) and public.room_accepts_writes(room_id))
  with check (participant_id = public.current_participant_id(room_id) and public.room_accepts_writes(room_id));

revoke all on table public.rooms, public.participants, public.photo_slots, public.puzzle_attempts, public.remixes, public.rate_limit_events from anon, authenticated;
grant select on table public.rooms, public.participants, public.photo_slots, public.puzzle_attempts, public.remixes to authenticated;
grant update (display_name, presence_status, current_stage, last_seen_at) on public.participants to authenticated;

create or replace function public.protect_participant_membership_fields()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.user_id <> old.user_id or new.room_id <> old.room_id or new.role <> old.role or new.join_order <> old.join_order then
    raise exception 'Participant identity, role, room, and join order are immutable.';
  end if;
  return new;
end;
$$;
create trigger protect_participant_membership before update on public.participants
for each row execute function public.protect_participant_membership_fields();

create or replace function public.prevent_room_configuration_changes()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.layout_identifier <> old.layout_identifier or new.slot_count <> old.slot_count or new.puzzle_grid_size <> old.puzzle_grid_size then
    raise exception 'Room layout and puzzle size are frozen when the code is created.';
  end if;
  return new;
end;
$$;
create trigger freeze_room_configuration before update on public.rooms
for each row execute function public.prevent_room_configuration_changes();

create or replace function public.generate_momenza_room_code()
returns text language plpgsql volatile security definer set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
begin
  loop
    candidate := '';
    for index in 1..6 loop
      candidate := candidate || substr(alphabet, 1 + floor(random() * length(alphabet))::integer, 1);
    end loop;
    exit when not exists(select 1 from public.rooms where code = candidate);
  end loop;
  return candidate;
end;
$$;

create or replace function public.enforce_rate_limit(requested_user_id uuid, requested_action text, maximum_events integer, window_seconds integer)
returns void language plpgsql volatile security definer set search_path = public as $$
declare
  recent_count integer;
begin
  if requested_user_id is null then raise exception 'Authentication required.'; end if;
  delete from public.rate_limit_events where created_at < now() - interval '24 hours';
  select count(*) into recent_count from public.rate_limit_events
    where user_id = requested_user_id and action = requested_action and created_at > now() - make_interval(secs => window_seconds);
  if recent_count >= maximum_events then raise exception 'Too many attempts. Please wait and try again.'; end if;
  insert into public.rate_limit_events(user_id, action) values (requested_user_id, requested_action);
end;
$$;

create or replace function public.create_together_room(requested_layout text, requested_puzzle_size integer, requested_display_name text, requested_user_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  new_room public.rooms;
  host public.participants;
  capacity integer;
begin
  perform public.enforce_rate_limit(requested_user_id, 'create_room', 5, 600);
  if requested_layout not in ('strip-1x3', 'strip-2x3', 'square-2x2') then raise exception 'Unsupported layout.'; end if;
  if requested_puzzle_size not in (2, 3, 4) then raise exception 'Unsupported puzzle size.'; end if;
  if char_length(trim(requested_display_name)) not between 1 and 32 then raise exception 'Display name must be 1 to 32 characters.'; end if;
  capacity := case requested_layout when 'strip-1x3' then 3 when 'square-2x2' then 4 else 6 end;
  insert into public.rooms(code, layout_identifier, slot_count, puzzle_grid_size)
    values (public.generate_momenza_room_code(), requested_layout, capacity, requested_puzzle_size) returning * into new_room;
  insert into public.participants(user_id, room_id, display_name, role, join_order)
    values (requested_user_id, new_room.id, trim(requested_display_name), 'host', 1) returning * into host;
  update public.rooms set host_participant_id = host.id where id = new_room.id;
  insert into public.photo_slots(room_id, slot_index)
    select new_room.id, generate_series(0, capacity - 1);
  return jsonb_build_object('room_id', new_room.id, 'room_code', new_room.code, 'participant_id', host.id);
end;
$$;

create or replace function public.join_together_room(requested_code text, requested_display_name text, requested_user_id uuid)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare
  target_room public.rooms;
  member public.participants;
  member_count integer;
begin
  perform public.enforce_rate_limit(requested_user_id, 'join_room', 8, 600);
  if char_length(trim(requested_display_name)) not between 1 and 32 then raise exception 'Display name must be 1 to 32 characters.'; end if;
  select * into target_room from public.rooms where code = upper(trim(requested_code)) for update;
  if target_room.id is null then raise exception 'Room code not found.'; end if;
  if target_room.expires_at <= now() or target_room.status = 'expired' then raise exception 'This room has expired.'; end if;
  if target_room.status <> 'lobby' then raise exception 'This room has already started.'; end if;
  select * into member from public.participants where room_id = target_room.id and user_id = requested_user_id;
  if member.id is not null then
    return jsonb_build_object('room_id', target_room.id, 'room_code', target_room.code, 'participant_id', member.id);
  end if;
  select count(*) into member_count from public.participants where room_id = target_room.id;
  if member_count >= target_room.slot_count then raise exception 'This room is full.'; end if;
  insert into public.participants(user_id, room_id, display_name, role, join_order)
    values (requested_user_id, target_room.id, trim(requested_display_name), 'guest', member_count + 1) returning * into member;
  return jsonb_build_object('room_id', target_room.id, 'room_code', target_room.code, 'participant_id', member.id);
end;
$$;

create or replace function public.start_together_room(requested_room_id uuid)
returns public.rooms language plpgsql volatile security definer set search_path = public as $$
declare
  target_room public.rooms;
  member_count integer;
begin
  select * into target_room from public.rooms where id = requested_room_id for update;
  if target_room.id is null or target_room.expires_at <= now() then raise exception 'Room unavailable or expired.'; end if;
  if public.current_participant_id(requested_room_id) <> target_room.host_participant_id then raise exception 'Only the host can start the room.'; end if;
  if target_room.status <> 'lobby' then return target_room; end if;
  select count(*) into member_count from public.participants where room_id = requested_room_id;
  if member_count < 2 then raise exception 'At least one guest must join before the host starts.'; end if;

  update public.photo_slots slot set owner_participant_id = coalesce(
    (select participant.id from public.participants participant where participant.room_id = requested_room_id order by participant.join_order offset slot.slot_index limit 1),
    target_room.host_participant_id
  ) where slot.room_id = requested_room_id;
  update public.photo_slots set status = case when slot_index = 0 then 'capturing' else 'waiting' end where room_id = requested_room_id;
  update public.rooms set status = 'capturing', current_slot_index = 0, turn_started_at = now(), started_at = now()
    where id = requested_room_id returning * into target_room;
  return target_room;
end;
$$;

create or replace function public.accept_together_photo(requested_slot_id uuid, requested_storage_path text, requested_user_id uuid)
returns public.rooms language plpgsql volatile security definer set search_path = public as $$
declare
  target_slot public.photo_slots;
  target_room public.rooms;
  caller_participant uuid;
  next_slot integer;
begin
  select * into target_slot from public.photo_slots where id = requested_slot_id for update;
  if target_slot.id is null then raise exception 'Photo slot not found.'; end if;
  select * into target_room from public.rooms where id = target_slot.room_id for update;
  select id into caller_participant from public.participants where room_id = target_room.id and user_id = requested_user_id;
  if target_room.expires_at <= now() then raise exception 'This room has expired.'; end if;
  if target_slot.status = 'accepted' then return target_room; end if;
  if target_room.status <> 'capturing' or target_room.current_slot_index <> target_slot.slot_index then raise exception 'This is not the current turn.'; end if;
  if target_slot.owner_participant_id <> caller_participant then raise exception 'This photo slot belongs to another participant.'; end if;
  if requested_storage_path not like target_room.id::text || '/' || target_slot.id::text || '/%' then raise exception 'Invalid private storage path.'; end if;

  update public.photo_slots set storage_object_path = requested_storage_path, status = 'accepted', accepted_at = now() where id = target_slot.id;
  select min(slot_index) into next_slot from public.photo_slots where room_id = target_room.id and status <> 'accepted' and slot_index > target_slot.slot_index;
  if next_slot is null then
    update public.rooms set status = 'puzzle', current_slot_index = null, turn_started_at = null where id = target_room.id returning * into target_room;
    insert into public.puzzle_attempts(room_id, participant_id, source_photo_slot_id, puzzle_seed, grid_size)
      select target_room.id, participant.id,
        (select owned.id from public.photo_slots owned where owned.room_id = target_room.id and owned.owner_participant_id = participant.id order by owned.slot_index limit 1),
        abs(hashtextextended(target_room.id::text || ':' || participant.id::text, 0)), target_room.puzzle_grid_size
      from public.participants participant where participant.room_id = target_room.id
      on conflict (room_id, participant_id) do nothing;
  else
    update public.photo_slots set status = 'capturing' where room_id = target_room.id and slot_index = next_slot;
    update public.rooms set current_slot_index = next_slot, turn_started_at = now() where id = target_room.id returning * into target_room;
  end if;
  return target_room;
end;
$$;

create or replace function public.start_together_puzzle(requested_room_id uuid)
returns public.puzzle_attempts language plpgsql volatile security definer set search_path = public as $$
declare attempt public.puzzle_attempts;
begin
  if not public.room_accepts_writes(requested_room_id) then raise exception 'This room has expired.'; end if;
  update public.puzzle_attempts set server_started_at = coalesce(server_started_at, now()), completion_status = case when completion_status = 'waiting' then 'solving' else completion_status end
    where room_id = requested_room_id and participant_id = public.current_participant_id(requested_room_id) returning * into attempt;
  if attempt.id is null then raise exception 'Puzzle attempt not found.'; end if;
  return attempt;
end;
$$;

create or replace function public.complete_together_puzzle(requested_room_id uuid)
returns public.puzzle_attempts language plpgsql volatile security definer set search_path = public as $$
declare attempt public.puzzle_attempts;
begin
  if not public.room_accepts_writes(requested_room_id) then raise exception 'This room has expired.'; end if;
  select * into attempt from public.puzzle_attempts where room_id = requested_room_id and participant_id = public.current_participant_id(requested_room_id) for update;
  if attempt.id is null or attempt.server_started_at is null then raise exception 'Start the puzzle before completing it.'; end if;
  if attempt.completion_status <> 'completed' then
    update public.puzzle_attempts set server_completed_at = now(), duration_ms = floor(extract(epoch from (now() - server_started_at)) * 1000), completion_status = 'completed'
      where id = attempt.id returning * into attempt;
  end if;
  if not exists(select 1 from public.puzzle_attempts where room_id = requested_room_id and completion_status <> 'completed') then
    update public.rooms set status = 'remix' where id = requested_room_id and status = 'puzzle';
  end if;
  return attempt;
end;
$$;

create or replace function public.save_together_remix(requested_room_id uuid, requested_editor_state jsonb, requested_preview_path text default null, requested_export_path text default null)
returns public.remixes language plpgsql volatile security definer set search_path = public as $$
declare saved public.remixes;
declare caller_participant uuid := public.current_participant_id(requested_room_id);
begin
  if caller_participant is null or not public.room_accepts_writes(requested_room_id) then raise exception 'Room membership required or room expired.'; end if;
  if not exists(
    select 1 from public.puzzle_attempts
    where room_id = requested_room_id and participant_id = caller_participant and completion_status = 'completed'
  ) then raise exception 'Complete your puzzle before saving a remix.'; end if;
  insert into public.remixes(room_id, participant_id, editor_state, preview_object_path, export_object_path)
    values (requested_room_id, caller_participant, coalesce(requested_editor_state, '{}'::jsonb), requested_preview_path, requested_export_path)
  on conflict (room_id, participant_id) do update set
    editor_state = excluded.editor_state,
    preview_object_path = coalesce(excluded.preview_object_path, public.remixes.preview_object_path),
    export_object_path = coalesce(excluded.export_object_path, public.remixes.export_object_path),
    updated_at = now()
  returning * into saved;
  return saved;
end;
$$;

create or replace function public.heartbeat_together(requested_room_id uuid, requested_stage text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  update public.participants set presence_status = 'online', current_stage = left(coalesce(requested_stage, 'lobby'), 40), last_seen_at = now()
    where room_id = requested_room_id and user_id = auth.uid() and public.room_accepts_writes(requested_room_id);
end;
$$;

create or replace function public.reassign_expired_turn(requested_room_id uuid)
returns public.photo_slots language plpgsql volatile security definer set search_path = public as $$
declare target_room public.rooms;
declare target_slot public.photo_slots;
declare replacement uuid;
begin
  select * into target_room from public.rooms where id = requested_room_id for update;
  if target_room.expires_at <= now() then raise exception 'This room has expired.'; end if;
  if target_room.status <> 'capturing' or target_room.turn_started_at > now() - interval '150 seconds' then raise exception 'The current turn is still active or in its reconnection grace period.'; end if;
  select * into target_slot from public.photo_slots where room_id = requested_room_id and slot_index = target_room.current_slot_index for update;
  if target_slot.status = 'accepted' then return target_slot; end if;
  select id into replacement from public.participants where room_id = requested_room_id and presence_status = 'online' and last_seen_at > now() - interval '2 minutes'
    order by (id = target_room.host_participant_id) desc, join_order limit 1;
  if replacement is null then raise exception 'No active participant is available for reassignment.'; end if;
  update public.photo_slots set owner_participant_id = replacement, status = 'capturing' where id = target_slot.id returning * into target_slot;
  update public.rooms set turn_started_at = now() where id = requested_room_id;
  return target_slot;
end;
$$;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values
  ('room-photos', 'room-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp']),
  ('remix-exports', 'remix-exports', false, 20971520, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy room_photo_member_read on storage.objects for select to authenticated using (
  bucket_id = 'room-photos' and public.is_room_participant(((storage.foldername(name))[1])::uuid)
);
create policy room_photo_owner_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'room-photos' and exists (
    select 1 from public.photo_slots slot join public.participants participant on participant.id = slot.owner_participant_id join public.rooms room on room.id = slot.room_id
    where slot.room_id = ((storage.foldername(name))[1])::uuid and slot.id = ((storage.foldername(name))[2])::uuid
      and participant.user_id = auth.uid() and slot.status <> 'accepted' and room.expires_at > now()
      and room.status = 'capturing' and room.current_slot_index = slot.slot_index
  )
);
create policy room_photo_owner_delete_unaccepted on storage.objects for delete to authenticated using (
  bucket_id = 'room-photos' and exists (
    select 1 from public.photo_slots slot join public.participants participant on participant.id = slot.owner_participant_id join public.rooms room on room.id = slot.room_id
    where slot.room_id = ((storage.foldername(name))[1])::uuid and slot.id = ((storage.foldername(name))[2])::uuid
      and participant.user_id = auth.uid() and slot.status <> 'accepted' and room.expires_at > now()
  )
);
create policy remix_member_read on storage.objects for select to authenticated using (
  bucket_id = 'remix-exports' and public.is_room_participant(((storage.foldername(name))[1])::uuid)
);
create policy remix_owner_upload on storage.objects for insert to authenticated with check (
  bucket_id = 'remix-exports' and ((storage.foldername(name))[2])::uuid = public.current_participant_id(((storage.foldername(name))[1])::uuid)
    and public.room_accepts_writes(((storage.foldername(name))[1])::uuid)
    and exists (
      select 1 from public.puzzle_attempts attempt
      where attempt.room_id = ((storage.foldername(name))[1])::uuid
        and attempt.participant_id = public.current_participant_id(((storage.foldername(name))[1])::uuid)
        and attempt.completion_status = 'completed'
    )
);
create policy remix_owner_update on storage.objects for update to authenticated using (
  bucket_id = 'remix-exports' and ((storage.foldername(name))[2])::uuid = public.current_participant_id(((storage.foldername(name))[1])::uuid)
    and public.room_accepts_writes(((storage.foldername(name))[1])::uuid)
);

create or replace function public.cleanup_expired_rooms()
returns integer language plpgsql volatile security definer set search_path = public, storage as $$
declare deleted_count integer;
begin
  delete from storage.objects where bucket_id = 'room-photos' and (storage.foldername(name))[1] in (select id::text from public.rooms where expires_at <= now());
  delete from storage.objects where bucket_id = 'remix-exports' and (storage.foldername(name))[1] in (select id::text from public.rooms where expires_at <= now());
  delete from public.rooms where expires_at <= now();
  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.create_together_room(text, integer, text, uuid) from public;
revoke all on function public.join_together_room(text, text, uuid) from public;
revoke all on function public.start_together_room(uuid) from public;
revoke all on function public.accept_together_photo(uuid, text, uuid) from public;
revoke all on function public.start_together_puzzle(uuid) from public;
revoke all on function public.complete_together_puzzle(uuid) from public;
revoke all on function public.save_together_remix(uuid, jsonb, text, text) from public;
revoke all on function public.heartbeat_together(uuid, text) from public;
revoke all on function public.reassign_expired_turn(uuid) from public;
revoke all on function public.cleanup_expired_rooms() from public;
revoke all on function public.generate_momenza_room_code() from public;
revoke all on function public.enforce_rate_limit(uuid, text, integer, integer) from public;
revoke all on function public.is_room_participant(uuid) from public;
revoke all on function public.current_participant_id(uuid) from public;
revoke all on function public.room_accepts_writes(uuid) from public;
grant execute on function public.create_together_room(text, integer, text, uuid) to service_role;
grant execute on function public.join_together_room(text, text, uuid) to service_role;
grant execute on function public.start_together_room(uuid) to authenticated;
grant execute on function public.accept_together_photo(uuid, text, uuid) to service_role;
grant execute on function public.start_together_puzzle(uuid) to authenticated;
grant execute on function public.complete_together_puzzle(uuid) to authenticated;
grant execute on function public.save_together_remix(uuid, jsonb, text, text) to authenticated;
grant execute on function public.heartbeat_together(uuid, text) to authenticated;
grant execute on function public.reassign_expired_turn(uuid) to authenticated;
grant execute on function public.cleanup_expired_rooms() to service_role;
grant execute on function public.is_room_participant(uuid) to authenticated;
grant execute on function public.current_participant_id(uuid) to authenticated;
grant execute on function public.room_accepts_writes(uuid) to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.rooms, public.participants, public.photo_slots, public.puzzle_attempts, public.remixes;
exception when duplicate_object then null;
end $$;

-- Supabase supports pg_cron. If it is disabled for a project, enable Cron in the
-- dashboard and run the schedule statement documented in README.md.
do $$
begin
  execute 'create extension if not exists pg_cron with schema extensions';
  if not exists (select 1 from cron.job where jobname = 'momenza-cleanup-expired-rooms') then
    perform cron.schedule('momenza-cleanup-expired-rooms', '17 * * * *', 'select public.cleanup_expired_rooms()');
  end if;
exception when insufficient_privilege or undefined_table or undefined_function then
  raise notice 'Enable Supabase Cron and schedule public.cleanup_expired_rooms() hourly.';
end $$;
