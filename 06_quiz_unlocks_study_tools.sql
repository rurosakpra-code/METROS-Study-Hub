begin;

alter table public.quizzes alter column gem_cost set default 10;
update public.quizzes set gem_cost=10 where gem_cost is distinct from 10;
alter table public.quizzes drop constraint if exists quizzes_gem_cost_check;
alter table public.quizzes drop constraint if exists quizzes_gem_cost_fixed_check;
alter table public.quizzes add constraint quizzes_gem_cost_fixed_check check (gem_cost=10);

alter table public.quiz_attempts
  add column if not exists quiz_id bigint references public.quizzes(id) on delete set null;
create index if not exists quiz_attempts_quiz_id_idx
  on public.quiz_attempts(quiz_id) where quiz_id is not null;

revoke select on public.quizzes from public,anon,authenticated;
grant select (id,course,title,description,topics,difficulty,is_published,required_level,gem_cost,
  prerequisite_quiz_id,is_mock_exam,scheduled_at,created_at) on public.quizzes to authenticated;

create or replace function public.admin_list_quizzes()
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_quizzes jsonb;
begin
  if not public.is_current_user_admin() then raise exception 'Administrator access required'; end if;
  select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc),'[]'::jsonb)
    into v_quizzes from public.quizzes q;
  return v_quizzes;
end;
$$;
revoke all on function public.admin_list_quizzes() from public,anon;
grant execute on function public.admin_list_quizzes() to authenticated;

drop policy if exists "Users manage own quiz unlocks" on public.user_unlocked_quizzes;
drop policy if exists "Users read own quiz unlocks" on public.user_unlocked_quizzes;
create policy "Users read own quiz unlocks" on public.user_unlocked_quizzes for select to authenticated
using (user_id=auth.uid() and public.current_profile_role() in ('member','admin'));
revoke insert,update,delete on public.user_unlocked_quizzes from public,anon,authenticated;
grant select on public.user_unlocked_quizzes to authenticated;

insert into public.user_unlocked_quizzes(user_id,quiz_id)
select distinct a.user_id,q.id
from public.quiz_attempts a
join public.quizzes q on a.quiz_id=q.id or (
  a.quiz_id is null and a.course=q.course
  and lower(btrim(a.quiz_title))=lower(btrim(q.title))
)
on conflict(user_id,quiz_id) do nothing;

create or replace function public.unlock_quiz(p_quiz_id bigint)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_role text;
  v_gems integer;
  v_level integer;
  v_gems_enabled boolean;
  v_required_level integer;
  v_prerequisite_quiz_id bigint;
  v_is_published boolean;
  v_is_mock_exam boolean;
  v_scheduled_at timestamptz;
  v_balance integer;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if p_quiz_id is null then raise exception 'Quiz required'; end if;

  select role,gems,level,gems_enabled into v_role,v_gems,v_level,v_gems_enabled
  from public.profiles where id=v_user_id for update;
  if not found then raise exception 'Profile not found'; end if;
  if v_role not in ('member','admin') then raise exception 'Member access required'; end if;

  select is_published,is_mock_exam,scheduled_at,required_level,prerequisite_quiz_id
    into v_is_published,v_is_mock_exam,v_scheduled_at,v_required_level,v_prerequisite_quiz_id
  from public.quizzes where id=p_quiz_id;
  if not found or v_is_published is not true then raise exception 'Quiz is not available'; end if;
  if not exists(select 1 from public.feature_settings where key='quizzes' and enabled=true) then
    raise exception 'Quizzes are currently unavailable';
  end if;
  if v_is_mock_exam and v_scheduled_at is not null and v_scheduled_at>now() then
    raise exception 'This mock examination is not open yet';
  end if;

  if exists(select 1 from public.user_unlocked_quizzes where user_id=v_user_id and quiz_id=p_quiz_id) then
    return jsonb_build_object('unlocked',true,'charged',false,'gems',v_gems);
  end if;
  if v_level<coalesce(v_required_level,1) then raise exception 'Required level not reached'; end if;
  if v_prerequisite_quiz_id is not null and not exists(
    select 1
    from public.quiz_attempts a
    join public.quizzes prerequisite on prerequisite.id=v_prerequisite_quiz_id
    where a.user_id=v_user_id
      and (a.quiz_id=v_prerequisite_quiz_id or (
        a.quiz_id is null and a.course=prerequisite.course
        and lower(btrim(a.quiz_title))=lower(btrim(prerequisite.title))
      ))
  ) then
    raise exception 'Complete the prerequisite quiz first';
  end if;
  if v_gems_enabled is not true then raise exception 'Gems are disabled for this account'; end if;

  v_balance:=public.spend_gems(10);
  insert into public.user_unlocked_quizzes(user_id,quiz_id) values(v_user_id,p_quiz_id)
  on conflict(user_id,quiz_id) do nothing;
  return jsonb_build_object('unlocked',true,'charged',true,'gems',v_balance);
end;
$$;
revoke all on function public.unlock_quiz(bigint) from public,anon;
grant execute on function public.unlock_quiz(bigint) to authenticated;

