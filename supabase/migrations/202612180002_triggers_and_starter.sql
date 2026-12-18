-- Ente 2027 – Triggers, Ownership Validation, Email Sync & Atomic Starter Initialization

-- 1. Validate avatar_media_id ownership & protect server-controlled profile fields
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_media_owner uuid;
begin
  if new.avatar_media_id is not null then
    select user_id into v_media_owner
    from public.media_assets
    where id = new.avatar_media_id;

    if v_media_owner is null or v_media_owner <> new.id then
      raise exception 'Avatar media asset does not belong to this user.';
    end if;
  end if;

  if tg_op = 'UPDATE' and auth.role() in ('authenticated', 'anon') then
    new.id := old.id;
    new.email := old.email;
    new.terms_version := old.terms_version;
    new.terms_accepted_at := old.terms_accepted_at;
    new.privacy_version := old.privacy_version;
    new.privacy_accepted_at := old.privacy_accepted_at;
    new.created_at := old.created_at;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
  before insert or update on public.profiles
  for each row execute function public.protect_profile_fields();

-- 2. Validate media ownership on diary_slot_entries
create or replace function public.validate_slot_media_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_media_owner uuid;
begin
  if new.media_id is not null then
    select user_id into v_media_owner
    from public.media_assets
    where id = new.media_id;

    if v_media_owner is null or v_media_owner <> new.user_id then
      raise exception 'Slot media asset does not belong to this user.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validate_slot_media_owner on public.diary_slot_entries;
create trigger trg_validate_slot_media_owner
  before insert or update on public.diary_slot_entries
  for each row execute function public.validate_slot_media_owner();

-- 3. Sync profiles.email when auth.users.email changes
create or replace function public.sync_profile_email_from_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles
    set email = coalesce(new.email, '')
    where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.sync_profile_email_from_auth();

-- 4. Atomic 26-slot + 2-freeform starter initialization (idempotent, never overwrites user edits)
create or replace function public.initialize_user_diary_2027(target_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_book_id uuid;
  v_initialized_at timestamptz;
begin
  insert into public.diary_books (user_id, year, title)
  values (target_user_id, 2027, 'Ente ''27')
  on conflict (user_id, year) do nothing;

  select id, starter_initialized_at
  into v_book_id, v_initialized_at
  from public.diary_books
  where user_id = target_user_id and year = 2027
  for update;

  if v_initialized_at is not null then
    return v_book_id;
  end if;

  -- Freeform entries (empty string default)
  insert into public.diary_freeform_entries (user_id, book_id, page_number, entry_key, content)
  values
    (target_user_id, v_book_id, 2, 'un_manasu', ''),
    (target_user_id, v_book_id, 4, 'manifestation_wish', '')
  on conflict (book_id, entry_key) do nothing;

  -- Moodboard: 6 slots (0..5), slot 1 (p2) has self-care preset; captions stored as ''
  insert into public.diary_slot_entries (user_id, book_id, page_number, section_key, slot_index, text_value, preset_theme)
  select
    target_user_id,
    v_book_id,
    2,
    'moodboard',
    gs,
    '',
    case when gs = 1 then 'self-care' else null end
  from generate_series(0, 5) as gs
  on conflict (book_id, section_key, slot_index) do nothing;

  -- Resolutions: 5 slots (0..4), slot 0 has starter sample
  insert into public.diary_slot_entries (user_id, book_id, page_number, section_key, slot_index, text_value)
  select
    target_user_id,
    v_book_id,
    3,
    'resolutions',
    gs,
    case
      when gs = 0 then 'I want to explore new places, try different foods, and create unforgettable memories with the people I love. I''ll spend more time with my family, capture little moments, and learn to enjoy my own company. 💗'
      else ''
    end
  from generate_series(0, 4) as gs
  on conflict (book_id, section_key, slot_index) do nothing;

  -- Dream / Wish items: 10 slots (0..9), slot 0 has "Casio Watch"
  insert into public.diary_slot_entries (user_id, book_id, page_number, section_key, slot_index, text_value)
  select
    target_user_id,
    v_book_id,
    3,
    'dreams',
    gs,
    case when gs = 0 then 'Casio Watch' else '' end
  from generate_series(0, 9) as gs
  on conflict (book_id, section_key, slot_index) do nothing;

  -- Travel destinations: 5 slots (0..4), slot 0 has Northern Lights sample
  insert into public.diary_slot_entries (user_id, book_id, page_number, section_key, slot_index, text_value)
  select
    target_user_id,
    v_book_id,
    4,
    'travel',
    gs,
    case
      when gs = 0 then 'I need to witness the magical Northern Lights dancing across the night sky. ✨'
      else ''
    end
  from generate_series(0, 4) as gs
  on conflict (book_id, section_key, slot_index) do nothing;

  update public.diary_books
  set starter_initialized_at = now()
  where id = v_book_id;

  return v_book_id;
end;
$$;

-- 5. Signup trigger on auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_full_name text;
  v_terms_version text;
  v_privacy_version text;
  v_has_terms boolean;
  v_has_privacy boolean;
begin
  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, ''), '@', 1)
  );

  v_terms_version := nullif(trim(new.raw_user_meta_data ->> 'terms_version'), '');
  v_privacy_version := nullif(trim(new.raw_user_meta_data ->> 'privacy_version'), '');
  v_has_terms := (v_terms_version = '2027-v1.0');
  v_has_privacy := (v_privacy_version = '2027-v1.0');

  insert into public.profiles (
    id,
    email,
    full_name,
    bio,
    terms_version,
    terms_accepted_at,
    privacy_version,
    privacy_accepted_at
  )
  values (
    new.id,
    coalesce(new.email, ''),
    v_full_name,
    'Your little universe, your memories.',
    case when v_has_terms then v_terms_version else null end,
    case when v_has_terms then now() else null end,
    case when v_has_privacy then v_privacy_version else null end,
    case when v_has_privacy then now() else null end
  )
  on conflict (id) do nothing;

  perform public.initialize_user_diary_2027(new.id);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 6. Authenticated self-healing RPC if an existing auth user predates migrations
create or replace function public.ensure_my_diary_initialized()
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_email text;
  v_name text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select email, coalesce(nullif(trim(raw_user_meta_data ->> 'full_name'), ''), nullif(trim(raw_user_meta_data ->> 'name'), ''), split_part(coalesce(email, ''), '@', 1))
  into v_email, v_name
  from auth.users
  where id = v_uid;

  insert into public.profiles (id, email, full_name, bio)
  values (v_uid, coalesce(v_email, ''), coalesce(v_name, ''), 'Your little universe, your memories.')
  on conflict (id) do nothing;

  return public.initialize_user_diary_2027(v_uid);
end;
$$;

revoke all on function public.initialize_user_diary_2027(uuid) from public;
grant execute on function public.ensure_my_diary_initialized() to authenticated;
