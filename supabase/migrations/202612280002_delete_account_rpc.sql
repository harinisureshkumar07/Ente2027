-- Self-service permanent account deletion RPC for authenticated users
-- Allows /api/account/delete to delete the caller's own auth.users row
-- (cascading profiles, diary_books, entries, and media_assets) without
-- requiring SUPABASE_SERVICE_ROLE_KEY in serverless environments.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  caller_id uuid := auth.uid();
begin
  if caller_id is null then
    raise exception 'Authentication required';
  end if;

  delete from auth.users where id = caller_id;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
