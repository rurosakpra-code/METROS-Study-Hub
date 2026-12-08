begin;

alter table public.achievements
  add column if not exists difficulty text not null default 'Medium';

insert into public.achievements
  (title,description,icon,gem_reward,requirement_type,requirement_value,requirement_scope,is_default,difficulty)
select v.title,v.description,v.icon,v.gem_reward,v.requirement_type,v.requirement_value,null,true,v.difficulty
from (values
  ('Warm-Up Complete','Complete two quiz attempts.','🎯',30,'quizzes_completed',2,'Easy'),
  ('Quiz Explorer','Complete fifteen quiz attempts.','🧭',75,'quizzes_completed',15,'Medium'),
  ('Quiz Marathon','Complete thirty quiz attempts.','🏃',120,'quizzes_completed',30,'Hard'),
  ('Quiz Trailblazer','Complete sixty quiz attempts.','🚀',175,'quizzes_completed',60,'Hard'),
  ('Two-Course Student','Record attempts in two different courses.','📚',40,'courses_completed',2,'Easy'),
  ('Three-Course Scholar','Record attempts in three different courses.','📖',60,'courses_completed',3,'Medium'),
  ('Course Navigator','Record attempts in four different courses.','🧭',90,'courses_completed',4,'Medium'),
  ('Five-Course Graduate','Record attempts in all five core courses.','🎓',140,'courses_completed',5,'Hard'),
  ('Reliable Week','Maintain a 3-day study streak.','🌱',35,'streak_days',3,'Easy'),
  ('Fortnight Rhythm','Maintain a 14-day study streak.','🗓️',70,'streak_days',14,'Medium'),
  ('Monthly Momentum','Maintain a 30-day study streak.','🔥',120,'streak_days',30,'Hard'),
  ('Seasoned Student','Maintain a 60-day study streak.','🌟',220,'streak_days',60,'Expert'),
  ('Solid Score','Earn at least 70% in a single result.','✓',40,'score_threshold',70,'Easy'),
  ('High Achiever','Earn at least 85% in a single result.','⭐',100,'score_threshold',85,'Medium'),
  ('Top Score','Earn at least 95% in a single result.','🏆',180,'score_threshold',95,'Hard'),
  ('Reliable Average','Maintain an average score of at least 75%.','📈',75,'average_threshold',75,'Medium'),
  ('Excellent Average','Maintain an average score of at least 90%.','📊',180,'average_threshold',90,'Expert'),
  ('Focus Starter','Complete five focus sessions.','⏳',45,'study_sessions',5,'Easy'),
  ('Focus Regular','Complete twenty focus sessions.','⌛',90,'study_sessions',20,'Medium'),
  ('XP Apprentice','Earn 500 total XP.','⚡',60,'xp_threshold',500,'Easy')
) as v(title,description,icon,gem_reward,requirement_type,requirement_value,difficulty)
where not exists(select 1 from public.achievements a where a.title=v.title);

drop policy if exists "Admins manage achievements" on public.achievements;
create policy "Admins manage achievements" on public.achievements for all to authenticated
using (public.is_current_user_admin()) with check (public.is_current_user_admin());

create or replace function public.admin_save_achievement(
  p_achievement_id uuid,
  p_title text,
  p_description text,
  p_icon text,
  p_gem_reward integer,
  p_difficulty text,
  p_requirement_type text,
  p_requirement_value integer,
  p_requirement_scope text
)
returns uuid
language plpgsql
security definer
set search_path=''
as $$
declare
  v_id uuid;
