begin;

create or replace function public.get_achievement_progress()
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  current_user_id uuid:=auth.uid();
  progress_items jsonb;
begin
  if current_user_id is null then raise exception 'Sign-in required'; end if;
  if not exists(
    select 1 from public.profiles
    where id=current_user_id and role in ('member','admin')
  ) then raise exception 'Member access required'; end if;

  with attempt_stats as (
    select count(*) as quiz_count,count(distinct course) as course_count,
           max(100.0*score/total_marks) as best_score,
           avg(100.0*score/total_marks) as average_score
    from public.quiz_attempts
    where user_id=current_user_id and total_marks>0
  ), weekly_rankings as (
    select user_id,rank() over(order by avg(100.0*q.score/q.total_marks) desc) as place,
           count(*) over() as competitors
    from public.quiz_attempts q
    join public.profiles p on p.id=q.user_id
    where p.leaderboard_opt_in=true and p.role='member'
      and q.is_verified=true and q.total_marks>0
      and q.created_at>=now()-interval '7 days'
      and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true)
    group by user_id
  ), quiz_rankings as (
    select lower(trim(q.quiz_title)) as scope,user_id,
           rank() over(partition by lower(trim(q.quiz_title)) order by max(100.0*q.score/q.total_marks) desc) as place,
           count(*) over(partition by lower(trim(q.quiz_title))) as competitors
    from public.quiz_attempts q
    join public.profiles p on p.id=q.user_id
    where p.leaderboard_opt_in=true and p.role='member'
      and q.is_verified=true and q.total_marks>0
      and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true)
    group by lower(trim(q.quiz_title)),user_id
  ), course_rankings as (
    select lower(trim(q.course)) as scope,user_id,
           rank() over(partition by lower(trim(q.course)) order by avg(100.0*q.score/q.total_marks) desc) as place,
           count(*) over(partition by lower(trim(q.course))) as competitors
    from public.quiz_attempts q
    join public.profiles p on p.id=q.user_id
    where p.leaderboard_opt_in=true and p.role='member'
      and q.is_verified=true and q.total_marks>0
      and exists(select 1 from public.feature_settings where key='leaderboards' and enabled=true)
    group by lower(trim(q.course)),user_id
  ), progress_data as (
    select a.id,a.gem_reward,a.title,
      greatest(1,a.requirement_value) as target,
      case
        when a.requirement_type='quizzes_completed' then coalesce(s.quiz_count,0)
        when a.requirement_type='courses_completed' then coalesce(s.course_count,0)
        when a.requirement_type='streak_days' then coalesce(p.streak_count,0)
        when a.requirement_type='score_threshold' then coalesce(s.best_score,0)
        when a.requirement_type='average_threshold' then coalesce(s.average_score,0)
        when a.requirement_type='study_sessions' then coalesce(stats.focus_sessions,0)
        when a.requirement_type='flashcards_reviewed' then coalesce(stats.flashcards_reviewed,0)
        when a.requirement_type='xp_threshold' then coalesce(p.xp,0)
        when a.requirement_type='weekly_top_scorer' then
          case when wr.place=1 and wr.competitors>=3 then 1
               when wr.place>1 and wr.competitors>=3 then 1.0/wr.place else 0 end
        when a.requirement_type='quiz_podium' then
          case when qr.place is not null and qr.competitors>=3
                 then a.requirement_value::numeric/(abs(qr.place-a.requirement_value)+1)
               else 0 end
        when a.requirement_type='course_podium' then
          case when cr.place is not null and cr.competitors>=3
                 then a.requirement_value::numeric/(abs(cr.place-a.requirement_value)+1)
               else 0 end
        else 0
      end as progress,
      case
        when a.requirement_type='weekly_top_scorer' then
          case when not coalesce(p.leaderboard_opt_in,false) then 'Turn on verified leaderboard participation'
               when coalesce(wr.competitors,0)<3 then 'Needs 3 opted-in verified competitors'
               when wr.place is null then 'No verified scores in the last 7 days'
               else 'Current rank #'||wr.place::text||' · target #1' end
        when a.requirement_type='quiz_podium' then
          case when coalesce(qr.competitors,0)<3 then 'Needs 3 opted-in verified competitors'
               when qr.place is null then 'No verified result for this quiz yet'
               else 'Current rank #'||qr.place::text||' · target rank #'||a.requirement_value::text end
        when a.requirement_type='course_podium' then
          case when coalesce(cr.competitors,0)<3 then 'Needs 3 opted-in verified competitors'
               when cr.place is null then 'No verified result in this course yet'
               else 'Current rank #'||cr.place::text||' · target rank #'||a.requirement_value::text end
        else null
      end as detail
    from public.achievements a
    cross join attempt_stats s
    left join public.profiles p on p.id=current_user_id
    left join public.user_achievement_stats stats on stats.user_id=current_user_id
    left join weekly_rankings wr on wr.user_id=current_user_id
    left join quiz_rankings qr on qr.user_id=current_user_id
      and qr.scope=lower(trim(a.requirement_scope))
    left join course_rankings cr on cr.user_id=current_user_id
      and cr.scope=lower(trim(a.requirement_scope))
    where not exists(
      select 1 from public.user_achievements ua
      where ua.user_id=current_user_id and ua.achievement_id=a.id
    )
  )
  select coalesce(jsonb_agg(jsonb_build_object(
    'achievement_id',id,'progress',progress,'target',target,'detail',detail
  ) order by gem_reward,title),'[]'::jsonb)
  into progress_items
  from progress_data;

  return progress_items;
end;
$$;

revoke all on function public.get_achievement_progress() from public,anon;
grant execute on function public.get_achievement_progress() to authenticated;

commit;
