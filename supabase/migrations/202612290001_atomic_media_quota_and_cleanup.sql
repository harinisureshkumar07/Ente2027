-- Ente '27 Atomic Media Replacement, 100 MB Storage Quota Enforcement & Orphan Audit
-- Safe forward-only, self-contained migration: preserves all existing diary data and active media.

alter table public.profiles
  add column if not exists subscription_tier text not null default 'free',
  add column if not exists storage_quota_bytes bigint not null default 104857600;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'diary-audio',
  'diary-audio',
  false,
  20971520,
  array['audio/mpeg', 'audio/mp3']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 20971520,
      allowed_mime_types = array['audio/mpeg', 'audio/mp3'];

drop policy if exists "diary_audio_owner_select" on storage.objects;
create policy "diary_audio_owner_select"
on storage.objects for select
to authenticated
using (
  bucket_id = 'diary-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "diary_audio_owner_insert" on storage.objects;
create policy "diary_audio_owner_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'diary-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "diary_audio_owner_update" on storage.objects;
create policy "diary_audio_owner_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'diary-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'diary-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "diary_audio_owner_delete" on storage.objects;
create policy "diary_audio_owner_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'diary-audio'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create table if not exists public.diary_music_tracks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null,
  slot_index smallint not null check (slot_index between 1 and 6),
  audio_storage_path text not null,
  audio_filename text not null,
  audio_mime_type text not null default 'audio/mpeg',
  audio_byte_size bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (book_id, slot_index),
  constraint diary_music_tracks_book_owner_fk
    foreign key (book_id, user_id)
    references public.diary_books(id, user_id)
    on delete cascade
);

create index if not exists idx_diary_music_tracks_book
  on public.diary_music_tracks(book_id, slot_index);

drop trigger if exists set_diary_music_tracks_updated_at on public.diary_music_tracks;
create trigger set_diary_music_tracks_updated_at
  before update on public.diary_music_tracks
  for each row
  execute function public.set_updated_at();

alter table public.diary_music_tracks enable row level security;

drop policy if exists "diary_music_tracks_owner_all" on public.diary_music_tracks;
create policy "diary_music_tracks_owner_all"
on public.diary_music_tracks
for all
to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create or replace function public.get_user_total_storage_bytes(p_user_id uuid)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select
    coalesce((select sum(m.byte_size) from public.media_assets m where m.user_id = p_user_id), 0)
    + coalesce((select sum(t.audio_byte_size) from public.diary_music_tracks t where t.user_id = p_user_id), 0);
$$;

create or replace function public.get_my_storage_usage()
returns table (
  used_bytes bigint,
  quota_bytes bigint,
  subscription_tier text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_quota bigint := 104857600;
  v_tier text := 'free';
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select
    coalesce(nullif(p.storage_quota_bytes, 0), 104857600),
    coalesce(nullif(p.subscription_tier, ''), 'free')
  into v_quota, v_tier
  from public.profiles p
  where p.id = v_user_id;

  return query
  select
    public.get_user_total_storage_bytes(v_user_id),
    coalesce(v_quota, 104857600),
    coalesce(v_tier, 'free');
end;
$$;

revoke all on function public.get_my_storage_usage() from public;
grant execute on function public.get_my_storage_usage() to authenticated;

create or replace function public.is_media_asset_referenced(p_media_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    exists(select 1 from public.profiles p where p.avatar_media_id = p_media_id)
    or exists(select 1 from public.diary_slot_entries s where s.media_id = p_media_id)
    or exists(select 1 from public.diary_month_photos m where m.media_id = p_media_id)
    or exists(select 1 from public.diary_chapter_photos c where c.media_id = p_media_id);
$$;

create or replace function public.enforce_media_storage_quota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_quota bigint := 104857600;
  current_used bigint := 0;
  replacing_id_raw text;
  replacing_id uuid;
  replacing_bytes bigint := 0;
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));

  select coalesce(nullif(p.storage_quota_bytes, 0), 104857600)
    into user_quota
    from public.profiles p
   where p.id = new.user_id;

  if user_quota is null then
    user_quota := 104857600;
  end if;

  current_used := public.get_user_total_storage_bytes(new.user_id);

  replacing_id_raw := nullif(current_setting('app.replacing_media_id', true), '');
  if replacing_id_raw is not null then
    begin
      replacing_id := replacing_id_raw::uuid;
      select coalesce(m.byte_size, 0)
        into replacing_bytes
        from public.media_assets m
       where m.id = replacing_id
         and m.user_id = new.user_id;
    exception when others then
      replacing_bytes := 0;
    end;
  end if;

  if (current_used - coalesce(replacing_bytes, 0) + coalesce(new.byte_size, 0)) > user_quota then
    raise exception 'STORAGE_QUOTA_EXCEEDED: You have reached your % MB storage limit. Upgrade your subscription or replace with a smaller file.',
      round(user_quota / 1048576.0)
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_media_storage_quota on public.media_assets;
create trigger trg_enforce_media_storage_quota
  before insert on public.media_assets
  for each row
  execute function public.enforce_media_storage_quota();

