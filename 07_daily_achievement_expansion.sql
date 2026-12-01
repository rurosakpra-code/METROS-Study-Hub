alter table public.achievements
  add column if not exists difficulty text not null default 'Medium';

alter table public.achievements
  drop constraint if exists achievements_difficulty_check;

alter table public.achievements
  add constraint achievements_difficulty_check
  check (difficulty in ('Easy','Medium','Hard','Expert'));

create table if not exists public.user_achievement_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  focus_sessions integer not null default 0 check (focus_sessions >= 0),
  flashcards_reviewed integer not null default 0 check (flashcards_reviewed >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_focus_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  duration_seconds integer not null check (duration_seconds between 60 and 10800),
  completed_at timestamptz,
  cancelled_at timestamptz
);

create table if not exists public.user_flashcard_reviews (
  user_id uuid not null references auth.users(id) on delete cascade,
  flashcard_id uuid not null references public.flashcards(id) on delete cascade,
  review_date date not null,
  primary key(user_id,flashcard_id,review_date)
);

create table if not exists public.user_daily_activity (
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_date date not null,
  quiz_attempts integer not null default 0 check (quiz_attempts >= 0),
  best_score numeric,
  focus_sessions integer not null default 0 check (focus_sessions >= 0),
  flashcards_reviewed integer not null default 0 check (flashcards_reviewed >= 0),
  xp_earned integer not null default 0 check (xp_earned >= 0),
  primary key(user_id,activity_date)
);

create table if not exists public.daily_achievement_templates (
  id text primary key,
  title text not null,
  description text not null,
  metric text not null check (metric in ('quiz_attempts','best_score','focus_sessions','flashcards_reviewed','xp_earned')),
  target integer not null check (target > 0),
  xp_reward integer not null check (xp_reward > 0),
  rotation_order integer not null unique
);

create table if not exists public.user_daily_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_date date not null,
  template_id text not null references public.daily_achievement_templates(id) on delete cascade,
  progress integer not null default 0 check (progress >= 0),
  reward_awarded boolean not null default false,
  reward_awarded_at timestamptz,
  primary key(user_id,achievement_date,template_id)
);

alter table public.user_achievement_stats enable row level security;
alter table public.user_focus_sessions enable row level security;
alter table public.user_flashcard_reviews enable row level security;
alter table public.user_daily_activity enable row level security;
alter table public.daily_achievement_templates enable row level security;
alter table public.user_daily_achievements enable row level security;
revoke all on public.user_achievement_stats,public.user_focus_sessions,public.user_flashcard_reviews,public.user_daily_activity,
  public.daily_achievement_templates,public.user_daily_achievements from public,anon,authenticated;

insert into public.achievements
  (title,description,icon,gem_reward,requirement_type,requirement_value,requirement_scope,is_default,difficulty)
select v.title,v.description,v.icon,v.gem_reward,v.requirement_type,v.requirement_value,null,true,v.difficulty
from (values
  ('Quiz Regular','Complete five quiz attempts.','📝',30,'quizzes_completed',5,'Easy'),
  ('Quiz Marathon','Complete twenty-five quiz attempts.','🏃',100,'quizzes_completed',25,'Hard'),
  ('High Achiever','Score at least 90% on a quiz.','🌟',50,'score_threshold',90,'Medium'),
  ('Perfect Paper','Earn a perfect score on a quiz.','💯',150,'score_threshold',100,'Hard'),
  ('Well-Rounded Student','Complete quizzes in three different courses.','🧠',60,'courses_completed',3,'Medium'),
  ('Two-Week Rhythm','Maintain a 14-day study streak.','📅',60,'streak_days',14,'Medium'),
  ('Month of Momentum','Maintain a 30-day study streak.','🔥',125,'streak_days',30,'Hard'),
  ('Unbroken Habit','Maintain a 60-day study streak.','🏅',250,'streak_days',60,'Expert'),
  ('Century Streak','Maintain a 100-day study streak.','👑',400,'streak_days',100,'Expert'),
  ('First Focus','Complete one focus session.','⏱️',20,'study_sessions',1,'Easy'),
  ('Focused Learner','Complete ten focus sessions.','🎯',50,'study_sessions',10,'Medium'),
  ('Deep Work','Complete twenty-five focus sessions.','🧘',100,'study_sessions',25,'Hard'),
  ('Focus Master','Complete one hundred focus sessions.','🕰️',250,'study_sessions',100,'Expert'),
  ('Card Collector','Review twenty-five flashcards.','🗂️',30,'flashcards_reviewed',25,'Easy'),
  ('Recall Builder','Review one hundred flashcards.','🧩',75,'flashcards_reviewed',100,'Medium'),
  ('Memory Master','Review five hundred flashcards.','🧠',200,'flashcards_reviewed',500,'Expert'),
  ('Rising Scholar','Earn 100 total XP.','✨',40,'xp_threshold',100,'Easy'),
  ('Leveling Up','Earn 500 total XP.','📈',100,'xp_threshold',500,'Medium'),
  ('XP Champion','Earn 1,000 total XP.','🏆',200,'xp_threshold',1000,'Hard'),
  ('Legendary Scholar','Earn 2,500 total XP.','💫',400,'xp_threshold',2500,'Expert')
) as v(title,description,icon,gem_reward,requirement_type,requirement_value,difficulty)
where not exists (select 1 from public.achievements a where a.title=v.title);

