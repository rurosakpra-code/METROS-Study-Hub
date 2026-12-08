create table if not exists public.offline_activity_receipts (
  user_id uuid not null references auth.users(id) on delete cascade,
  client_event_id uuid not null,
  created_at timestamptz not null default now(),
  primary key(user_id,client_event_id)
);

alter table public.offline_activity_receipts enable row level security;
revoke all on public.offline_activity_receipts from public, anon, authenticated;

create or replace function public.sync_offline_activity(
  p_client_event_id uuid,
  p_event_type text,
  p_page text default null,
  p_active_seconds integer default 0
)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  current_user_id uuid:=auth.uid();
  inserted_receipt bigint;
begin
  if current_user_id is null then raise exception 'Sign-in required'; end if;
  if p_client_event_id is null then raise exception 'An offline event id is required'; end if;
  if p_event_type is null or p_event_type not in ('page_view','active_time') then raise exception 'Unsupported offline activity event'; end if;
  if p_page is not null and p_page not in ('home','classes','quizzes','progress','resources','study-tools','profile','admin') then
    raise exception 'Invalid page';
  end if;
  if p_event_type='active_time' and (p_active_seconds is null or p_active_seconds<1 or p_active_seconds>60) then
    raise exception 'Active time increment must be between 1 and 60 seconds';
  end if;
  if p_event_type='page_view' and coalesce(p_active_seconds,0)<>0 then
    raise exception 'Page-view events cannot include active time';
  end if;

  insert into public.offline_activity_receipts(user_id,client_event_id)
  values(current_user_id,p_client_event_id)
  on conflict(user_id,client_event_id) do nothing;
  get diagnostics inserted_receipt = row_count;
  if inserted_receipt=0 then return; end if;

  insert into public.user_activity_log(user_id,event_type,page,active_seconds)
  values(current_user_id,p_event_type,p_page,coalesce(p_active_seconds,0));

  if p_event_type='active_time' then
    insert into public.user_activity_daily(user_id,activity_date,active_seconds,last_active_at,last_page)
    values(current_user_id,(now() at time zone 'utc')::date,p_active_seconds,now(),p_page)
    on conflict(user_id,activity_date) do update set
      active_seconds=least(86400,public.user_activity_daily.active_seconds+excluded.active_seconds),
      last_active_at=excluded.last_active_at,last_page=excluded.last_page;
  end if;
end;
$$;

revoke all on function public.sync_offline_activity(uuid,text,text,integer) from public, anon;
grant execute on function public.sync_offline_activity(uuid,text,text,integer) to authenticated;
