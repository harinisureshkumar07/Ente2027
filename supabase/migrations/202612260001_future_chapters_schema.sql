-- Ente 2027 – Future Chapters (Pages 29-42) Backend Schema
-- Sections: unfiltered_mind, little_universe, year_lived

create table if not exists public.diary_chapter_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  book_id uuid not null,
  section_key text not null check (
    section_key in ('unfiltered_mind', 'little_universe', 'year_lived')
  ),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint diary_chapter_entries_book_section_unique unique (book_id, section_key),
  constraint diary_chapter_entries_book_owner_fk
    foreign key (book_id, user_id)
    references public.diary_books(id, user_id)
    on delete cascade
);

create table if not exists public.diary_chapter_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  book_id uuid not null,
  section_key text not null check (
    section_key in ('unfiltered_mind', 'little_universe', 'year_lived')
  ),
  slot_key text not null,
  media_id uuid null references public.media_assets(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint diary_chapter_photos_unique unique (book_id, section_key, slot_key),
  constraint diary_chapter_photos_book_owner_fk
    foreign key (book_id, user_id)
    references public.diary_books(id, user_id)
    on delete cascade
);

create index if not exists idx_diary_chapter_entries_book_section
  on public.diary_chapter_entries(book_id, section_key);
create index if not exists idx_diary_chapter_photos_book_section
  on public.diary_chapter_photos(book_id, section_key);

drop trigger if exists set_diary_chapter_entries_updated_at on public.diary_chapter_entries;
create trigger set_diary_chapter_entries_updated_at
  before update on public.diary_chapter_entries
  for each row execute function public.set_updated_at();

drop trigger if exists set_diary_chapter_photos_updated_at on public.diary_chapter_photos;
create trigger set_diary_chapter_photos_updated_at
  before update on public.diary_chapter_photos
  for each row execute function public.set_updated_at();

alter table public.diary_chapter_entries enable row level security;
alter table public.diary_chapter_photos enable row level security;

drop policy if exists "diary_chapter_entries_owner_all" on public.diary_chapter_entries;
create policy "diary_chapter_entries_owner_all"
  on public.diary_chapter_entries
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "diary_chapter_photos_owner_all" on public.diary_chapter_photos;
create policy "diary_chapter_photos_owner_all"
  on public.diary_chapter_photos
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
