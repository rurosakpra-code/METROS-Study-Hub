alter table public.quizzes
  add column if not exists is_mock_exam boolean not null default false,
  add column if not exists scheduled_at timestamptz;

create index if not exists quizzes_scheduled_mock_exam_idx
  on public.quizzes(scheduled_at)
  where is_published=true and is_mock_exam=true;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('profile-photos','profile-photos',false,524288,array['image/webp'])
on conflict(id) do update set
  public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

update public.profiles
set avatar_url=id::text||'/avatar.webp'
where avatar_url ~ '^https?://[^/]+/storage/v1/object/(public|sign)/profile-photos/';

drop policy if exists "read published quizzes" on public.quizzes;
create policy "read published quizzes" on public.quizzes for select to authenticated
using (
  is_published=true
  and exists(select 1 from public.feature_settings where key='quizzes' and enabled=true)
  and (not is_mock_exam or scheduled_at is null or scheduled_at<=now())
);

create or replace function public.restrict_guest_profile_changes()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  if old.role='guest' and auth.uid()=old.id
     and (to_jsonb(new)-array['display_name','class_name','medical_school'])
         is distinct from
         (to_jsonb(old)-array['display_name','class_name','medical_school']) then
    raise exception 'Guests may update only their basic profile details';
  end if;
  return new;
end;
$$;
drop trigger if exists restrict_guest_profile_changes_trigger on public.profiles;
create trigger restrict_guest_profile_changes_trigger
before update on public.profiles
for each row execute function public.restrict_guest_profile_changes();

drop policy if exists "Users read active notifications" on public.notifications;
create policy "Users read active notifications" on public.notifications for select to authenticated
using (
  expires_at>now()
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='announcements' and enabled=true)
);

drop policy if exists "Users read class timetable" on public.class_timetable;
create policy "Users read class timetable" on public.class_timetable for select to authenticated
using (
  public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='classes' and enabled=true)
);
drop policy if exists "Users read MB exams" on public.mb_exams;
create policy "Users read MB exams" on public.mb_exams for select to authenticated
using (
  public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='exams' and enabled=true)
);

drop policy if exists "Users read unexpired group chat" on public.group_chat_messages;
create policy "Users read unexpired group chat" on public.group_chat_messages for select to authenticated
using (
  expires_at>now()
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='group_chat' and enabled=true)
);
drop policy if exists "Users send group chat messages" on public.group_chat_messages;
create policy "Users send group chat messages" on public.group_chat_messages for insert to authenticated
with check (
  user_id=auth.uid()
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='group_chat' and enabled=true)
  and (audio_path is null or (storage.foldername(audio_path))[1]=auth.uid()::text)
);
drop policy if exists "Users read active group chat presence" on public.group_chat_presence;
create policy "Users read active group chat presence" on public.group_chat_presence for select to authenticated
using (
  last_seen_at>now()-interval '2 minutes'
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='group_chat' and enabled=true)
);
drop policy if exists "Users publish own group chat presence" on public.group_chat_presence;
create policy "Users publish own group chat presence" on public.group_chat_presence for insert to authenticated
with check (
  user_id=auth.uid()
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='group_chat' and enabled=true)
);
drop policy if exists "Users update own group chat presence" on public.group_chat_presence;
create policy "Users update own group chat presence" on public.group_chat_presence for update to authenticated
using (
  user_id=auth.uid()
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='group_chat' and enabled=true)
)
with check (
  user_id=auth.uid()
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='group_chat' and enabled=true)
);
drop policy if exists "Users remove own group chat presence" on public.group_chat_presence;
create policy "Users remove own group chat presence" on public.group_chat_presence for delete to authenticated
using (user_id=auth.uid() and public.current_profile_role() in ('member','admin'));

