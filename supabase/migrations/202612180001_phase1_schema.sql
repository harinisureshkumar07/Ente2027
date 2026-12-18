-- Ente 2027 – Phase 1 Five-Table Database Schema
-- Tables: profiles, diary_books, diary_freeform_entries, diary_slot_entries, media_assets

create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. PROFILES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  bio text not null default '',
  avatar_media_id uuid null,
  terms_version text null,
  terms_accepted_at timestamptz null,
  privacy_version text null,
  privacy_accepted_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. DIARY BOOKS
create table if not exists public.diary_books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  year smallint not null default 2027 check (year = 2027),
  title text not null default 'Ente ''27',
  starter_initialized_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint diary_books_user_year_unique unique (user_id, year),
  constraint diary_books_id_user_unique unique (id, user_id)
);

-- 3. MEDIA ASSETS
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid null,
  category text not null check (category in ('avatar', 'moodboard', 'dream')),
  storage_path text not null unique,
  mime_type text not null default 'image/jpeg' check (mime_type = 'image/jpeg'),
  width integer not null check (width > 0 and width <= 640),
  height integer not null check (height > 0 and height <= 640),
  byte_size integer not null check (byte_size > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint media_assets_book_owner_fk
    foreign key (book_id, user_id)
    references public.diary_books(id, user_id)
    on delete cascade
);

-- Circular FK resolution: profiles.avatar_media_id -> media_assets.id
alter table public.profiles
  drop constraint if exists profiles_avatar_media_id_fkey;

alter table public.profiles
  add constraint profiles_avatar_media_id_fkey
  foreign key (avatar_media_id)
  references public.media_assets(id)
  on delete set null;

-- 4. DIARY FREEFORM ENTRIES
create table if not exists public.diary_freeform_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  book_id uuid not null,
  page_number smallint not null check (page_number >= 2 and page_number <= 50),
  entry_key text not null check (entry_key in ('un_manasu', 'manifestation_wish')),
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint diary_freeform_book_key_unique unique (book_id, entry_key),
  constraint diary_freeform_book_owner_fk
    foreign key (book_id, user_id)
    references public.diary_books(id, user_id)
    on delete cascade
);

-- 5. DIARY SLOT ENTRIES (Fixed slots for Phase 1 Pages 02-04)
create table if not exists public.diary_slot_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  book_id uuid not null,
  page_number smallint not null check (page_number >= 2 and page_number <= 50),
  section_key text not null check (section_key in ('moodboard', 'resolutions', 'dreams', 'travel')),
  slot_index smallint not null check (slot_index >= 0),
  text_value text not null default '',
  media_id uuid null references public.media_assets(id) on delete set null,
  preset_theme text null check (
    preset_theme is null or preset_theme in ('self-care', 'coffee', 'sunset', 'vinyl', 'books', 'roadtrip')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint diary_slot_book_section_slot_unique unique (book_id, section_key, slot_index),
  constraint diary_slot_book_owner_fk
    foreign key (book_id, user_id)
    references public.diary_books(id, user_id)
    on delete cascade,
  constraint diary_slot_fixed_bounds_check check (
    (section_key = 'moodboard' and page_number = 2 and slot_index between 0 and 5)
    or (section_key = 'resolutions' and page_number = 3 and slot_index between 0 and 4)
    or (section_key = 'dreams' and page_number = 3 and slot_index between 0 and 9)
    or (section_key = 'travel' and page_number = 4 and slot_index between 0 and 4)
  )
);

-- Indexes
create index if not exists idx_diary_books_user_id on public.diary_books(user_id);
create index if not exists idx_media_assets_user_category on public.media_assets(user_id, category);
create index if not exists idx_diary_freeform_user_book on public.diary_freeform_entries(user_id, book_id);
create index if not exists idx_diary_slot_user_book on public.diary_slot_entries(user_id, book_id, section_key, slot_index);
create index if not exists idx_diary_slot_media_id on public.diary_slot_entries(media_id) where media_id is not null;

-- Updated_at triggers
drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_diary_books_updated_at on public.diary_books;
create trigger trg_diary_books_updated_at
  before update on public.diary_books
  for each row execute function public.set_updated_at();

drop trigger if exists trg_media_assets_updated_at on public.media_assets;
create trigger trg_media_assets_updated_at
  before update on public.media_assets
  for each row execute function public.set_updated_at();

drop trigger if exists trg_diary_freeform_updated_at on public.diary_freeform_entries;
create trigger trg_diary_freeform_updated_at
  before update on public.diary_freeform_entries
  for each row execute function public.set_updated_at();

drop trigger if exists trg_diary_slot_updated_at on public.diary_slot_entries;
create trigger trg_diary_slot_updated_at
  before update on public.diary_slot_entries
  for each row execute function public.set_updated_at();