insert into public.daily_achievement_templates(id,title,description,metric,target,xp_reward,rotation_order)
values
  ('daily-quiz','Quick Quiz','Complete one quiz attempt today.','quiz_attempts',1,20,0),
  ('daily-score','Aim High','Score at least 80% on any quiz today.','best_score',80,30,1),
  ('daily-focus','Focus Block','Complete one focus session today.','focus_sessions',1,25,2),
  ('daily-cards','Recall Practice','Review five flashcards today.','flashcards_reviewed',5,20,3),
  ('daily-xp','XP Boost','Earn 50 XP from permanent achievement rewards today.','xp_earned',50,25,4),
  ('daily-quiz-three','Quiz Momentum','Complete three quiz attempts today.','quiz_attempts',3,35,5),
  ('daily-focus-two','Double Focus','Complete two focus sessions today.','focus_sessions',2,35,6),
  ('daily-cards-ten','Card Sprint','Review ten flashcards today.','flashcards_reviewed',10,35,7)
on conflict(id) do nothing;

create or replace function public.refresh_daily_achievement_progress(p_user_id uuid)
returns integer language plpgsql security definer set search_path=public
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_template_count integer;
  v_day_offset integer;
  v_awarded integer := 0;
begin
  if p_user_id is null then return 0; end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text||v_day::text,0));
  insert into public.user_daily_activity(user_id,activity_date)
  values(p_user_id,v_day)
  on conflict(user_id,activity_date) do nothing;

  select count(*) into v_template_count from public.daily_achievement_templates;
  if v_template_count=0 then return 0; end if;
  v_day_offset:=mod(v_day-date '2026-01-01',v_template_count);

  insert into public.user_daily_achievements(user_id,achievement_date,template_id)
  select p_user_id,v_day,rotated.id
  from (
    select t.id
    from public.daily_achievement_templates t
    order by mod(t.rotation_order-v_day_offset*5+v_template_count*5,v_template_count)
    limit 3
  ) rotated
  on conflict(user_id,achievement_date,template_id) do nothing;

  update public.user_daily_achievements d
  set progress=least(t.target,case t.metric
    when 'quiz_attempts' then coalesce(a.quiz_attempts,0)
    when 'best_score' then coalesce(floor(a.best_score)::integer,0)
    when 'focus_sessions' then coalesce(a.focus_sessions,0)
    when 'flashcards_reviewed' then coalesce(a.flashcards_reviewed,0)
    when 'xp_earned' then coalesce(a.xp_earned,0)
    else 0
  end)
  from public.daily_achievement_templates t
  left join public.user_daily_activity a
    on a.user_id=p_user_id and a.activity_date=v_day
  where d.user_id=p_user_id and d.achievement_date=v_day
    and d.template_id=t.id;

  select coalesce(sum(t.xp_reward),0)::integer into v_awarded
  from public.user_daily_achievements d
  join public.daily_achievement_templates t on t.id=d.template_id
  where d.user_id=p_user_id and d.achievement_date=v_day
    and d.progress>=t.target and not d.reward_awarded;

  if v_awarded>0 then
    update public.user_daily_achievements d
    set reward_awarded=true,reward_awarded_at=now()
    from public.daily_achievement_templates t
    where d.user_id=p_user_id and d.achievement_date=v_day
      and d.template_id=t.id and d.progress>=t.target and not d.reward_awarded;

    perform set_config('app.economy_authorized','true',true);
    update public.profiles
    set xp=greatest(0,coalesce(xp,0))+v_awarded,
        level=1+floor((greatest(0,coalesce(xp,0))+v_awarded)::numeric/100)::integer
    where id=p_user_id;
  end if;
  return v_awarded;
end; $$;
revoke all on function public.refresh_daily_achievement_progress(uuid) from public,anon,authenticated;

