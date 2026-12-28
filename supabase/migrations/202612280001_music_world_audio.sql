-- Ente '27 My Music World: Private MP3 Audio Storage & Track Persistence
-- Safe forward-only migration: preserves all existing tables, media_assets, and diary data.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'diary-audio',
  'diary-audio',
  false,
  20971520, -- 20 MB max per MP3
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
