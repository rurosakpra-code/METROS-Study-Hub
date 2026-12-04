begin;

create table if not exists public.user_birthday_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  birth_month smallint not null check (birth_month between 1 and 12),
  birth_day smallint not null,
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint user_birthday_month_day_valid check (
    birth_day between 1 and case
      when birth_month = 2 then 29
      when birth_month in (4, 6, 9, 11) then 30
      else 31
    end
  )
);

alter table public.user_birthday_preferences enable row level security;
revoke all on public.user_birthday_preferences from public, anon, authenticated;
grant select, insert, update, delete on public.user_birthday_preferences to authenticated;
drop policy if exists "Users manage own birthday preference" on public.user_birthday_preferences;
create policy "Users manage own birthday preference"
  on public.user_birthday_preferences
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create table if not exists public.seasonal_celebration_views (
  user_id uuid not null references auth.users(id) on delete cascade,
  event_id text not null check (event_id ~ '^[a-z0-9][a-z0-9_-]{0,79}$'),
  event_year integer not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, event_id, event_year)
);

alter table public.seasonal_celebration_views enable row level security;
revoke all on public.seasonal_celebration_views from public, anon, authenticated;

create or replace function public.claim_seasonal_celebration(
  p_event_id text,
  p_event_year integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inserted integer;
  v_current_year integer;
begin
  if auth.uid() is null then
    raise exception 'A signed-in account is required.';
  end if;

  if p_event_id is null or p_event_id !~ '^[a-z0-9][a-z0-9_-]{0,79}$' then
    raise exception 'The celebration identifier is invalid.';
  end if;

  v_current_year := extract(year from now() at time zone 'UTC')::integer;
  if p_event_year is null or p_event_year not between v_current_year - 1 and v_current_year + 1 then
    raise exception 'The celebration year is outside the allowed range.';
  end if;

  insert into public.seasonal_celebration_views(user_id, event_id, event_year)
  values (auth.uid(), p_event_id, p_event_year)
  on conflict (user_id, event_id, event_year) do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted = 1;
end;
$$;

revoke all on function public.claim_seasonal_celebration(text, integer) from public, anon;
grant execute on function public.claim_seasonal_celebration(text, integer) to authenticated;

commit;