begin
  if not public.is_current_user_admin() then raise exception 'Administrator access required'; end if;
  if char_length(btrim(coalesce(p_title,''))) not between 1 and 100 then raise exception 'Title must be 1 to 100 characters'; end if;
  if char_length(btrim(coalesce(p_description,''))) not between 1 and 500 then raise exception 'Description must be 1 to 500 characters'; end if;
  if p_gem_reward is null or p_gem_reward < 0 or p_gem_reward > 100000 then raise exception 'Gem reward is invalid'; end if;
  if p_requirement_type not in (
    'quizzes_completed','streak_days','score_threshold','courses_completed',
    'average_threshold','weekly_top_scorer','quiz_podium','course_podium',
    'study_sessions','flashcards_reviewed','xp_threshold'
  ) then raise exception 'Unknown achievement requirement'; end if;
  if p_requirement_type='weekly_top_scorer' then
    p_requirement_value:=1;
  elsif p_requirement_type in ('quiz_podium','course_podium') then
    if p_requirement_value not between 1 and 3 then raise exception 'Podium place must be 1, 2 or 3'; end if;
    if char_length(btrim(coalesce(p_requirement_scope,''))) not between 1 and 140 then raise exception 'Podium scope is required'; end if;
  else
    p_requirement_scope:=null;
    if p_requirement_value is null or p_requirement_value < 1 then raise exception 'Requirement value must be at least 1'; end if;
  end if;

  if p_achievement_id is null then
    insert into public.achievements(title,description,icon,gem_reward,difficulty,requirement_type,requirement_value,requirement_scope,is_default)
    values(btrim(p_title),btrim(p_description),coalesce(nullif(btrim(p_icon),''),'🏅'),p_gem_reward,coalesce(p_difficulty,'Medium'),p_requirement_type,p_requirement_value,p_requirement_scope,false)
    returning id into v_id;
  else
    update public.achievements
    set title=btrim(p_title),description=btrim(p_description),
        icon=coalesce(nullif(btrim(p_icon),''),'🏅'),gem_reward=p_gem_reward,
        difficulty=coalesce(p_difficulty,'Medium'),requirement_type=p_requirement_type,
        requirement_value=p_requirement_value,requirement_scope=p_requirement_scope
    where id=p_achievement_id
    returning id into v_id;
    if v_id is null then raise exception 'Achievement not found'; end if;
  end if;
  return v_id;
end;
$$;
revoke all on function public.admin_save_achievement(uuid,text,text,text,integer,text,text,integer,text) from public,anon;
grant execute on function public.admin_save_achievement(uuid,text,text,text,integer,text,text,integer,text) to authenticated;

create or replace function public.admin_delete_achievement(p_achievement_id uuid)
returns boolean
language plpgsql
security definer
set search_path=''
as $$
declare v_is_default boolean;
begin
  if not public.is_current_user_admin() then raise exception 'Administrator access required'; end if;
  select is_default into v_is_default from public.achievements where id=p_achievement_id;
  if not found then raise exception 'Achievement not found'; end if;
  if v_is_default then raise exception 'Default achievements cannot be deleted'; end if;
  delete from public.achievements where id=p_achievement_id;
  return true;
end;
$$;
revoke all on function public.admin_delete_achievement(uuid) from public,anon;
grant execute on function public.admin_delete_achievement(uuid) to authenticated;

create table if not exists public.app_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default pg_catalog.now()
);
alter table public.app_settings enable row level security;
drop policy if exists "Everyone reads app settings" on public.app_settings;
create policy "Everyone reads app settings" on public.app_settings for select to authenticated using (true);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  unique(user_id,endpoint)
);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public,anon,authenticated;
drop policy if exists "Users manage own push subscriptions" on public.push_subscriptions;
create policy "Users manage own push subscriptions" on public.push_subscriptions for all to authenticated
using (user_id=auth.uid()) with check (user_id=auth.uid());
grant select,insert,update,delete on public.push_subscriptions to authenticated;

insert into public.app_settings(key,value,updated_at)
values('web_push_vapid_public_key','YOUR_VAPID_PUBLIC_KEY',pg_catalog.now())
on conflict(key) do nothing;

create table if not exists public.push_notification_queue (
  id bigint generated by default as identity primary key,
  subscription_id uuid not null references public.push_subscriptions(id) on delete cascade,
  notification_id bigint,
  title text not null,
  body text not null,
  url text not null default './',
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default pg_catalog.now()
);
alter table public.push_notification_queue enable row level security;
revoke all on public.push_notification_queue from public,anon,authenticated;

