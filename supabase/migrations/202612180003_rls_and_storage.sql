-- Ente 2027 – Row Level Security Policies & Private Storage Bucket

-- Enable RLS on all user-owned tables
alter table public.profiles enable row level security;
alter table public.diary_books enable row level security;
alter table public.diary_freeform_entries enable row level security;
alter table public.diary_slot_entries enable row level security;
alter table public.media_assets enable row level security;

-- PROFILES policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- DIARY BOOKS policies
drop policy if exists "Users can view own diary books" on public.diary_books;
create policy "Users can view own diary books"
  on public.diary_books for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can update own diary books" on public.diary_books;
create policy "Users can update own diary books"
  on public.diary_books for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- DIARY FREEFORM ENTRIES policies
drop policy if exists "Users can view own freeform entries" on public.diary_freeform_entries;
create policy "Users can view own freeform entries"
  on public.diary_freeform_entries for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can update own freeform entries" on public.diary_freeform_entries;
create policy "Users can update own freeform entries"
  on public.diary_freeform_entries for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- DIARY SLOT ENTRIES policies
drop policy if exists "Users can view own slot entries" on public.diary_slot_entries;
create policy "Users can view own slot entries"
  on public.diary_slot_entries for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can update own slot entries" on public.diary_slot_entries;
create policy "Users can update own slot entries"
  on public.diary_slot_entries for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- MEDIA ASSETS policies
drop policy if exists "Users can view own media assets" on public.media_assets;
create policy "Users can view own media assets"
  on public.media_assets for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own media assets" on public.media_assets;
create policy "Users can insert own media assets"
  on public.media_assets for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own media assets" on public.media_assets;
create policy "Users can update own media assets"
  on public.media_assets for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own media assets" on public.media_assets;
create policy "Users can delete own media assets"
  on public.media_assets for delete
  to authenticated
  using (auth.uid() = user_id);

-- PRIVATE STORAGE BUCKET: diary-media
insert into storage.buckets (id, name, public)
values ('diary-media', 'diary-media', false)
on conflict (id) do update set public = false;

drop policy if exists "Users can view own diary media" on storage.objects;
create policy "Users can view own diary media"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'diary-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can upload own diary media" on storage.objects;
create policy "Users can upload own diary media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'diary-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own diary media" on storage.objects;
create policy "Users can update own diary media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'diary-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'diary-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own diary media" on storage.objects;
create policy "Users can delete own diary media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'diary-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
