-- Ente '27 Storage Quota (100 MB Free Tier) & Subscription Metadata
-- Safe forward-only migration: preserves all existing profiles and media_assets.

alter table public.profiles
  add column if not exists subscription_tier text not null default 'free',
  add column if not exists storage_quota_bytes bigint not null default 104857600;

create or replace function public.enforce_media_storage_quota()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_quota bigint;
  current_used bigint;
begin
  select coalesce(p.storage_quota_bytes, 104857600)
    into user_quota
    from public.profiles p
   where p.id = new.user_id;

  if user_quota is null then
    user_quota := 104857600;
  end if;

  select coalesce(sum(m.byte_size), 0)
    into current_used
    from public.media_assets m
   where m.user_id = new.user_id;

  if current_used + coalesce(new.byte_size, 0) > user_quota then
    raise exception 'STORAGE_QUOTA_EXCEEDED: You have reached your 100 MB free storage limit. Upgrade your subscription to upload more media.'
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