create or replace function public.enforce_audio_storage_quota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_quota bigint := 104857600;
  current_used bigint := 0;
  replaced_bytes bigint := 0;
begin
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));

  select coalesce(nullif(p.storage_quota_bytes, 0), 104857600)
    into user_quota
    from public.profiles p
   where p.id = new.user_id;

  if user_quota is null then
    user_quota := 104857600;
  end if;

  current_used := public.get_user_total_storage_bytes(new.user_id);
  if tg_op = 'UPDATE' then
    replaced_bytes := coalesce(old.audio_byte_size, 0);
  end if;

  if (current_used - replaced_bytes + coalesce(new.audio_byte_size, 0)) > user_quota then
    raise exception 'STORAGE_QUOTA_EXCEEDED: You have reached your % MB storage limit. Upgrade your subscription or replace with a smaller file.',
      round(user_quota / 1048576.0)
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_audio_storage_quota on public.diary_music_tracks;
create trigger trg_enforce_audio_storage_quota
  before insert or update on public.diary_music_tracks
  for each row
  execute function public.enforce_audio_storage_quota();

create or replace function public.commit_media_replacement(
  p_target_type text,
  p_book_id uuid,
  p_section_key text,
  p_slot_index integer,
  p_slot_key text,
  p_month_index integer,
  p_new_media_id uuid,
  p_category text,
  p_storage_path text,
  p_mime_type text,
  p_width integer,
  p_height integer,
  p_byte_size bigint
)
returns table (
  old_media_id uuid,
  old_storage_path text,
  used_bytes bigint,
  quota_bytes bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_old_media_id uuid := null;
  v_old_storage_path text := null;
  v_quota bigint := 104857600;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  if p_target_type <> 'avatar' then
    if p_book_id is null or not exists (
      select 1 from public.diary_books b where b.id = p_book_id and b.user_id = v_user_id
    ) then
      raise exception 'Book not found or access denied';
    end if;
  end if;

  if p_target_type = 'avatar' then
    select p.avatar_media_id into v_old_media_id
    from public.profiles p
    where p.id = v_user_id
    for update;
  elsif p_target_type = 'slot' then
    select s.media_id into v_old_media_id
    from public.diary_slot_entries s
    where s.book_id = p_book_id
      and s.user_id = v_user_id
      and s.section_key = p_section_key
      and s.slot_index = p_slot_index
    for update;
  elsif p_target_type = 'month' then
    select m.media_id into v_old_media_id
    from public.diary_month_photos m
    where m.book_id = p_book_id
      and m.user_id = v_user_id
      and m.month_index = p_month_index
      and m.slot_index = p_slot_index
    for update;
  elsif p_target_type = 'chapter' then
    select c.media_id into v_old_media_id
    from public.diary_chapter_photos c
    where c.book_id = p_book_id
      and c.user_id = v_user_id
      and c.section_key = p_section_key
      and c.slot_key = p_slot_key
    for update;
  else
    raise exception 'Unsupported media target type: %', p_target_type;
  end if;

  perform set_config('app.replacing_media_id', coalesce(v_old_media_id::text, ''), true);

  insert into public.media_assets (
    id, user_id, book_id, category, storage_path, mime_type, width, height, byte_size
  ) values (
    p_new_media_id, v_user_id, p_book_id, p_category, p_storage_path, p_mime_type, p_width, p_height, p_byte_size
  );

  perform set_config('app.replacing_media_id', '', true);

  if p_target_type = 'avatar' then
    update public.profiles
       set avatar_media_id = p_new_media_id
     where id = v_user_id;
  elsif p_target_type = 'slot' then
    update public.diary_slot_entries
       set media_id = p_new_media_id,
           preset_theme = null
     where book_id = p_book_id
       and user_id = v_user_id
       and section_key = p_section_key
       and slot_index = p_slot_index;
  elsif p_target_type = 'month' then
    insert into public.diary_month_photos (user_id, book_id, month_index, slot_index, media_id)
    values (v_user_id, p_book_id, p_month_index, p_slot_index, p_new_media_id)
    on conflict (book_id, month_index, slot_index)
    do update set media_id = excluded.media_id;
  elsif p_target_type = 'chapter' then
    insert into public.diary_chapter_photos (user_id, book_id, section_key, slot_key, media_id)
    values (v_user_id, p_book_id, p_section_key, p_slot_key, p_new_media_id)
    on conflict (book_id, section_key, slot_key)
    do update set media_id = excluded.media_id;
  end if;

  if v_old_media_id is not null and v_old_media_id <> p_new_media_id then
    if not public.is_media_asset_referenced(v_old_media_id) then
      select m.storage_path
        into v_old_storage_path
        from public.media_assets m
       where m.id = v_old_media_id
         and m.user_id = v_user_id;

      delete from public.media_assets m
       where m.id = v_old_media_id
         and m.user_id = v_user_id;
    end if;
  end if;

  select coalesce(nullif(p.storage_quota_bytes, 0), 104857600)
    into v_quota
    from public.profiles p
   where p.id = v_user_id;

  return query
  select
    v_old_media_id,
    v_old_storage_path,
    public.get_user_total_storage_bytes(v_user_id),
    coalesce(v_quota, 104857600);
end;
$$;

revoke all on function public.commit_media_replacement(text, uuid, text, integer, text, integer, uuid, text, text, text, integer, integer, bigint) from public;
grant execute on function public.commit_media_replacement(text, uuid, text, integer, text, integer, uuid, text, text, text, integer, integer, bigint) to authenticated;

create or replace function public.clear_media_slot(
  p_target_type text,
  p_book_id uuid,
  p_section_key text,
  p_slot_index integer,
  p_slot_key text,
  p_month_index integer
)
returns table (
  old_media_id uuid,
  old_storage_path text,
  used_bytes bigint,
  quota_bytes bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_old_media_id uuid := null;
  v_old_storage_path text := null;
  v_quota bigint := 104857600;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  if p_target_type = 'avatar' then
    select p.avatar_media_id into v_old_media_id
    from public.profiles p
    where p.id = v_user_id
    for update;

    update public.profiles
       set avatar_media_id = null
     where id = v_user_id;
  elsif p_target_type = 'slot' then
    select s.media_id into v_old_media_id
    from public.diary_slot_entries s
    where s.book_id = p_book_id
      and s.user_id = v_user_id
      and s.section_key = p_section_key
      and s.slot_index = p_slot_index
    for update;

    update public.diary_slot_entries
       set media_id = null,
           preset_theme = null
     where book_id = p_book_id
       and user_id = v_user_id
       and section_key = p_section_key
       and slot_index = p_slot_index;
  elsif p_target_type = 'month' then
    select m.media_id into v_old_media_id
    from public.diary_month_photos m
    where m.book_id = p_book_id
      and m.user_id = v_user_id
      and m.month_index = p_month_index
      and m.slot_index = p_slot_index
    for update;

    update public.diary_month_photos
       set media_id = null
     where book_id = p_book_id
       and user_id = v_user_id
       and month_index = p_month_index
       and slot_index = p_slot_index;
  elsif p_target_type = 'chapter' then
    select c.media_id into v_old_media_id
    from public.diary_chapter_photos c
    where c.book_id = p_book_id
      and c.user_id = v_user_id
      and c.section_key = p_section_key
      and c.slot_key = p_slot_key
    for update;

    update public.diary_chapter_photos
       set media_id = null
     where book_id = p_book_id
       and user_id = v_user_id
       and section_key = p_section_key
       and slot_key = p_slot_key;
  else
    raise exception 'Unsupported media target type: %', p_target_type;
  end if;

  if v_old_media_id is not null and not public.is_media_asset_referenced(v_old_media_id) then
    select m.storage_path
      into v_old_storage_path
      from public.media_assets m
     where m.id = v_old_media_id
       and m.user_id = v_user_id;

    delete from public.media_assets m
     where m.id = v_old_media_id
       and m.user_id = v_user_id;
  end if;

  select coalesce(nullif(p.storage_quota_bytes, 0), 104857600)
    into v_quota
    from public.profiles p
   where p.id = v_user_id;

  return query
  select
    v_old_media_id,
    v_old_storage_path,
    public.get_user_total_storage_bytes(v_user_id),
    coalesce(v_quota, 104857600);
end;
$$;

revoke all on function public.clear_media_slot(text, uuid, text, integer, text, integer) from public;
grant execute on function public.clear_media_slot(text, uuid, text, integer, text, integer) to authenticated;

create or replace function public.commit_music_track_replacement(
  p_book_id uuid,
  p_slot_index smallint,
  p_storage_path text,
  p_filename text,
  p_mime_type text,
  p_byte_size bigint
)
returns table (
  old_storage_path text,
  used_bytes bigint,
  quota_bytes bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_old_storage_path text := null;
  v_quota bigint := 104857600;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_user_id::text));

  if not exists (
    select 1 from public.diary_books b where b.id = p_book_id and b.user_id = v_user_id
  ) then
    raise exception 'Book not found or access denied';
  end if;

  select t.audio_storage_path
    into v_old_storage_path
    from public.diary_music_tracks t
   where t.book_id = p_book_id
     and t.user_id = v_user_id
     and t.slot_index = p_slot_index
   for update;

  insert into public.diary_music_tracks (
    user_id, book_id, slot_index, audio_storage_path, audio_filename, audio_mime_type, audio_byte_size
  ) values (
    v_user_id, p_book_id, p_slot_index, p_storage_path, p_filename, p_mime_type, p_byte_size
  )
  on conflict (book_id, slot_index)
  do update set
    audio_storage_path = excluded.audio_storage_path,
    audio_filename = excluded.audio_filename,
    audio_mime_type = excluded.audio_mime_type,
    audio_byte_size = excluded.audio_byte_size;

  if v_old_storage_path = p_storage_path then
    v_old_storage_path := null;
  end if;

  select coalesce(nullif(p.storage_quota_bytes, 0), 104857600)
    into v_quota
    from public.profiles p
   where p.id = v_user_id;

  return query
  select
    v_old_storage_path,
    public.get_user_total_storage_bytes(v_user_id),
    coalesce(v_quota, 104857600);
end;
$$;

revoke all on function public.commit_music_track_replacement(uuid, smallint, text, text, text, bigint) from public;
grant execute on function public.commit_music_track_replacement(uuid, smallint, text, text, text, bigint) to authenticated;

-- Read-only orphan audit helper for administrators (SQL Editor / service_role)
create or replace function public.audit_orphaned_media()
returns table (
  orphan_type text,
  user_id uuid,
  record_id uuid,
  bucket_id text,
  storage_path text,
  byte_size bigint
)
language sql
stable
security definer
set search_path = public, storage
as $$
  -- 1. Unreferenced media_assets rows
  select
    'unreferenced_media_asset'::text as orphan_type,
    m.user_id,
    m.id as record_id,
    'diary-media'::text as bucket_id,
    m.storage_path,
    m.byte_size::bigint
  from public.media_assets m
  where not public.is_media_asset_referenced(m.id)

  union all

  -- 2. Storage objects in diary-media with no media_assets row
  select
    'orphaned_storage_image'::text as orphan_type,
    nullif((storage.foldername(o.name))[1], '')::uuid as user_id,
    null::uuid as record_id,
    o.bucket_id,
    o.name as storage_path,
    coalesce((o.metadata->>'size')::bigint, 0) as byte_size
  from storage.objects o
  where o.bucket_id = 'diary-media'
    and not exists (
      select 1 from public.media_assets m where m.storage_path = o.name
    )

  union all

  -- 3. Storage objects in diary-audio with no diary_music_tracks row
  select
    'orphaned_storage_audio'::text as orphan_type,
    nullif((storage.foldername(o.name))[1], '')::uuid as user_id,
    null::uuid as record_id,
    o.bucket_id,
    o.name as storage_path,
    coalesce((o.metadata->>'size')::bigint, 0) as byte_size
  from storage.objects o
  where o.bucket_id = 'diary-audio'
    and not exists (
      select 1 from public.diary_music_tracks t where t.audio_storage_path = o.name
    );
$$;

revoke all on function public.audit_orphaned_media() from public, authenticated, anon;
