-- Ente '27 Private Admin Analytics Architecture
-- Safe forward-only migration: zero PII collected in aggregate counters, preserves all existing user data.

-- 1. Administrator allowlist (no client insert/update/delete policies)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users_select_own" on public.admin_users;
create policy "admin_users_select_own"
  on public.admin_users for select
  to authenticated
  using (auth.uid() = user_id);

create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users a where a.user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin_user() from public;
grant execute on function public.is_admin_user() to authenticated;

-- 2. Permanent lifetime global counters (never decremented on logout or account deletion)
create table if not exists public.analytics_global_counters (
  id text primary key default 'global',
  analytics_started_at timestamptz not null default now(),
  baseline_signups bigint not null default 0,
  total_lifetime_signups bigint not null default 0,
  total_deleted_accounts bigint not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.analytics_global_counters enable row level security;

drop policy if exists "analytics_global_counters_admin_select" on public.analytics_global_counters;
create policy "analytics_global_counters_admin_select"
  on public.analytics_global_counters for select
  to authenticated
  using (public.is_admin_user());

-- Initialize baseline from existing verified accounts if not yet seeded
insert into public.analytics_global_counters (
  id,
  analytics_started_at,
  baseline_signups,
  total_lifetime_signups,
  total_deleted_accounts
)
select
  'global',
  now(),
  count(*)::bigint,
  count(*)::bigint,
  0
from auth.users
on conflict (id) do nothing;

-- 3. Anonymous daily aggregate statistics (IST date boundaries)
create table if not exists public.analytics_daily_stats (
  stat_date date primary key,
  signups integer not null default 0,
  deleted_accounts integer not null default 0,
  text_saves integer not null default 0,
  photo_uploads integer not null default 0,
  mp3_uploads integer not null default 0,
  section_downloads integer not null default 0,
  complete_downloads integer not null default 0,
  ch_before_year integer not null default 0,
  ch_month_by_month integer not null default 0,
  ch_unfiltered_mind integer not null default 0,
  ch_little_universe integer not null default 0,
  ch_year_lived integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.analytics_daily_stats enable row level security;

drop policy if exists "analytics_daily_stats_admin_select" on public.analytics_daily_stats;
create policy "analytics_daily_stats_admin_select"
  on public.analytics_daily_stats for select
  to authenticated
  using (public.is_admin_user());

-- 4. Daily active user activity (cascades on user deletion to remove user-linked identifiers)
create table if not exists public.analytics_user_daily_activity (
  activity_date date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  has_saved_entry boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (activity_date, user_id)
);

create index if not exists idx_analytics_user_daily_activity_user
  on public.analytics_user_daily_activity(user_id, activity_date);

alter table public.analytics_user_daily_activity enable row level security;

drop policy if exists "analytics_user_daily_activity_admin_select" on public.analytics_user_daily_activity;
create policy "analytics_user_daily_activity_admin_select"
  on public.analytics_user_daily_activity for select
  to authenticated
  using (public.is_admin_user());

-- 5. Triggers on auth.users for accurate, non-duplicable lifetime signup & deletion tracking
create or replace function public.handle_analytics_user_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ist_date date := (now() at time zone 'Asia/Kolkata')::date;
begin
  insert into public.analytics_global_counters (
    id, analytics_started_at, baseline_signups, total_lifetime_signups, total_deleted_accounts
  )
  values ('global', now(), 0, 1, 0)
  on conflict (id) do update
    set total_lifetime_signups = public.analytics_global_counters.total_lifetime_signups + 1,
        updated_at = now();

  insert into public.analytics_daily_stats (stat_date, signups)
  values (v_ist_date, 1)
  on conflict (stat_date) do update
    set signups = public.analytics_daily_stats.signups + 1,
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists trg_analytics_user_signup on auth.users;
create trigger trg_analytics_user_signup
  after insert on auth.users
  for each row
  execute function public.handle_analytics_user_signup();

create or replace function public.handle_analytics_user_delete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ist_date date := (now() at time zone 'Asia/Kolkata')::date;
begin
  insert into public.analytics_global_counters (
    id, analytics_started_at, baseline_signups, total_lifetime_signups, total_deleted_accounts
  )
  values ('global', now(), 0, 0, 1)
  on conflict (id) do update
    set total_deleted_accounts = public.analytics_global_counters.total_deleted_accounts + 1,
        updated_at = now();

  insert into public.analytics_daily_stats (stat_date, deleted_accounts)
  values (v_ist_date, 1)
  on conflict (stat_date) do update
    set deleted_accounts = public.analytics_daily_stats.deleted_accounts + 1,
        updated_at = now();

  return old;
end;
$$;

drop trigger if exists trg_analytics_user_delete on auth.users;
create trigger trg_analytics_user_delete
  after delete on auth.users
  for each row
  execute function public.handle_analytics_user_delete();

-- 6. Privacy-safe diary engagement tracker (never stores diary text or media content)
create or replace function public.record_diary_analytics_event(
  p_event_type text,
  p_chapter_id text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_ist_date date := (now() at time zone 'Asia/Kolkata')::date;
  v_is_save boolean := p_event_type in ('text_save', 'photo_upload', 'mp3_upload');
begin
  if v_user_id is null then
    return;
  end if;

  insert into public.analytics_user_daily_activity (activity_date, user_id, has_saved_entry, updated_at)
  values (v_ist_date, v_user_id, v_is_save, now())
  on conflict (activity_date, user_id) do update
    set has_saved_entry = public.analytics_user_daily_activity.has_saved_entry or excluded.has_saved_entry,
        updated_at = now();

  insert into public.analytics_daily_stats (
    stat_date,
    text_saves,
    photo_uploads,
    mp3_uploads,
    section_downloads,
    complete_downloads,
    ch_before_year,
    ch_month_by_month,
    ch_unfiltered_mind,
    ch_little_universe,
    ch_year_lived
  )
  values (
    v_ist_date,
    case when p_event_type = 'text_save' then 1 else 0 end,
    case when p_event_type = 'photo_upload' then 1 else 0 end,
    case when p_event_type = 'mp3_upload' then 1 else 0 end,
    case when p_event_type = 'section_download' then 1 else 0 end,
    case when p_event_type = 'complete_download' then 1 else 0 end,
    case when p_chapter_id = 'before-year-begins' then 1 else 0 end,
    case when p_chapter_id = 'month-by-month' then 1 else 0 end,
    case when p_chapter_id = 'my-unfiltered-mind' then 1 else 0 end,
    case when p_chapter_id = 'my-little-universe' then 1 else 0 end,
    case when p_chapter_id = 'the-year-i-lived' then 1 else 0 end
  )
  on conflict (stat_date) do update
    set text_saves = public.analytics_daily_stats.text_saves + excluded.text_saves,
        photo_uploads = public.analytics_daily_stats.photo_uploads + excluded.photo_uploads,
        mp3_uploads = public.analytics_daily_stats.mp3_uploads + excluded.mp3_uploads,
        section_downloads = public.analytics_daily_stats.section_downloads + excluded.section_downloads,
        complete_downloads = public.analytics_daily_stats.complete_downloads + excluded.complete_downloads,
        ch_before_year = public.analytics_daily_stats.ch_before_year + excluded.ch_before_year,
        ch_month_by_month = public.analytics_daily_stats.ch_month_by_month + excluded.ch_month_by_month,
        ch_unfiltered_mind = public.analytics_daily_stats.ch_unfiltered_mind + excluded.ch_unfiltered_mind,
        ch_little_universe = public.analytics_daily_stats.ch_little_universe + excluded.ch_little_universe,
        ch_year_lived = public.analytics_daily_stats.ch_year_lived + excluded.ch_year_lived,
        updated_at = now();
end;
$$;

revoke all on function public.record_diary_analytics_event(text, text) from public;
grant execute on function public.record_diary_analytics_event(text, text) to authenticated;

-- 7. Admin-only aggregated dashboard query (IST boundaries, zero private diary content)
create or replace function public.get_admin_analytics_summary(
  p_start_date date default null,
  p_end_date date default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  v_today_ist date := (now() at time zone 'Asia/Kolkata')::date;
  v_start date;
  v_end date;
  v_started_at timestamptz;
  v_baseline bigint := 0;
  v_lifetime_signups bigint := 0;
  v_deleted_total bigint := 0;
  v_existing_accounts bigint := 0;
  v_signups_today bigint := 0;
  v_signups_range bigint := 0;
  v_deleted_range bigint := 0;
  v_dau_today bigint := 0;
  v_active_range bigint := 0;
  v_returning_range bigint := 0;
  v_users_with_saved bigint := 0;
  v_text_saves bigint := 0;
  v_photo_uploads bigint := 0;
  v_mp3_uploads bigint := 0;
  v_section_downloads bigint := 0;
  v_complete_downloads bigint := 0;
  v_ch_before bigint := 0;
  v_ch_month bigint := 0;
  v_ch_unfiltered bigint := 0;
  v_ch_universe bigint := 0;
  v_ch_lived bigint := 0;
  v_total_image_bytes bigint := 0;
  v_total_audio_bytes bigint := 0;
  v_total_used_bytes bigint := 0;
  v_total_quota_bytes bigint := 0;
  v_users_approaching bigint := 0;
  v_users_at_limit bigint := 0;
  v_series jsonb := '[]'::jsonb;
begin
  if not public.is_admin_user() then
    raise exception 'FORBIDDEN: Administrator access required';
  end if;

  select
    c.analytics_started_at,
    c.baseline_signups,
    c.total_lifetime_signups,
    c.total_deleted_accounts
  into v_started_at, v_baseline, v_lifetime_signups, v_deleted_total
  from public.analytics_global_counters c
  where c.id = 'global';

  v_started_at := coalesce(v_started_at, now());
  v_start := coalesce(
    p_start_date,
    least(
      coalesce((select min(stat_date) from public.analytics_daily_stats), v_today_ist),
      (v_started_at at time zone 'Asia/Kolkata')::date
    )
  );
  v_end := coalesce(p_end_date, v_today_ist);
  if v_start > v_end then
    v_start := v_end;
  end if;

  select count(*)::bigint into v_existing_accounts from public.profiles;

  select
    coalesce(sum(d.signups), 0),
    coalesce(sum(d.deleted_accounts), 0),
    coalesce(sum(d.text_saves), 0),
    coalesce(sum(d.photo_uploads), 0),
    coalesce(sum(d.mp3_uploads), 0),
    coalesce(sum(d.section_downloads), 0),
    coalesce(sum(d.complete_downloads), 0),
    coalesce(sum(d.ch_before_year), 0),
    coalesce(sum(d.ch_month_by_month), 0),
    coalesce(sum(d.ch_unfiltered_mind), 0),
    coalesce(sum(d.ch_little_universe), 0),
    coalesce(sum(d.ch_year_lived), 0)
  into
    v_signups_range,
    v_deleted_range,
    v_text_saves,
    v_photo_uploads,
    v_mp3_uploads,
    v_section_downloads,
    v_complete_downloads,
    v_ch_before,
    v_ch_month,
    v_ch_unfiltered,
    v_ch_universe,
    v_ch_lived
  from public.analytics_daily_stats d
  where d.stat_date between v_start and v_end;

  select coalesce(d.signups, 0)
    into v_signups_today
    from public.analytics_daily_stats d
   where d.stat_date = v_today_ist;

  select count(distinct a.user_id)::bigint
    into v_dau_today
    from public.analytics_user_daily_activity a
   where a.activity_date = v_today_ist;

  select count(distinct a.user_id)::bigint
    into v_active_range
    from public.analytics_user_daily_activity a
   where a.activity_date between v_start and v_end;

  select count(distinct a.user_id)::bigint
    into v_returning_range
    from public.analytics_user_daily_activity a
    join auth.users u on u.id = a.user_id
   where a.activity_date between v_start and v_end
     and (
       a.activity_date > (u.created_at at time zone 'Asia/Kolkata')::date
       or exists (
         select 1
           from public.analytics_user_daily_activity a2
          where a2.user_id = a.user_id
            and a2.activity_date <> a.activity_date
       )
     );

  select count(distinct saved_uid)::bigint
    into v_users_with_saved
    from (
      select user_id as saved_uid from public.diary_freeform_entries where trim(coalesce(content, '')) <> ''
      union
      select user_id from public.diary_slot_entries where trim(coalesce(text_value, '')) <> '' or media_id is not null
      union
      select user_id from public.diary_month_entries where trim(coalesce(reflection, '')) <> '' or day_notes <> '{}'::jsonb
      union
      select user_id from public.diary_month_photos where media_id is not null
      union
      select user_id from public.diary_chapter_entries where data <> '{}'::jsonb
      union
      select user_id from public.diary_chapter_photos where media_id is not null
      union
      select user_id from public.diary_music_tracks
    ) s;

  select coalesce(sum(m.byte_size), 0)::bigint into v_total_image_bytes from public.media_assets m;
  select coalesce(sum(t.audio_byte_size), 0)::bigint into v_total_audio_bytes from public.diary_music_tracks t;
  v_total_used_bytes := v_total_image_bytes + v_total_audio_bytes;

  with per_user_storage as (
    select
      p.id as user_id,
      coalesce(nullif(p.storage_quota_bytes, 0), 104857600) as quota_bytes,
      public.get_user_total_storage_bytes(p.id) as used_bytes
    from public.profiles p
  )
  select
    coalesce(sum(quota_bytes), 0)::bigint,
    count(*) filter (where used_bytes >= (quota_bytes * 0.80) and used_bytes < quota_bytes)::bigint,
    count(*) filter (where used_bytes >= quota_bytes)::bigint
  into v_total_quota_bytes, v_users_approaching, v_users_at_limit
  from per_user_storage;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'date', gs::date,
        'signups', coalesce(d.signups, 0),
        'activeUsers', coalesce(act.active_count, 0),
        'textSaves', coalesce(d.text_saves, 0),
        'photoUploads', coalesce(d.photo_uploads, 0),
        'mp3Uploads', coalesce(d.mp3_uploads, 0)
      )
      order by gs::date
    ),
    '[]'::jsonb
  )
  into v_series
  from generate_series(v_start, v_end, interval '1 day') as gs
  left join public.analytics_daily_stats d on d.stat_date = gs::date
  left join (
    select activity_date, count(distinct user_id)::bigint as active_count
    from public.analytics_user_daily_activity
    where activity_date between v_start and v_end
    group by activity_date
  ) act on act.activity_date = gs::date;

  return jsonb_build_object(
    'analyticsStartedAt', v_started_at,
    'dateRange', jsonb_build_object('start', v_start, 'end', v_end, 'todayIst', v_today_ist),
    'userMetrics', jsonb_build_object(
      'totalLifetimeSignups', v_lifetime_signups,
      'baselineSignups', v_baseline,
      'existingRegisteredAccounts', v_existing_accounts,
      'newSignupsToday', coalesce(v_signups_today, 0),
      'newSignupsInRange', v_signups_range,
      'deletedAccountsTotal', v_deleted_total,
      'deletedAccountsInRange', v_deleted_range,
      'dailyActiveUsersToday', v_dau_today,
      'activeUsersInRange', v_active_range,
      'returningUsersInRange', v_returning_range,
      'usersWithSavedEntries', v_users_with_saved
    ),
    'engagement', jsonb_build_object(
      'textSaves', v_text_saves,
      'photoUploads', v_photo_uploads,
      'mp3Uploads', v_mp3_uploads,
      'sectionDownloads', v_section_downloads,
      'completeDownloads', v_complete_downloads,
      'chapters', jsonb_build_array(
        jsonb_build_object('id', 'before-year-begins', 'label', 'Before the Year Begins', 'count', v_ch_before),
        jsonb_build_object('id', 'month-by-month', 'label', 'Month by Month', 'count', v_ch_month),
        jsonb_build_object('id', 'my-unfiltered-mind', 'label', 'My Unfiltered Mind', 'count', v_ch_unfiltered),
        jsonb_build_object('id', 'my-little-universe', 'label', 'My Little Universe', 'count', v_ch_universe),
        jsonb_build_object('id', 'the-year-i-lived', 'label', 'The Year I Lived', 'count', v_ch_lived)
      )
    ),
    'storage', jsonb_build_object(
      'totalUsedBytes', v_total_used_bytes,
      'totalImageBytes', v_total_image_bytes,
      'totalAudioBytes', v_total_audio_bytes,
      'averageBytesPerUser', case when v_existing_accounts > 0 then (v_total_used_bytes / v_existing_accounts) else 0 end,
      'usersApproachingLimit', v_users_approaching,
      'usersAtLimit', v_users_at_limit,
      'totalQuotaBytes', v_total_quota_bytes
    ),
    'series', v_series
  );
end;
$$;

revoke all on function public.get_admin_analytics_summary(date, date) from public;
grant execute on function public.get_admin_analytics_summary(date, date) to authenticated;

notify pgrst, 'reload schema';
