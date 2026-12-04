begin;

create table if not exists public.daily_question_popup_views (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_date date not null,
  shown_at timestamptz not null default now(),
  primary key(user_id,question_date)
);

alter table public.daily_question_popup_views enable row level security;
revoke all on public.daily_question_popup_views from public,anon,authenticated;

create or replace function public.claim_daily_question_popup(p_question_date date)
returns boolean
language plpgsql
security definer
set search_path=''
as $$
declare
  v_user_id uuid:=auth.uid();
  v_today date:=(pg_catalog.now() at time zone 'UTC')::date;
  v_inserted integer;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if p_question_date is distinct from v_today then
    raise exception 'Only today’s Question of the Day can be shown';
  end if;
  if not exists(
    select 1 from public.daily_questions where question_date=v_today
  ) then return false; end if;

  insert into public.daily_question_popup_views(user_id,question_date)
  values(v_user_id,v_today)
  on conflict(user_id,question_date) do nothing;
  get diagnostics v_inserted = row_count;
  return v_inserted=1;
end;
$$;

revoke all on function public.claim_daily_question_popup(date) from public,anon;
grant execute on function public.claim_daily_question_popup(date) to authenticated;

commit;