create or replace function public.queue_notification_push()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
begin
  insert into public.push_notification_queue(subscription_id,notification_id,title,body,url)
  select s.id,new.id,coalesce(new.title,'METROS Study Hub'),coalesce(new.body,''),'./'
  from public.push_subscriptions s;
  return new;
end;
$$;
drop trigger if exists queue_notification_push_after_insert on public.notifications;
create trigger queue_notification_push_after_insert
after insert on public.notifications
for each row execute function public.queue_notification_push();

create or replace function public.import_google_form_quiz_attempt(
  p_user_id uuid,
  p_course text,
  p_quiz_title text,
  p_score numeric,
  p_total_marks numeric,
  p_external_source_id text,
  p_answer_summary jsonb
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_quiz_id bigint;
  v_has_verified_attempt boolean;
  v_attempt_id bigint;
begin
  select q.id into v_quiz_id
  from public.quizzes q
  where q.course=p_course
    and pg_catalog.lower(pg_catalog.btrim(q.title))=pg_catalog.lower(pg_catalog.btrim(p_quiz_title))
  order by q.id desc
  limit 1;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
    p_user_id::text || '|' || p_course || '|' || pg_catalog.lower(pg_catalog.btrim(p_quiz_title)), 0
  ));
  select exists(
    select 1 from public.quiz_attempts
    where user_id=p_user_id and course=p_course and source='google_forms'
      and is_verified=true
      and pg_catalog.lower(pg_catalog.btrim(quiz_title))=pg_catalog.lower(pg_catalog.btrim(p_quiz_title))
  ) into v_has_verified_attempt;
  insert into public.quiz_attempts(
    user_id,course,quiz_title,score,total_marks,is_verified,source,external_source_id,answer_summary,quiz_id
  ) values (
    p_user_id,p_course,pg_catalog.btrim(p_quiz_title),p_score,p_total_marks,
    not v_has_verified_attempt,'google_forms',p_external_source_id,p_answer_summary,v_quiz_id
  )
  on conflict(external_source_id) do nothing
  returning id into v_attempt_id;
  if v_attempt_id is null then
    return pg_catalog.jsonb_build_object('ok',true,'duplicate',true,'quiz_id',v_quiz_id);
  end if;
  return pg_catalog.jsonb_build_object('ok',true,'duplicate',false,'is_verified',not v_has_verified_attempt,'quiz_id',v_quiz_id);
end;
$$;
revoke all on function public.import_google_form_quiz_attempt(uuid,text,text,numeric,numeric,text,jsonb) from public;
revoke all on function public.import_google_form_quiz_attempt(uuid,text,text,numeric,numeric,text,jsonb) from anon,authenticated;
grant execute on function public.import_google_form_quiz_attempt(uuid,text,text,numeric,numeric,text,jsonb) to service_role;

create table if not exists public.daily_question_bank (
  id bigint generated by default as identity primary key,
  course text not null,
  topic text not null default 'Gross Anatomy',
  question text not null,
  options jsonb not null,
  correct_option text not null,
  explanation text not null default '',
  enabled boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);
alter table public.daily_question_bank
  add column if not exists topic text;
update public.daily_question_bank
set course='General Anatomy',topic=coalesce(nullif(topic,''),'Gross Anatomy')
where course='Gross Anatomy';
alter table public.daily_question_bank
  alter column topic set default 'Gross Anatomy',
  alter column topic set not null;
alter table public.daily_question_bank
  drop constraint if exists daily_question_bank_course_check;
alter table public.daily_question_bank
  add constraint daily_question_bank_course_check
  check (course in ('General Anatomy','Biochemistry','Physiology'));
alter table public.daily_question_bank
  drop constraint if exists daily_question_bank_topic_course_check;
alter table public.daily_question_bank
  add constraint daily_question_bank_topic_course_check
  check (
    (course='General Anatomy' and topic in ('Gross Anatomy','Embryology','Histology'))
    or (course in ('Biochemistry','Physiology') and topic=course)
  );

commit;