drop policy if exists "Users read own profile photos" on storage.objects;
create policy "Users read own profile photos" on storage.objects for select to authenticated
using (bucket_id='profile-photos' and public.current_profile_role() in ('member','admin'));
drop policy if exists "Users upload own profile photos" on storage.objects;
create policy "Users upload own profile photos" on storage.objects for insert to authenticated
with check (
  bucket_id='profile-photos'
  and (storage.foldername(name))[1]=auth.uid()::text
  and public.current_profile_role() in ('member','admin')
);
drop policy if exists "Users update own profile photos" on storage.objects;
create policy "Users update own profile photos" on storage.objects for update to authenticated
using (
  bucket_id='profile-photos'
  and (storage.foldername(name))[1]=auth.uid()::text
  and public.current_profile_role() in ('member','admin')
)
with check (
  bucket_id='profile-photos'
  and (storage.foldername(name))[1]=auth.uid()::text
  and public.current_profile_role() in ('member','admin')
);
drop policy if exists "Users remove own profile photos" on storage.objects;
create policy "Users remove own profile photos" on storage.objects for delete to authenticated
using (
  bucket_id='profile-photos'
  and (storage.foldername(name))[1]=auth.uid()::text
  and public.current_profile_role() in ('member','admin')
);

drop policy if exists "Users upload own group chat audio" on storage.objects;
create policy "Users upload own group chat audio" on storage.objects for insert to authenticated
with check (
  bucket_id='group-chat-audio'
  and (storage.foldername(name))[1]=auth.uid()::text
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='group_chat' and enabled=true)
);
drop policy if exists "Users read active group chat audio" on storage.objects;
create policy "Users read active group chat audio" on storage.objects for select to authenticated
using (
  bucket_id='group-chat-audio'
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='group_chat' and enabled=true)
  and (
    (storage.foldername(name))[1]=auth.uid()::text
    or exists(
      select 1 from public.group_chat_messages m
      where m.audio_path=storage.objects.name and m.expires_at>now()
    )
  )
);
drop policy if exists "Users remove own group chat audio" on storage.objects;
create policy "Users remove own group chat audio" on storage.objects for delete to authenticated
using (
  bucket_id='group-chat-audio'
  and (storage.foldername(name))[1]=auth.uid()::text
  and public.current_profile_role() in ('member','admin')
  and exists(select 1 from public.feature_settings where key='group_chat' and enabled=true)
);

drop policy if exists "Authenticated users read study documents" on storage.objects;
create policy "Authenticated users read study documents" on storage.objects for select to authenticated
using (
  bucket_id='study-documents'
  and public.current_profile_role() in ('member','admin')
  and (
    public.is_current_user_admin()
    or exists(
      select 1 from public.resources r
      where r.storage_path=storage.objects.name and r.is_published=true
        and exists(select 1 from public.feature_settings where key='resources' and enabled=true)
    )
  )
);

drop policy if exists "Users manage own quiz unlocks" on public.user_unlocked_quizzes;
create policy "Users manage own quiz unlocks" on public.user_unlocked_quizzes for all to authenticated
using (user_id=auth.uid() and public.current_profile_role() in ('member','admin'))
with check (user_id=auth.uid() and public.current_profile_role() in ('member','admin'));

drop policy if exists "Users read own achievement claims" on public.user_achievements;
create policy "Users read own achievement claims" on public.user_achievements for select to authenticated
using (user_id=auth.uid() and public.current_profile_role() in ('member','admin'));

create or replace function public.reject_guest_achievement_claims()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  if exists(select 1 from public.profiles where id=new.user_id and role='guest') then
    raise exception 'Achievements are available to members only';
  end if;
  return new;
end;
$$;
drop trigger if exists reject_guest_achievement_claims_trigger on public.user_achievements;
create trigger reject_guest_achievement_claims_trigger
before insert on public.user_achievements
for each row execute function public.reject_guest_achievement_claims();

create or replace function public.record_daily_study_streak(p_time_zone text default 'UTC')
returns table(current_streak integer,longest_streak integer,last_active_date date,should_show boolean,streak_reset boolean)
language plpgsql security definer set search_path=public
as $$
declare
  current_user_id uuid:=auth.uid();
  v_time_zone text:=coalesce(nullif(p_time_zone,''),'UTC');
  v_today date;
  v_current integer;
  v_longest integer;
  v_last_active date;
  v_reset boolean:=false;
