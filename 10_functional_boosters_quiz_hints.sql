begin;

create table if not exists public.user_boosters (
  user_id uuid not null references auth.users(id) on delete cascade,
  booster_id text not null check (booster_id in ('streak-shield','double-xp','hint-pass')),
  quantity integer not null default 0 check (quantity>=0),
  active_until timestamptz,
  updated_at timestamptz not null default now(),
  primary key(user_id,booster_id),
  check (booster_id='double-xp' or active_until is null)
);

alter table public.user_boosters enable row level security;
revoke all on public.user_boosters from public,anon,authenticated;
grant select on public.user_boosters to authenticated;
drop policy if exists "Users read own booster inventory" on public.user_boosters;
create policy "Users read own booster inventory" on public.user_boosters for select to authenticated
using (user_id=auth.uid() and public.current_profile_role() in ('member','admin'));

create table if not exists public.quiz_hints (
  quiz_id bigint primary key references public.quizzes(id) on delete cascade,
  hint text not null check (char_length(btrim(hint)) between 1 and 1000),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.quiz_hints enable row level security;
revoke all on public.quiz_hints from public,anon,authenticated;
grant select,insert,update,delete on public.quiz_hints to authenticated;
drop policy if exists "Admins manage quiz hints" on public.quiz_hints;
create policy "Admins manage quiz hints" on public.quiz_hints for all to authenticated
using (public.is_current_user_admin()) with check (public.is_current_user_admin());

create or replace function public.admin_list_quizzes()
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_quizzes jsonb;
begin
  if not public.is_current_user_admin() then raise exception 'Administrator access required'; end if;
  select coalesce(jsonb_agg(to_jsonb(q)||jsonb_build_object('hint',h.hint) order by q.created_at desc),'[]'::jsonb)
    into v_quizzes
  from public.quizzes q left join public.quiz_hints h on h.quiz_id=q.id;
  return v_quizzes;
end;
$$;
revoke all on function public.admin_list_quizzes() from public,anon;
grant execute on function public.admin_list_quizzes() to authenticated;

create or replace function public.admin_save_quiz_hint(p_quiz_id bigint,p_hint text)
returns void language plpgsql security definer set search_path=public
as $$
declare
  v_hint text:=btrim(coalesce(p_hint,''));
begin
  if not public.is_current_user_admin() then raise exception 'Administrator access required'; end if;
  if p_quiz_id is null or not exists(select 1 from public.quizzes where id=p_quiz_id) then
    raise exception 'Quiz not found';
  end if;
  if length(v_hint)>1000 then raise exception 'Hint must be 1000 characters or fewer'; end if;
  if v_hint='' then
    delete from public.quiz_hints where quiz_id=p_quiz_id;
    return;
  end if;
  insert into public.quiz_hints(quiz_id,hint,updated_by)
  values(p_quiz_id,v_hint,auth.uid())
  on conflict(quiz_id) do update
    set hint=excluded.hint,updated_by=excluded.updated_by,updated_at=now();
end;
$$;
revoke all on function public.admin_save_quiz_hint(bigint,text) from public,anon;
grant execute on function public.admin_save_quiz_hint(bigint,text) to authenticated;

create or replace function public.purchase_booster(p_booster_id text)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_role text;
  v_balance integer;
  v_enabled boolean;
  v_price integer;
  v_quantity integer;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  v_price:=case p_booster_id
    when 'streak-shield' then 300
    when 'double-xp' then 200
    when 'hint-pass' then 75
    else null
  end;
  if v_price is null then raise exception 'Unknown booster'; end if;
  select role,gems,gems_enabled into v_role,v_balance,v_enabled
  from public.profiles where id=v_user_id for update;
  if not found then raise exception 'Profile not found'; end if;
  if v_role not in ('member','admin') then raise exception 'Member access required'; end if;
  if v_enabled is not true then raise exception 'Gems are disabled for this account'; end if;
  if v_balance<v_price then raise exception 'Insufficient gems'; end if;

  insert into public.user_boosters as existing_booster(user_id,booster_id,quantity)
  values(v_user_id,p_booster_id,1)
  on conflict(user_id,booster_id) do update
    set quantity=existing_booster.quantity+1,updated_at=now()
  returning quantity into v_quantity;

  perform set_config('app.economy_authorized','true',true);
  update public.profiles set gems=gems-v_price where id=v_user_id returning gems into v_balance;
  return jsonb_build_object('booster_id',p_booster_id,'quantity',v_quantity,'gems',v_balance);
end;
$$;
revoke all on function public.purchase_booster(text) from public,anon;
grant execute on function public.purchase_booster(text) to authenticated;

create or replace function public.activate_booster(p_booster_id text)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_role text;
  v_quantity integer;
  v_active_until timestamptz;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if p_booster_id<>'double-xp' then raise exception 'This booster activates automatically when used'; end if;
  select role into v_role from public.profiles where id=v_user_id;
  if not found or v_role not in ('member','admin') then raise exception 'Member access required'; end if;

  select quantity,active_until into v_quantity,v_active_until
  from public.user_boosters where user_id=v_user_id and booster_id='double-xp' for update;
  if not found or v_quantity<1 then raise exception 'No Double XP token is available'; end if;
  if v_active_until>now() then raise exception 'Double XP is already active'; end if;

  update public.user_boosters
  set quantity=quantity-1,active_until=now()+interval '48 hours',updated_at=now()
  where user_id=v_user_id and booster_id='double-xp'
  returning quantity,active_until into v_quantity,v_active_until;
  return jsonb_build_object('quantity',v_quantity,'active_until',v_active_until);
end;
$$;
revoke all on function public.activate_booster(text) from public,anon;
grant execute on function public.activate_booster(text) to authenticated;

create or replace function public.list_hintable_quizzes()
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_role text;
  v_level integer;
  v_quizzes jsonb;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  select role,level into v_role,v_level from public.profiles where id=v_user_id;
  if not found or v_role not in ('member','admin') then raise exception 'Member access required'; end if;

  select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'title',q.title) order by q.course,q.title),'[]'::jsonb)
    into v_quizzes
  from public.quizzes q
  join public.quiz_hints h on h.quiz_id=q.id
  where q.is_published=true
    and exists(select 1 from public.feature_settings where key='quizzes' and enabled=true)
    and (not q.is_mock_exam or q.scheduled_at is null or q.scheduled_at<=now())
    and exists(select 1 from public.user_unlocked_quizzes u where u.user_id=v_user_id and u.quiz_id=q.id)
    and (
      exists(select 1 from public.quiz_attempts a where a.user_id=v_user_id and (
        a.quiz_id=q.id or (a.quiz_id is null and a.course=q.course and lower(btrim(a.quiz_title))=lower(btrim(q.title))
      )))
      or v_level>=coalesce(q.required_level,1)
    )
    and (
      exists(select 1 from public.quiz_attempts a where a.user_id=v_user_id and (
        a.quiz_id=q.id or (a.quiz_id is null and a.course=q.course and lower(btrim(a.quiz_title))=lower(btrim(q.title))
      )))
      or q.prerequisite_quiz_id is null or exists(
        select 1
        from public.quiz_attempts a
        join public.quizzes prerequisite on prerequisite.id=q.prerequisite_quiz_id
        where a.user_id=v_user_id
          and (a.quiz_id=q.prerequisite_quiz_id or (
            a.quiz_id is null and a.course=prerequisite.course
            and lower(btrim(a.quiz_title))=lower(btrim(prerequisite.title))
          ))
      )
    );
  return v_quizzes;
