-- Ente '27 Privacy-Conscious Anonymous Visitor Analytics
-- Safe forward-only migration: collects zero PII, zero raw IPs, zero GPS, and zero diary content.

create table if not exists public.analytics_visitor_sessions (
  session_id text primary key,
  ist_date date not null,
  is_guest boolean not null default true,
  country text not null default 'Unknown',
  region text not null default 'Unknown',
  device_type text not null default 'Desktop',
  browser text not null default 'Other',
  os text not null default 'Other',
  source text not null default 'Direct',
  converted_to_signup boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists idx_analytics_visitor_sessions_date
  on public.analytics_visitor_sessions(ist_date);

alter table public.analytics_visitor_sessions enable row level security;

drop policy if exists "analytics_visitor_sessions_admin_select" on public.analytics_visitor_sessions;
create policy "analytics_visitor_sessions_admin_select"
  on public.analytics_visitor_sessions for select
  to authenticated
  using (public.is_admin_user());

create table if not exists public.analytics_visitor_page_daily (
  stat_date date not null,
  path text not null,
  views integer not null default 0,
  primary key (stat_date, path)
);

alter table public.analytics_visitor_page_daily enable row level security;

drop policy if exists "analytics_visitor_page_daily_admin_select" on public.analytics_visitor_page_daily;
create policy "analytics_visitor_page_daily_admin_select"
  on public.analytics_visitor_page_daily for select
  to authenticated
  using (public.is_admin_user());

create table if not exists public.analytics_visitor_chapter_daily (
  stat_date date not null,
  chapter_id text not null,
  views integer not null default 0,
  primary key (stat_date, chapter_id)
);

alter table public.analytics_visitor_chapter_daily enable row level security;

drop policy if exists "analytics_visitor_chapter_daily_admin_select" on public.analytics_visitor_chapter_daily;
create policy "analytics_visitor_chapter_daily_admin_select"
  on public.analytics_visitor_chapter_daily for select
  to authenticated
  using (public.is_admin_user());

create table if not exists public.analytics_visitor_hourly_daily (
  stat_date date not null,
  ist_hour smallint not null check (ist_hour between 0 and 23),
  page_views integer not null default 0,
  primary key (stat_date, ist_hour)
);

alter table public.analytics_visitor_hourly_daily enable row level security;

drop policy if exists "analytics_visitor_hourly_daily_admin_select" on public.analytics_visitor_hourly_daily;
create policy "analytics_visitor_hourly_daily_admin_select"
  on public.analytics_visitor_hourly_daily for select
  to authenticated
  using (public.is_admin_user());

create or replace function public.record_public_visit_event(
  p_session_id text,
  p_event_type text,
  p_path text default '/',
  p_chapter_id text default null,
  p_is_guest boolean default true,
  p_country text default 'Unknown',
  p_region text default 'Unknown',
  p_device_type text default 'Desktop',
  p_browser text default 'Other',
  p_os text default 'Other',
  p_source text default 'Direct'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ist_date date := (now() at time zone 'Asia/Kolkata')::date;
  v_ist_hour smallint := extract(hour from (now() at time zone 'Asia/Kolkata'))::smallint;
  v_clean_path text := left(coalesce(nullif(trim(p_path), ''), '/'), 120);
begin
  if p_session_id is null or length(trim(p_session_id)) < 8 or length(p_session_id) > 80 then
    return;
  end if;

  if v_clean_path like '/admin%' then
    return;
  end if;

  insert into public.analytics_visitor_sessions (
    session_id,
    ist_date,
    is_guest,
    country,
    region,
    device_type,
    browser,
    os,
    source,
    converted_to_signup,
    created_at,
    last_seen_at
  )
  values (
    p_session_id,
    v_ist_date,
    coalesce(p_is_guest, true),
    left(coalesce(nullif(trim(p_country), ''), 'Unknown'), 64),
    left(coalesce(nullif(trim(p_region), ''), 'Unknown'), 64),
    left(coalesce(nullif(trim(p_device_type), ''), 'Desktop'), 24),
    left(coalesce(nullif(trim(p_browser), ''), 'Other'), 32),
    left(coalesce(nullif(trim(p_os), ''), 'Other'), 32),
    left(coalesce(nullif(trim(p_source), ''), 'Direct'), 32),
    (p_event_type = 'signup_conversion'),
    now(),
    now()
  )
  on conflict (session_id) do update
    set is_guest = public.analytics_visitor_sessions.is_guest and excluded.is_guest,
        converted_to_signup = public.analytics_visitor_sessions.converted_to_signup or (p_event_type = 'signup_conversion'),
        last_seen_at = now();

  if p_event_type = 'pageview' then
    insert into public.analytics_visitor_page_daily (stat_date, path, views)
    values (v_ist_date, v_clean_path, 1)
    on conflict (stat_date, path) do update
      set views = public.analytics_visitor_page_daily.views + 1;

    insert into public.analytics_visitor_hourly_daily (stat_date, ist_hour, page_views)
    values (v_ist_date, v_ist_hour, 1)
    on conflict (stat_date, ist_hour) do update
      set page_views = public.analytics_visitor_hourly_daily.page_views + 1;
  elsif p_event_type = 'chapter_explore' and p_chapter_id in (
    'before-year-begins',
    'month-by-month',
    'my-unfiltered-mind',
    'my-little-universe',
    'the-year-i-lived'
  ) then
    insert into public.analytics_visitor_chapter_daily (stat_date, chapter_id, views)
    values (v_ist_date, p_chapter_id, 1)
    on conflict (stat_date, chapter_id) do update
      set views = public.analytics_visitor_chapter_daily.views + 1;
  end if;
end;
$$;

revoke all on function public.record_public_visit_event(text, text, text, text, boolean, text, text, text, text, text, text) from public;
grant execute on function public.record_public_visit_event(text, text, text, text, boolean, text, text, text, text, text, text) to anon, authenticated;

create or replace function public.get_admin_visitor_analytics(
  p_start_date date default null,
  p_end_date date default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_today_ist date := (now() at time zone 'Asia/Kolkata')::date;
  v_start date;
  v_end date;
  v_total_visitors bigint := 0;
  v_guest_visits bigint := 0;
  v_total_page_views bigint := 0;
  v_conversions bigint := 0;
  v_daily_series jsonb := '[]'::jsonb;
  v_hourly_trends jsonb := '[]'::jsonb;
  v_countries jsonb := '[]'::jsonb;
  v_devices jsonb := '[]'::jsonb;
  v_browsers jsonb := '[]'::jsonb;
  v_os jsonb := '[]'::jsonb;
  v_sources jsonb := '[]'::jsonb;
  v_top_pages jsonb := '[]'::jsonb;
  v_chapters jsonb := '[]'::jsonb;
begin
  if not public.is_admin_user() then
    raise exception 'FORBIDDEN: Administrator access required';
  end if;

  v_start := coalesce(
    p_start_date,
    coalesce((select min(ist_date) from public.analytics_visitor_sessions), v_today_ist)
  );
  v_end := coalesce(p_end_date, v_today_ist);
  if v_start > v_end then
    v_start := v_end;
  end if;

  select
    count(*)::bigint,
    count(*) filter (where is_guest = true)::bigint,
    count(*) filter (where converted_to_signup = true)::bigint
  into v_total_visitors, v_guest_visits, v_conversions
  from public.analytics_visitor_sessions
  where ist_date between v_start and v_end;

  select coalesce(sum(views), 0)::bigint
    into v_total_page_views
    from public.analytics_visitor_page_daily
   where stat_date between v_start and v_end;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'date', gs::date,
      'visitors', coalesce(vs.visitors, 0),
      'guestVisits', coalesce(vs.guest_visits, 0),
      'pageViews', coalesce(pv.views, 0),
      'conversions', coalesce(vs.conversions, 0)
    ) order by gs::date
  ), '[]'::jsonb)
  into v_daily_series
  from generate_series(v_start, v_end, interval '1 day') as gs
  left join (
    select
      ist_date,
      count(*)::bigint as visitors,
      count(*) filter (where is_guest = true)::bigint as guest_visits,
      count(*) filter (where converted_to_signup = true)::bigint as conversions
    from public.analytics_visitor_sessions
    where ist_date between v_start and v_end
    group by ist_date
  ) vs on vs.ist_date = gs::date
  left join (
    select stat_date, sum(views)::bigint as views
    from public.analytics_visitor_page_daily
    where stat_date between v_start and v_end
    group by stat_date
  ) pv on pv.stat_date = gs::date;

  select coalesce(jsonb_agg(
    jsonb_build_object('hour', h.hr, 'pageViews', coalesce(hv.views, 0))
    order by h.hr
  ), '[]'::jsonb)
  into v_hourly_trends
  from generate_series(0, 23) as h(hr)
  left join (
    select ist_hour, sum(page_views)::bigint as views
    from public.analytics_visitor_hourly_daily
    where stat_date between v_start and v_end
    group by ist_hour
  ) hv on hv.ist_hour = h.hr;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_countries from (
    select country, region, count(*)::bigint as count
    from public.analytics_visitor_sessions
    where ist_date between v_start and v_end
    group by country, region
    order by count desc
    limit 10
  ) t;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_devices from (
    select device_type as label, count(*)::bigint as count
    from public.analytics_visitor_sessions
    where ist_date between v_start and v_end
    group by device_type
    order by count desc
  ) t;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_browsers from (
    select browser as label, count(*)::bigint as count
    from public.analytics_visitor_sessions
    where ist_date between v_start and v_end
    group by browser
    order by count desc
    limit 8
  ) t;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_os from (
    select os as label, count(*)::bigint as count
    from public.analytics_visitor_sessions
    where ist_date between v_start and v_end
    group by os
    order by count desc
    limit 8
  ) t;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_sources from (
    select source as label, count(*)::bigint as count
    from public.analytics_visitor_sessions
    where ist_date between v_start and v_end
    group by source
    order by count desc
    limit 10
  ) t;

  select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb) into v_top_pages from (
    select path, sum(views)::bigint as views
    from public.analytics_visitor_page_daily
    where stat_date between v_start and v_end
    group by path
    order by views desc
    limit 10
  ) t;

  select jsonb_build_array(
    jsonb_build_object('id', 'before-year-begins', 'label', 'Before the Year Begins', 'views', coalesce((select sum(views) from public.analytics_visitor_chapter_daily where stat_date between v_start and v_end and chapter_id = 'before-year-begins'), 0)),
    jsonb_build_object('id', 'month-by-month', 'label', 'Month by Month', 'views', coalesce((select sum(views) from public.analytics_visitor_chapter_daily where stat_date between v_start and v_end and chapter_id = 'month-by-month'), 0)),
    jsonb_build_object('id', 'my-unfiltered-mind', 'label', 'My Unfiltered Mind', 'views', coalesce((select sum(views) from public.analytics_visitor_chapter_daily where stat_date between v_start and v_end and chapter_id = 'my-unfiltered-mind'), 0)),
    jsonb_build_object('id', 'my-little-universe', 'label', 'My Little Universe', 'views', coalesce((select sum(views) from public.analytics_visitor_chapter_daily where stat_date between v_start and v_end and chapter_id = 'my-little-universe'), 0)),
    jsonb_build_object('id', 'the-year-i-lived', 'label', 'The Year I Lived', 'views', coalesce((select sum(views) from public.analytics_visitor_chapter_daily where stat_date between v_start and v_end and chapter_id = 'the-year-i-lived'), 0))
  ) into v_chapters;

  return jsonb_build_object(
    'totalVisitors', v_total_visitors,
    'anonymousGuestVisits', v_guest_visits,
    'totalPageViews', v_total_page_views,
    'signupConversions', v_conversions,
    'conversionRatePct', case when v_guest_visits > 0 then round((v_conversions::numeric * 100.0) / v_guest_visits, 1) else 0 end,
    'dailySeries', v_daily_series,
    'hourlyTrends', v_hourly_trends,
    'countries', v_countries,
    'devices', v_devices,
    'browsers', v_browsers,
    'operatingSystems', v_os,
    'sources', v_sources,
    'topPages', v_top_pages,
    'exploredChapters', v_chapters
  );
end;
$$;

revoke all on function public.get_admin_visitor_analytics(date, date) from public;
grant execute on function public.get_admin_visitor_analytics(date, date) to authenticated;

notify pgrst, 'reload schema';