create or replace function public.start_focus_session(p_duration_seconds integer)
returns uuid language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_session_id uuid;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if not exists(select 1 from public.profiles where id=v_user_id and role in ('member','admin')) then
    raise exception 'Member access required';
  end if;
  if p_duration_seconds is null or p_duration_seconds not between 60 and 10800 then
    raise exception 'Focus session duration must be from 1 to 180 minutes';
  end if;
  delete from public.user_focus_sessions
  where user_id=v_user_id and started_at<now()-interval '30 days';
  insert into public.user_focus_sessions(user_id,duration_seconds)
  values(v_user_id,p_duration_seconds)
  returning id into v_session_id;
  return v_session_id;
end; $$;
revoke all on function public.start_focus_session(integer) from public;
grant execute on function public.start_focus_session(integer) to authenticated;

create or replace function public.complete_focus_session(p_session_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_session public.user_focus_sessions%rowtype;
  v_day date:=(now() at time zone 'utc')::date;
  v_awarded integer;
  v_xp integer;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if not exists(select 1 from public.profiles where id=v_user_id and role in ('member','admin')) then
    raise exception 'Member access required';
  end if;
  select * into v_session from public.user_focus_sessions
  where id=p_session_id and user_id=v_user_id
  for update;
  if not found then raise exception 'Focus session not found'; end if;
  if v_session.cancelled_at is not null then raise exception 'Focus session was cancelled'; end if;
  if v_session.completed_at is not null then raise exception 'Focus session already completed'; end if;
  if now()<v_session.started_at+make_interval(secs=>v_session.duration_seconds) then
    raise exception 'Focus session timer has not finished yet';
  end if;

  update public.user_focus_sessions set completed_at=now() where id=p_session_id;
  insert into public.user_achievement_stats as stats(user_id,focus_sessions)
  values(v_user_id,1)
  on conflict(user_id) do update
    set focus_sessions=stats.focus_sessions+1,updated_at=now();
  insert into public.user_daily_activity as daily(user_id,activity_date,focus_sessions)
  values(v_user_id,v_day,1)
  on conflict(user_id,activity_date) do update
    set focus_sessions=daily.focus_sessions+1;

  v_awarded:=public.refresh_daily_achievement_progress(v_user_id);
  select xp into v_xp from public.profiles where id=v_user_id;
  return jsonb_build_object('recorded',true,'xp',coalesce(v_xp,0),'xp_awarded',v_awarded);
end; $$;
revoke all on function public.complete_focus_session(uuid) from public;
grant execute on function public.complete_focus_session(uuid) to authenticated;

create or replace function public.cancel_focus_session(p_session_id uuid)
returns void language plpgsql security definer set search_path=public
as $$
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  update public.user_focus_sessions
  set cancelled_at=now()
  where id=p_session_id and user_id=auth.uid()
    and completed_at is null and cancelled_at is null;
end; $$;
revoke all on function public.cancel_focus_session(uuid) from public;
grant execute on function public.cancel_focus_session(uuid) to authenticated;

create or replace function public.record_study_activity(p_activity_type text,p_flashcard_id uuid default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_day date:=(now() at time zone 'utc')::date;
  v_awarded integer;
  v_xp integer;
  v_recorded integer;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if not exists(select 1 from public.profiles where id=v_user_id and role in ('member','admin')) then
    raise exception 'Member access required';
  end if;
  if p_activity_type is distinct from 'flashcard_review' or p_flashcard_id is null then
    raise exception 'Unsupported study activity';
  end if;
  if not exists(
    select 1 from public.flashcards f
    join public.flashcard_decks d on d.id=f.deck_id
    where f.id=p_flashcard_id and d.user_id=v_user_id
  ) then raise exception 'Flashcard not found in your decks'; end if;

  insert into public.user_flashcard_reviews(user_id,flashcard_id,review_date)
  values(v_user_id,p_flashcard_id,v_day)
  on conflict(user_id,flashcard_id,review_date) do nothing;
  get diagnostics v_recorded=row_count;
  if v_recorded=0 then
    select xp into v_xp from public.profiles where id=v_user_id;
    return jsonb_build_object('recorded',false,'xp',coalesce(v_xp,0),'xp_awarded',0);
  end if;

  insert into public.user_achievement_stats as stats(user_id,flashcards_reviewed)
  values(v_user_id,1)
  on conflict(user_id) do update
    set flashcards_reviewed=stats.flashcards_reviewed+1,updated_at=now();
  insert into public.user_daily_activity as daily(user_id,activity_date,flashcards_reviewed)
  values(v_user_id,v_day,1)
  on conflict(user_id,activity_date) do update
    set flashcards_reviewed=daily.flashcards_reviewed+1;

  v_awarded:=public.refresh_daily_achievement_progress(v_user_id);
  select xp into v_xp from public.profiles where id=v_user_id;
  return jsonb_build_object('recorded',true,'xp',coalesce(v_xp,0),'xp_awarded',v_awarded);
end; $$;
revoke all on function public.record_study_activity(text,uuid) from public;
grant execute on function public.record_study_activity(text,uuid) to authenticated;

create or replace function public.track_daily_quiz_activity()
returns trigger language plpgsql security definer set search_path=public
as $$
declare
  v_day date:=(now() at time zone 'utc')::date;
  v_score numeric;
begin
  if not exists(
    select 1 from public.profiles
    where id=new.user_id and role in ('member','admin')
  ) then return new; end if;
  v_score:=case when new.total_marks>0 then 100.0*new.score/new.total_marks end;
  insert into public.user_daily_activity as daily(user_id,activity_date,quiz_attempts,best_score)
  values(new.user_id,v_day,1,v_score)
  on conflict(user_id,activity_date) do update
    set quiz_attempts=daily.quiz_attempts+1,
        best_score=greatest(daily.best_score,excluded.best_score);
  perform public.refresh_daily_achievement_progress(new.user_id);
  return new;
end; $$;
revoke all on function public.track_daily_quiz_activity() from public,anon,authenticated;
drop trigger if exists track_daily_quiz_activity on public.quiz_attempts;
create trigger track_daily_quiz_activity
after insert on public.quiz_attempts
for each row execute function public.track_daily_quiz_activity();

drop function if exists public.get_daily_achievements();
create function public.get_daily_achievements()
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_day date:=(now() at time zone 'utc')::date;
  v_awarded integer;
  v_xp integer;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if not exists(select 1 from public.profiles where id=v_user_id and role in ('member','admin')) then
    raise exception 'Member access required';
  end if;
  v_awarded:=public.refresh_daily_achievement_progress(v_user_id);
  select xp into v_xp from public.profiles where id=v_user_id;
  return jsonb_build_object(
    'items',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',d.template_id,'title',t.title,'description',t.description,
        'progress',d.progress,'target',t.target,'xp_reward',t.xp_reward,
        'reward_awarded',d.reward_awarded
      ) order by t.rotation_order)
      from public.user_daily_achievements d
      join public.daily_achievement_templates t on t.id=d.template_id
      where d.user_id=v_user_id and d.achievement_date=v_day
    ),'[]'::jsonb),
    'reset_at',((v_day+1)::timestamp at time zone 'utc'),
    'xp',coalesce(v_xp,0),
    'xp_awarded',v_awarded
  );
