-- Ente 2027 – Month by Month (Pages 07-30) Backend Schema
-- Tables: diary_month_entries, diary_month_photos

create table if not exists public.diary_month_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  book_id uuid not null,
  month_index smallint not null check (month_index >= 0 and month_index <= 11),
  day_notes jsonb not null default '{}'::jsonb,
  reflection text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint diary_month_entries_book_month_unique unique (book_id, month_index),
  constraint diary_month_entries_book_owner_fk
    foreign key (book_id, user_id)
    references public.diary_books(id, user_id)
    on delete cascade
);

create table if not exists public.diary_month_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  book_id uuid not null,
  month_index smallint not null check (month_index >= 0 and month_index <= 11),
  slot_index smallint not null check (slot_index >= 0 and slot_index <= 7),
  media_id uuid null references public.media_assets(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint diary_month_photos_unique unique (book_id, month_index, slot_index),
  constraint diary_month_photos_book_owner_fk
    foreign key (book_id, user_id)
    references public.diary_books(id, user_id)
    on delete cascade
);

create index if not exists idx_diary_month_entries_book_month
  on public.diary_month_entries(book_id, month_index);
create index if not exists idx_diary_month_photos_book_month
  on public.diary_month_photos(book_id, month_index);

drop trigger if exists set_diary_month_entries_updated_at on public.diary_month_entries;
create trigger set_diary_month_entries_updated_at
  before update on public.diary_month_entries
  for each row execute function public.set_updated_at();

drop trigger if exists set_diary_month_photos_updated_at on public.diary_month_photos;
create trigger set_diary_month_photos_updated_at
  before update on public.diary_month_photos
  for each row execute function public.set_updated_at();

alter table public.diary_month_entries enable row level security;
alter table public.diary_month_photos enable row level security;

drop policy if exists "diary_month_entries_owner_all" on public.diary_month_entries;
create policy "diary_month_entries_owner_all"
  on public.diary_month_entries
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "diary_month_photos_owner_all" on public.diary_month_photos;
create policy "diary_month_photos_owner_all"
  on public.diary_month_photos
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
