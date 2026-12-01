begin;

alter table public.user_activity_log drop constraint if exists user_activity_log_page_check;
alter table public.user_activity_log add constraint user_activity_log_page_check
  check (page is null or page in ('home','classes','quizzes','progress','achievements','resources','study-tools','profile','admin'));

alter table public.user_activity_daily drop constraint if exists user_activity_daily_last_page_check;
alter table public.user_activity_daily add constraint user_activity_daily_last_page_check
  check (last_page is null or last_page in ('home','classes','quizzes','progress','achievements','resources','study-tools','profile','admin'));

create or replace function public.record_user_active_time(p_active_seconds integer,p_page text default null)
returns void language plpgsql security definer set search_path=public
as $$
declare
  current_user_id uuid:=auth.uid();
begin
  if current_user_id is null then raise exception 'Sign-in required'; end if;
  if p_active_seconds is null or p_active_seconds<1 or p_active_seconds>60 then
    raise exception 'Active time increment must be between 1 and 60 seconds';
  end if;
  if p_page is not null and p_page not in ('home','classes','quizzes','progress','achievements','resources','study-tools','profile','admin') then
    raise exception 'Invalid page';
  end if;
  insert into public.user_activity_daily(user_id,activity_date,active_seconds,last_active_at,last_page)
  values(current_user_id,(now() at time zone 'utc')::date,p_active_seconds,now(),p_page)
  on conflict(user_id,activity_date) do update set
    active_seconds=least(86400,public.user_activity_daily.active_seconds+excluded.active_seconds),
    last_active_at=excluded.last_active_at,last_page=excluded.last_page;
end;
$$;

revoke all on function public.record_user_active_time(integer,text) from public;
grant execute on function public.record_user_active_time(integer,text) to authenticated;

commit;