end; $$;
revoke all on function public.get_daily_achievements() from public;
grant execute on function public.get_daily_achievements() to authenticated;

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
  v_daily_awarded integer:=0;
  v_user_id uuid:=auth.uid();
  v_day date:=(now() at time zone 'utc')::date;
begin
  if not exists(
    select 1 from public.profiles
    where id=v_user_id and role in ('member','admin') and gems_enabled=true
  ) then raise exception 'Gem rewards are disabled for this account'; end if;

  select a.gem_reward,ua.claimed into v_reward,v_claimed
  from public.user_achievements ua
  join public.achievements a on a.id=ua.achievement_id
  where ua.user_id=v_user_id and ua.achievement_id=p_achievement_id
  for update of ua;
  if not found then raise exception 'Achievement is not unlocked'; end if;
  if v_claimed then raise exception 'Achievement already claimed'; end if;

  perform set_config('app.economy_authorized','true',true);
  update public.user_achievements
  set claimed=true,xp_credited=true
  where user_id=v_user_id and achievement_id=p_achievement_id;

  update public.profiles
  set gems=gems+v_reward,
      xp=greatest(0,coalesce(xp,0))+v_reward,
      level=1+floor((greatest(0,coalesce(xp,0))+v_reward)::numeric/100)::integer
  where id=v_user_id;

  insert into public.user_daily_activity as daily(user_id,activity_date,xp_earned)
  values(v_user_id,v_day,v_reward)
  on conflict(user_id,activity_date) do update
    set xp_earned=daily.xp_earned+v_reward;
  v_daily_awarded:=public.refresh_daily_achievement_progress(v_user_id);

  select gems,xp,level into v_gems,v_xp,v_level
  from public.profiles where id=v_user_id;
  return jsonb_build_object(
    'gems',v_gems,'xp',v_xp,'level',v_level,
    'gems_awarded',v_reward,'xp_awarded',v_reward,
    'daily_xp_awarded',v_daily_awarded
  );
