begin;

alter table public.profiles
  add column if not exists public_streak_opt_in boolean not null default false;

create or replace function public.get_public_member_study_stats(p_user_id uuid)
returns table(
  top_course text,
  top_course_average numeric,
  quizzes_completed integer,
  current_streak integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_top_course text;
  v_top_course_average numeric;
  v_quizzes_completed integer;
  v_current_streak integer;
  v_share_streak boolean;
begin
  if auth.uid() is null or not exists (
    select 1
    from public.profiles viewer
    where viewer.id = auth.uid()
      and viewer.role in ('member', 'admin')
  ) then
    raise exception 'A signed-in member account is required.';
  end if;

  if not exists (
    select 1
    from public.profiles member
    where member.id = p_user_id
      and member.role = 'member'
      and member.leaderboard_opt_in = true
  ) then
    raise exception 'This member has not enabled public leaderboard statistics.';
  end if;

  select attempt.course,
         round(avg((attempt.score / attempt.total_marks) * 100), 1)
  into v_top_course, v_top_course_average
  from public.quiz_attempts attempt
  where attempt.user_id = p_user_id
    and attempt.is_verified = true
    and attempt.total_marks > 0
  group by attempt.course
  order by avg((attempt.score / attempt.total_marks) * 100) desc,
           count(*) desc,
           attempt.course
  limit 1;

  select count(*)::integer
  into v_quizzes_completed
  from (
    select 1
    from public.quiz_attempts attempt
    where attempt.user_id = p_user_id
      and attempt.is_verified = true
    group by attempt.course, lower(btrim(attempt.quiz_title))
  ) completed;

  select member.public_streak_opt_in
  into v_share_streak
  from public.profiles member
  where member.id = p_user_id;

  if v_share_streak then
    select coalesce(streak.current_streak, 0)
    into v_current_streak
    from public.user_study_streaks streak
    where streak.user_id = p_user_id;
    v_current_streak := coalesce(v_current_streak, 0);
  end if;

  return query
  select v_top_course,
         v_top_course_average,
         coalesce(v_quizzes_completed, 0),
         case when v_share_streak then v_current_streak else null::integer end;
end;
$$;

revoke all on function public.get_public_member_study_stats(uuid) from public, anon;
grant execute on function public.get_public_member_study_stats(uuid) to authenticated;

commit;