create or replace function public.get_quiz_url(p_quiz_id bigint)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_role text;
  v_level integer;
  v_course text;
  v_title text;
  v_url text;
  v_is_published boolean;
  v_is_mock_exam boolean;
  v_scheduled_at timestamptz;
  v_required_level integer;
  v_prerequisite_quiz_id bigint;
  v_has_attempt boolean;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if p_quiz_id is null then raise exception 'Quiz required'; end if;

  select role,level into v_role,v_level from public.profiles where id=v_user_id;
  if not found or v_role not in ('member','admin','guest') then raise exception 'Account access required'; end if;
  select course,title,google_form_url,is_published,is_mock_exam,scheduled_at,required_level,prerequisite_quiz_id
    into v_course,v_title,v_url,v_is_published,v_is_mock_exam,v_scheduled_at,v_required_level,v_prerequisite_quiz_id
  from public.quizzes where id=p_quiz_id;
  if not found or v_is_published is not true then raise exception 'Quiz is not available'; end if;
  if not exists(select 1 from public.feature_settings where key='quizzes' and enabled=true) then
    raise exception 'Quizzes are currently unavailable';
  end if;
  if v_is_mock_exam and v_scheduled_at is not null and v_scheduled_at>now() then
    raise exception 'This mock examination is not open yet';
  end if;

  select exists(
    select 1 from public.quiz_attempts a
    where a.user_id=v_user_id
      and (a.quiz_id=p_quiz_id or (
        a.quiz_id is null and a.course=v_course
        and lower(btrim(a.quiz_title))=lower(btrim(v_title))
      ))
  ) into v_has_attempt;

  if not v_has_attempt and v_level<coalesce(v_required_level,1) then raise exception 'Required level not reached'; end if;
  if not v_has_attempt and v_prerequisite_quiz_id is not null and not exists(
    select 1
    from public.quiz_attempts a
    join public.quizzes prerequisite on prerequisite.id=v_prerequisite_quiz_id
    where a.user_id=v_user_id
      and (a.quiz_id=v_prerequisite_quiz_id or (
        a.quiz_id is null and a.course=prerequisite.course
        and lower(btrim(a.quiz_title))=lower(btrim(prerequisite.title))
      ))
  ) then
    raise exception 'Complete the prerequisite quiz first';
  end if;
  if v_role in ('member','admin') and not exists(
    select 1 from public.user_unlocked_quizzes where user_id=v_user_id and quiz_id=p_quiz_id
  ) then
    raise exception 'Unlock this quiz for 10 Gems before opening it';
  end if;

  return jsonb_build_object('url',v_url);
end;
$$;
revoke all on function public.get_quiz_url(bigint) from public,anon;
grant execute on function public.get_quiz_url(bigint) to authenticated;

alter table public.flashcard_decks add column if not exists subject text;
update public.flashcard_decks set subject='Other' where subject is null;
alter table public.flashcard_decks alter column subject set default 'Other';
alter table public.flashcard_decks alter column subject set not null;
alter table public.flashcard_decks drop constraint if exists flashcard_decks_subject_check;
alter table public.flashcard_decks add constraint flashcard_decks_subject_check
  check (subject in ('Biochemistry','Histology','Physiology','Embryology','Gross Anatomy','Other'));

revoke insert on public.flashcard_decks from public,anon,authenticated;
grant select,update,delete on public.flashcard_decks to authenticated;

create or replace function public.create_flashcard_deck(p_title text,p_subject text,p_description text default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_role text;
  v_deck_id uuid;
  v_balance integer;
  v_title text:=btrim(coalesce(p_title,''));
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if v_title='' or length(v_title)>100 then raise exception 'Deck title must contain 1 to 100 characters'; end if;
  if p_subject is null or p_subject not in ('Biochemistry','Histology','Physiology','Embryology','Gross Anatomy','Other') then
    raise exception 'Choose a valid deck subject';
  end if;
  if length(coalesce(p_description,''))>240 then raise exception 'Deck description must be 240 characters or fewer'; end if;
  select role into v_role from public.profiles where id=v_user_id;
  if not found then raise exception 'Profile not found'; end if;
  if v_role not in ('member','admin') then raise exception 'Member access required'; end if;

  v_balance:=public.spend_gems(5);
  insert into public.flashcard_decks(user_id,title,subject,description)
  values(v_user_id,v_title,p_subject,nullif(btrim(coalesce(p_description,'')),''))
  returning id into v_deck_id;
  return jsonb_build_object('deck_id',v_deck_id,'gems',v_balance);
end;
$$;
revoke all on function public.create_flashcard_deck(text,text,text) from public,anon;
grant execute on function public.create_flashcard_deck(text,text,text) to authenticated;

alter table public.user_activity_log drop constraint if exists user_activity_log_page_check;
alter table public.user_activity_log add constraint user_activity_log_page_check
  check (page is null or page in ('home','classes','quizzes','progress','resources','study-tools','profile','admin'));
alter table public.user_activity_daily drop constraint if exists user_activity_daily_last_page_check;
alter table public.user_activity_daily add constraint user_activity_daily_last_page_check
  check (last_page is null or last_page in ('home','classes','quizzes','progress','resources','study-tools','profile','admin'));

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
  if p_page is not null and p_page not in ('home','classes','quizzes','progress','resources','study-tools','profile','admin') then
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