end;
$$;
revoke all on function public.list_hintable_quizzes() from public,anon;
grant execute on function public.list_hintable_quizzes() to authenticated;

create or replace function public.redeem_quiz_hint(p_quiz_id bigint)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_role text;
  v_hint text;
  v_quantity integer;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  select role into v_role from public.profiles where id=v_user_id;
  if not found or v_role not in ('member','admin') then raise exception 'Member access required'; end if;
  perform public.get_quiz_url(p_quiz_id);
  select hint into v_hint from public.quiz_hints where quiz_id=p_quiz_id;
  if not found then raise exception 'No admin-authored hint is available for this quiz'; end if;

  select quantity into v_quantity
  from public.user_boosters where user_id=v_user_id and booster_id='hint-pass' for update;
  if not found or v_quantity<1 then raise exception 'No Quiz Hint Pass is available'; end if;
  update public.user_boosters
  set quantity=quantity-1,updated_at=now()
  where user_id=v_user_id and booster_id='hint-pass'
  returning quantity into v_quantity;
  return jsonb_build_object('hint',v_hint,'remaining',v_quantity);
end;
$$;
revoke all on function public.redeem_quiz_hint(bigint) from public,anon;
grant execute on function public.redeem_quiz_hint(bigint) to authenticated;

drop function if exists public.record_daily_study_streak(text);
create function public.record_daily_study_streak(p_time_zone text default 'UTC')
returns table(current_streak integer,longest_streak integer,last_active_date date,should_show boolean,streak_reset boolean,freeze_used boolean)
language plpgsql security definer set search_path=public
as $$
declare
  current_user_id uuid:=auth.uid();
  v_role text;
  v_time_zone text:=coalesce(nullif(p_time_zone,''),'UTC');
  v_today date;
  v_current integer;
  v_longest integer;
  v_last_active date;
  v_reset boolean:=false;
  v_freeze_used boolean:=false;
  v_freeze_quantity integer:=0;