end; $$;
revoke all on function public.claim_achievement(uuid) from public;
grant execute on function public.claim_achievement(uuid) to authenticated;

create or replace function public.sync_unlocked_achievements()
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_unlocked integer:=0;
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  if not exists(
    select 1 from public.profiles
    where id=auth.uid() and role in ('member','admin')
  ) then raise exception 'Member access required'; end if;
  insert into public.user_achievements(user_id,achievement_id)
  select auth.uid(),a.id
  from public.achievements a
  where
    (a.requirement_type='quizzes_completed' and
      (select count(*) from public.quiz_attempts q where q.user_id=auth.uid())>=a.requirement_value)
    or (a.requirement_type='courses_completed' and
      (select count(distinct q.course) from public.quiz_attempts q where q.user_id=auth.uid())>=a.requirement_value)
    or (a.requirement_type='streak_days' and
      (select coalesce(streak_count,0) from public.profiles p where p.id=auth.uid())>=a.requirement_value)
    or (a.requirement_type='score_threshold' and
      exists(select 1 from public.quiz_attempts q where q.user_id=auth.uid()
             and q.total_marks>0 and 100.0*q.score/q.total_marks>=a.requirement_value))
    or (a.requirement_type='average_threshold' and
      (select avg(100.0*q.score/q.total_marks) from public.quiz_attempts q
       where q.user_id=auth.uid() and q.total_marks>0)>=a.requirement_value)
    or (a.requirement_type='study_sessions' and
      (select coalesce(s.focus_sessions,0) from public.user_achievement_stats s where s.user_id=auth.uid())>=a.requirement_value)
    or (a.requirement_type='flashcards_reviewed' and
      (select coalesce(s.flashcards_reviewed,0) from public.user_achievement_stats s where s.user_id=auth.uid())>=a.requirement_value)
    or (a.requirement_type='xp_threshold' and
      (select coalesce(p.xp,0) from public.profiles p where p.id=auth.uid())>=a.requirement_value)
    or (a.requirement_type='weekly_top_scorer' and
      exists(
        select 1
        from (
          select q.user_id,
                 rank() over(order by avg(100.0*q.score/q.total_marks) desc) as podium_rank,
                 count(*) over() as competitor_count
          from public.quiz_attempts q
          join public.profiles p on p.id=q.user_id
          where p.leaderboard_opt_in=true and p.role='member'
            and q.is_verified=true and q.total_marks>0
            and q.created_at>=now()-interval '7 days'
          group by q.user_id
        ) weekly_rankings
        where weekly_rankings.user_id=auth.uid()
          and weekly_rankings.podium_rank=1
          and weekly_rankings.competitor_count>=3
          and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true)
      ))
    or (a.requirement_type='quiz_podium' and a.requirement_scope is not null and
      exists(
        select 1
        from (
          select q.user_id,
                 rank() over(order by max(100.0*q.score/q.total_marks) desc) as podium_rank,
                 count(*) over() as competitor_count
          from public.quiz_attempts q
          join public.profiles p on p.id=q.user_id
          where p.leaderboard_opt_in=true and p.role='member'
            and q.is_verified=true and q.total_marks>0
            and lower(trim(q.quiz_title))=lower(trim(a.requirement_scope))
          group by q.user_id
        ) quiz_rankings
        where quiz_rankings.user_id=auth.uid()
          and quiz_rankings.podium_rank=a.requirement_value
          and quiz_rankings.competitor_count>=3
          and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true)
      ))
    or (a.requirement_type='course_podium' and a.requirement_scope is not null and
      exists(
        select 1
        from (
          select q.user_id,
                 rank() over(order by avg(100.0*q.score/q.total_marks) desc) as podium_rank,
                 count(*) over() as competitor_count
          from public.quiz_attempts q
          join public.profiles p on p.id=q.user_id
          where p.leaderboard_opt_in=true and p.role='member'
            and q.is_verified=true and q.total_marks>0
            and lower(trim(q.course))=lower(trim(a.requirement_scope))
          group by q.user_id
        ) course_rankings
        where course_rankings.user_id=auth.uid()
          and course_rankings.podium_rank=a.requirement_value
          and course_rankings.competitor_count>=3
          and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true)
      ))
  on conflict(user_id,achievement_id) do nothing;
  get diagnostics v_unlocked=row_count;
  return jsonb_build_object('unlocked',v_unlocked);
end; $$;
revoke all on function public.sync_unlocked_achievements() from public;
grant execute on function public.sync_unlocked_achievements() to authenticated;
