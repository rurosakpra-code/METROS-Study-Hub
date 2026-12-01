alter table public.quiz_attempts
  add column if not exists summary_unlocked boolean not null default false;

create table if not exists public.leaderboard_revision (
  id boolean primary key default true check (id),
  revision bigint not null default 0
);
insert into public.leaderboard_revision(id,revision)
values (true,0)
on conflict (id) do nothing;

alter table public.leaderboard_revision enable row level security;
grant select on public.leaderboard_revision to authenticated;
revoke insert,update,delete on public.leaderboard_revision from authenticated;
drop policy if exists "Members receive leaderboard revisions" on public.leaderboard_revision;
create policy "Members receive leaderboard revisions"
  on public.leaderboard_revision for select to authenticated
  using (public.current_profile_role() in ('member','admin'));

create or replace function public.bump_leaderboard_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.leaderboard_revision
  set revision=revision+1
  where id=true;
  return null;
end;
$$;
revoke all on function public.bump_leaderboard_revision() from public;

drop trigger if exists refresh_leaderboard_after_attempt_change on public.quiz_attempts;
create trigger refresh_leaderboard_after_attempt_change
  after insert or update of user_id,course,score,total_marks,is_verified,created_at or delete
  on public.quiz_attempts
  for each statement execute function public.bump_leaderboard_revision();

drop trigger if exists refresh_leaderboard_after_profile_change on public.profiles;
create trigger refresh_leaderboard_after_profile_change
  after update of leaderboard_opt_in,role,xp,level on public.profiles
  for each statement execute function public.bump_leaderboard_revision();

do $$
declare
  v_publication_covers_all_tables boolean;
begin
  if not exists (select 1 from pg_catalog.pg_publication where pubname='supabase_realtime') then
    raise exception 'Supabase Realtime publication is missing; enable Realtime before applying this migration.';
  end if;
  select puballtables into v_publication_covers_all_tables
  from pg_catalog.pg_publication where pubname='supabase_realtime';
  if not v_publication_covers_all_tables then
    begin
      alter publication supabase_realtime add table public.leaderboard_revision;
    exception when duplicate_object then
      null;
    end;
  end if;
end;
$$;

create or replace function public.unlock_answer_summary(p_attempt_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_unlocked boolean;
  v_gems integer;
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;

  select summary_unlocked into v_unlocked
  from public.quiz_attempts
  where id=p_attempt_id and user_id=auth.uid()
  for update;
  if not found then raise exception 'Quiz result not found'; end if;

  if v_unlocked then
    select gems into v_gems from public.profiles where id=auth.uid();
    return pg_catalog.jsonb_build_object('unlocked',true,'charged',false,'gems',v_gems);
  end if;

  if not exists (
    select 1 from public.profiles
    where id=auth.uid() and role in ('member','admin') and gems_enabled=true
  ) then raise exception 'Gem purchases are disabled for this account'; end if;

  perform public.spend_gems(15);
  update public.quiz_attempts
  set summary_unlocked=true
  where id=p_attempt_id and user_id=auth.uid();
  select gems into v_gems from public.profiles where id=auth.uid();
  return pg_catalog.jsonb_build_object('unlocked',true,'charged',true,'gems',v_gems);
end;
$$;
revoke all on function public.unlock_answer_summary(bigint) from public;
grant execute on function public.unlock_answer_summary(bigint) to authenticated;