begin
  if current_user_id is null then raise exception 'Sign-in required'; end if;
  select role into v_role from public.profiles where id=current_user_id for update;
  if not found or v_role not in ('member','admin') then
    raise exception 'Study streaks are available to members only';
  end if;
  if not exists(select 1 from pg_catalog.pg_timezone_names where name=v_time_zone) then
    raise exception 'Invalid time zone';
  end if;
  v_today:=timezone(v_time_zone,now())::date;
  perform pg_advisory_xact_lock(hashtext(current_user_id::text));

  select streak.current_streak,streak.longest_streak,streak.last_active_date
    into v_current,v_longest,v_last_active
  from public.user_study_streaks streak where streak.user_id=current_user_id for update;

  if found and v_last_active=v_today then
    return query select v_current,v_longest,v_last_active,false,false,false;
    return;
  end if;

  if not found then
    v_current:=1;
    v_longest:=1;
  elsif v_last_active=v_today-1 then
    v_current:=v_current+1;
    v_longest:=greatest(v_longest,v_current);
  elsif v_last_active=v_today-2 then
    select quantity into v_freeze_quantity
    from public.user_boosters
    where user_id=current_user_id and booster_id='streak-shield';
    if coalesce(v_freeze_quantity,0)>0 then
      v_current:=v_current+1;
      v_longest:=greatest(v_longest,v_current);
      v_freeze_used:=true;
    else
      v_reset:=v_current>0;
      v_current:=1;
      v_longest:=greatest(v_longest,v_current);
    end if;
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
  if v_freeze_used then
    update public.user_boosters
    set quantity=quantity-1,updated_at=now()
    where user_id=current_user_id and booster_id='streak-shield' and quantity>0;
    if not found then raise exception 'Streak Freeze is no longer available'; end if;
  end if;
  return query select v_current,v_longest,v_today,true,v_reset,v_freeze_used;
end;
$$;
revoke all on function public.record_daily_study_streak(text) from public;
grant execute on function public.record_daily_study_streak(text) to authenticated;

drop function if exists public.restore_streak(integer);
create or replace function public.restore_streak(p_cost integer default 50,p_time_zone text default 'UTC')
returns integer language plpgsql security definer set search_path=public
as $$
declare
  v_user_id uuid:=auth.uid();
  v_role text;
  v_streak integer;
  v_time_zone text:=coalesce(nullif(p_time_zone,''),'UTC');
  v_today date;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if p_cost is distinct from 50 then raise exception 'Streak restoration costs 50 Gems'; end if;
  if not exists(select 1 from pg_catalog.pg_timezone_names where name=v_time_zone) then
    raise exception 'Invalid time zone';
  end if;
  select role,previous_streak_before_loss into v_role,v_streak
  from public.profiles where id=v_user_id for update;
  if not found or v_role not in ('member','admin') then raise exception 'Member access required'; end if;
  if v_streak is null or v_streak<=0 then raise exception 'No streak available to restore'; end if;

  perform public.spend_gems(50);
  v_today:=timezone(v_time_zone,now())::date;
  insert into public.user_study_streaks as existing_streak(user_id,current_streak,longest_streak,last_active_date)
  values(v_user_id,v_streak,v_streak,v_today)
  on conflict(user_id) do update set
    current_streak=excluded.current_streak,
    longest_streak=greatest(existing_streak.longest_streak,excluded.longest_streak),
    last_active_date=excluded.last_active_date;
  update public.profiles set
    streak_count=v_streak,last_study_date=now(),previous_streak_before_loss=0
  where id=v_user_id;
  return v_streak;