begin
  if current_user_id is null then raise exception 'Sign-in required'; end if;
  if not exists(
    select 1 from public.profiles
    where id=current_user_id and role in ('member','admin')
  ) then raise exception 'Study streaks are available to members only'; end if;
  if not exists(select 1 from pg_catalog.pg_timezone_names where name=v_time_zone) then
    raise exception 'Invalid time zone';
  end if;
  v_today:=timezone(v_time_zone,now())::date;
  perform pg_advisory_xact_lock(hashtext(current_user_id::text));

  select streak.current_streak,streak.longest_streak,streak.last_active_date
    into v_current,v_longest,v_last_active
    from public.user_study_streaks streak
    where streak.user_id=current_user_id
    for update;

  if found and v_last_active=v_today then
    return query select v_current,v_longest,v_last_active,false,false;
    return;
  end if;

  if not found then
    v_current:=1;
    v_longest:=1;
  elsif v_last_active=v_today-1 then
    v_current:=v_current+1;
    v_longest:=greatest(v_longest,v_current);
  else
    v_reset:=v_current>0;
    v_current:=1;
    v_longest:=greatest(v_longest,v_current);
  end if;

  insert into public.user_study_streaks(user_id,current_streak,longest_streak,last_active_date)
    values(current_user_id,v_current,v_longest,v_today)
    on conflict(user_id) do update set
      current_streak=excluded.current_streak,
      longest_streak=excluded.longest_streak,
      last_active_date=excluded.last_active_date;
  return query select v_current,v_longest,v_today,true,v_reset;
end;
$$;
revoke all on function public.record_daily_study_streak(text) from public;
grant execute on function public.record_daily_study_streak(text) to authenticated;

drop function if exists public.claim_achievement(uuid);
create function public.claim_achievement(p_achievement_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_reward integer;
  v_claimed boolean;
  v_gems integer;
  v_xp integer;
  v_level integer;
begin
  if not exists(
    select 1 from public.profiles
    where id=auth.uid() and role in ('member','admin') and gems_enabled=true
  ) then raise exception 'Gem rewards are disabled for this account'; end if;

  perform set_config('app.economy_authorized','true',true);
  select a.gem_reward,ua.claimed into v_reward,v_claimed
  from public.user_achievements ua
  join public.achievements a on a.id=ua.achievement_id
  where ua.user_id=auth.uid() and ua.achievement_id=p_achievement_id
  for update of ua;
  if not found then raise exception 'Achievement is not unlocked'; end if;
  if v_claimed then raise exception 'Achievement already claimed'; end if;

  update public.user_achievements
  set claimed=true,xp_credited=true
  where user_id=auth.uid() and achievement_id=p_achievement_id;

  update public.profiles
  set gems=gems+v_reward,
      xp=greatest(0,coalesce(xp,0))+v_reward,
      level=1+floor((greatest(0,coalesce(xp,0))+v_reward)::numeric/100)::integer
  where id=auth.uid()
  returning gems,xp,level into v_gems,v_xp,v_level;

  return jsonb_build_object(
    'gems',v_gems,
    'xp',v_xp,
    'level',v_level,
    'gems_awarded',v_reward,
    'xp_awarded',v_reward
  );
end;
$$;
revoke all on function public.claim_achievement(uuid) from public;
grant execute on function public.claim_achievement(uuid) to authenticated;

create or replace view public.overall_leaderboard with (security_invoker=false) as
select p.id as user_id,coalesce(nullif(trim(p.display_name),''),'Student') as display_name,
 count(a.id)::integer as quiz_count,round(avg(a.score/a.total_marks*100),2) as average_percentage
from public.profiles p join public.quiz_attempts a on a.user_id=p.id
where public.current_profile_role() in ('member','admin')
  and p.leaderboard_opt_in=true and p.role='member' and a.is_verified=true
  and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true)
  and (select count(distinct p2.id)>=3
       from public.profiles p2 join public.quiz_attempts a2 on a2.user_id=p2.id
       where p2.leaderboard_opt_in=true and a2.is_verified=true)