end;
$$;
revoke all on function public.restore_streak(integer,text) from public;
grant execute on function public.restore_streak(integer,text) to authenticated;

create or replace function public.refresh_daily_achievement_progress(p_user_id uuid)
returns integer language plpgsql security definer set search_path=public
as $$
declare
  v_day date := (now() at time zone 'utc')::date;
  v_template_count integer;
  v_day_offset integer;
  v_awarded integer := 0;
  v_multiplier integer := 1;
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
  left join public.user_daily_activity a on a.user_id=p_user_id and a.activity_date=v_day
  where d.user_id=p_user_id and d.achievement_date=v_day and d.template_id=t.id;

  select coalesce(sum(t.xp_reward),0)::integer into v_awarded
  from public.user_daily_achievements d
  join public.daily_achievement_templates t on t.id=d.template_id
  where d.user_id=p_user_id and d.achievement_date=v_day and d.progress>=t.target and not d.reward_awarded;

  if v_awarded>0 then
    select case when exists(
      select 1 from public.user_boosters
      where user_id=p_user_id and booster_id='double-xp' and active_until>now()
    ) then 2 else 1 end into v_multiplier;
    v_awarded:=v_awarded*v_multiplier;
    update public.user_daily_achievements d
    set reward_awarded=true,reward_awarded_at=now()
    from public.daily_achievement_templates t
    where d.user_id=p_user_id and d.achievement_date=v_day and d.template_id=t.id
      and d.progress>=t.target and not d.reward_awarded;

    perform set_config('app.economy_authorized','true',true);
    update public.profiles
    set xp=greatest(0,coalesce(xp,0))+v_awarded,
        level=public.level_for_xp(greatest(0,coalesce(xp,0))+v_awarded)
    where id=p_user_id;
  end if;
  return v_awarded;
end;
$$;
revoke all on function public.refresh_daily_achievement_progress(uuid) from public,anon,authenticated;

drop function if exists public.claim_achievement(uuid);
create function public.claim_achievement(p_achievement_id uuid)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare
  v_reward integer;
  v_xp_reward integer;
  v_multiplier integer:=1;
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

  select case when exists(
    select 1 from public.user_boosters
    where user_id=v_user_id and booster_id='double-xp' and active_until>now()
  ) then 2 else 1 end into v_multiplier;
  v_xp_reward:=v_reward*v_multiplier;

  perform set_config('app.economy_authorized','true',true);
  update public.user_achievements set claimed=true,xp_credited=true
  where user_id=v_user_id and achievement_id=p_achievement_id;

  update public.profiles
  set gems=gems+v_reward,
      xp=greatest(0,coalesce(xp,0))+v_xp_reward,
      level=public.level_for_xp(greatest(0,coalesce(xp,0))+v_xp_reward)
  where id=v_user_id;

  insert into public.user_daily_activity as daily(user_id,activity_date,xp_earned)
  values(v_user_id,v_day,v_xp_reward)
  on conflict(user_id,activity_date) do update
    set xp_earned=daily.xp_earned+v_xp_reward;
  v_daily_awarded:=public.refresh_daily_achievement_progress(v_user_id);

  select gems,xp,level into v_gems,v_xp,v_level from public.profiles where id=v_user_id;
  return jsonb_build_object(
    'gems',v_gems,'xp',v_xp,'level',v_level,
    'gems_awarded',v_reward,'xp_awarded',v_xp_reward,
    'daily_xp_awarded',v_daily_awarded
  );
end;
$$;
revoke all on function public.claim_achievement(uuid) from public;
grant execute on function public.claim_achievement(uuid) to authenticated;

commit;