group by p.id,p.display_name;

create or replace view public.course_leaderboard with (security_invoker=false) as
select p.id as user_id,coalesce(nullif(trim(p.display_name),''),'Student') as display_name,a.course,
 count(a.id)::integer as quiz_count,round(avg(a.score/a.total_marks*100),2) as average_percentage
from public.profiles p join public.quiz_attempts a on a.user_id=p.id
where public.current_profile_role() in ('member','admin')
  and p.leaderboard_opt_in=true and p.role='member' and a.is_verified=true
  and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true)
  and (select count(distinct p2.id)>=3
       from public.profiles p2 join public.quiz_attempts a2 on a2.user_id=p2.id
       where p2.leaderboard_opt_in=true and a2.is_verified=true)
group by p.id,p.display_name,a.course;

create or replace view public.weekly_leaderboard with (security_invoker=false) as
select p.id as user_id,coalesce(nullif(trim(p.display_name),''),'Student') as display_name,
 count(a.id)::integer as quiz_count,round(avg(a.score/a.total_marks*100),2) as average_percentage
from public.profiles p join public.quiz_attempts a on a.user_id=p.id
where public.current_profile_role() in ('member','admin')
  and p.leaderboard_opt_in=true and p.role='member' and a.is_verified=true
  and a.created_at>=now()-interval '7 days'
  and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true)
  and (select count(distinct p2.id)>=3
       from public.profiles p2 join public.quiz_attempts a2 on a2.user_id=p2.id
       where p2.leaderboard_opt_in=true and a2.is_verified=true and a2.created_at>=now()-interval '7 days')
group by p.id,p.display_name;

create or replace view public.most_improved_leaderboard with (security_invoker=false) as
with periods as (
  select a.user_id,
    count(*) filter(where a.created_at>=now()-interval '7 days') as current_count,
    count(*) filter(where a.created_at>=now()-interval '14 days' and a.created_at<now()-interval '7 days') as previous_count,
    avg(a.score/a.total_marks*100) filter(where a.created_at>=now()-interval '7 days') as current_average,
    avg(a.score/a.total_marks*100) filter(where a.created_at>=now()-interval '14 days' and a.created_at<now()-interval '7 days') as previous_average
  from public.quiz_attempts a
  where a.is_verified=true and a.created_at>=now()-interval '14 days'
  group by a.user_id
)
select x.user_id,coalesce(nullif(trim(p.display_name),''),'Student') as display_name,
  x.previous_count::integer as previous_quiz_count,x.current_count::integer as current_quiz_count,
  round(x.previous_average,2) as previous_average,round(x.current_average,2) as current_average,
  round(x.current_average-x.previous_average,2) as improvement_percentage_points
from periods x join public.profiles p on p.id=x.user_id
where public.current_profile_role() in ('member','admin')
  and p.leaderboard_opt_in=true and p.role='member' and x.current_count>=3 and x.previous_count>=3
  and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true);

create or replace view public.recent_group_activity with (security_invoker=false) as
select coalesce(nullif(trim(p.display_name),''),'Student') as display_name,a.course,a.quiz_title,
  round(a.score/a.total_marks*100,2) as percentage,a.created_at,a.user_id
from public.quiz_attempts a join public.profiles p on p.id=a.user_id
where public.current_profile_role() in ('member','admin')
  and p.leaderboard_opt_in=true and p.role='member' and a.is_verified=true
  and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true);

create or replace view public.admin_summary with (security_invoker=false) as
select (select count(*) from public.profiles)::integer as student_count,
  (select count(*) from public.quizzes)::integer as quiz_count,
  (select count(*) from public.resources)::integer as resource_count,
  (select count(*) from public.quiz_attempts)::integer as attempt_count
where public.is_current_user_admin();
