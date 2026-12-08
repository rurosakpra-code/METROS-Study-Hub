begin;

drop policy if exists "profile read own" on public.profiles;
create policy "profile read own" on public.profiles for select to authenticated
using (id=auth.uid() or public.is_current_user_admin());

create or replace view public.member_public_profiles with (security_invoker=false) as
select id,display_name,avatar_url,level,xp,equipped_items,
       coalesce(school,medical_school) as school,
       coalesce(clinical_interests,specialty_interest) as clinical_interests
from public.profiles
where role='member'
  and leaderboard_opt_in=true
  and exists(
    select 1 from public.profiles viewer
    where viewer.id=auth.uid() and viewer.role in ('member','admin')
  );
revoke all on public.member_public_profiles from public,anon;
grant select on public.member_public_profiles to authenticated;

create table if not exists public.shop_catalog_prices (
  item_id text primary key check (char_length(btrim(item_id)) between 1 and 80),
  price integer not null check (price>0),
  enabled boolean not null default true
);
alter table public.shop_catalog_prices enable row level security;
revoke all on public.shop_catalog_prices from public,anon,authenticated;

insert into public.shop_catalog_prices(item_id,price) values
('surgical-teal',50),
('clinical-sky',60),
('matcha-lounge',70),
('lavender-ward',80),
('warm-parchment',90),
('nordic-clinic',100),
('cardiology-crimson',150),
('neurology-violet',180),
('midnight-icu',200),
('emerald-pharmacy',220),
('sunset-rounds',230),
('coffee-library',250),
('cyberpunk-lab',300),
('bioluminescent-ocean',350),
('royal-pathology',400),
('obsidian-cyan',450),
('sakura-campus',500),
('aurora-night',600),
('holographic-dna',800),
('golden-stethoscope',1000),
('azure-neuro',120),
('cranberry-rounds',140),
('citrus-lab',160),
('arctic-blueprint',180),
('orchid-atrium',200),
('tidal-glass',240),
('peach-morning',260),
('lavender-dawn',280),
('lime-pulse',320),
('rose-gold-dusk',360),
('plum-and-gold',400),
('cobalt-tangerine',430),
('forest-orchid',460),
('rose-and-slate',500),
('teal-copper',540),
('celestial-theatre',650),
('bioluminescent-lab',700),
('marble-observatory',760),
('botanical-glasshouse',820),
('holo-atlas',900),
('winter-wonder-ward',580),
('spring-sakura-festival',620),
('new-year-fireworks',720),
('porcelain-observatory',110),
('pomegranate-ward',135),
('saffron-archive',155),
('glacier-ward',175),
('midnight-inkwell',195),
('cobalt-corridor',220),
('rosewater-rx',245),
('fern-and-folio',270),
('plum-suture',295),
('copper-circuit',320),
('alpine-mint',345),
('vermilion-studio',370),
('dawn-petri',380),
('opal-skyline',410),
('mango-monsoon',440),
('polar-flare',470),
('indigo-tide',500),
('copper-sunset',540),
('mosslight-canopy',580),
('stardust-violet',620),
('glacier-coral',660),
('desert-supermoon',700),
('neon-reef',750),
('cobalt-coral',390),
('rosewood-cyan',420),
('lemon-lilac',450),
('pine-berry',480),
('blue-hour-copper',510),
('tangerine-teal',550),
('lilac-citron',590),
('ruby-and-jade',630),
('ink-and-apricot',670),
('cloudberry-cobalt',710),
('mauve-and-mint',760),
('atlas-of-stars',780),
('prism-ward',820),
('hologram-greenhouse',860),
('quartz-cathedral',900),
('nebula-pharmacy',940),
('celestial-terracotta',980),
('aurora-vellum',1020),
('coral-constellation',1060),
('goldleaf-xray',1100),
('deepsea-levitation',1150),
('chromatic-anatomy',1200),
('navy-scrubs',50),
('surgical-teal-scrubs',75),
('burgundy-resident',180),
('night-scrubs',220),
('white-coat',100),
('embroidered-coat',400),
('chief-coat',700),
('littmann',200),
('loupes',350),
('head-mirror',150),
('otoscope',160),
('coffee-drip',90),
('dna-pin',300),
('brain-badge',180),
('heart-badge',180),
('cyber-visor',650),
('avatar-pediatrics',90),
('avatar-radiology',180),
('avatar-anatomy',300),
('avatar-emergency',220),
('skin-orchid-scrubs',240),
('skin-seaglass-coat',260),
('skin-coral-rounds',360),
('skin-gold-stitch',700),
('orbit-pin',320),
('leaf-stethoscope',210),
('prism-caduceus',620),
('ecg-frame',200),
('dna-frame',350),
('hex-frame',400),
('caduceus-frame',800),
('flame-frame',450),
('prism-frame',750),
('title-anatomy',100),
('title-pharmacology',180),
('title-night',220),
('title-chief',800),
('title-surgeon',400),
('title-cardio',450),
('title-code',250),
('orbit-frame',430),
('laurel-frame',780),
('circuit-frame',520),
('rose-window-frame',330),
('title-ward-rounder',140),
('title-anatomy-navigator',260),
('title-clinical-scholar',420),
('title-future-consultant',850),
('streak-shield',300),
('double-xp',200),
('hint-pass',75),
('pomodoro-chimes',180)
on conflict(item_id) do update
set price=excluded.price,enabled=true;

create or replace function public.buy_shop_item(p_item_id text)
returns integer
language plpgsql
security definer
set search_path=''
as $$
declare
  v_price integer;
  v_balance integer;
  v_unlocked jsonb;
  v_gems_enabled boolean;
begin
  if auth.uid() is null then raise exception 'Sign-in required'; end if;
  select price into v_price
  from public.shop_catalog_prices
  where item_id=p_item_id and enabled=true;
  if not found then raise exception 'Shop item is unavailable'; end if;

  select gems,unlocked_items,gems_enabled
  into v_balance,v_unlocked,v_gems_enabled
  from public.profiles
  where id=auth.uid()
  for update;
  if not found then raise exception 'Profile not found'; end if;
  if v_gems_enabled is not true then raise exception 'Gems are disabled'; end if;

  v_unlocked:=coalesce(v_unlocked,'[]'::jsonb);
  if v_unlocked @> pg_catalog.jsonb_build_array(p_item_id) then return v_balance; end if;
  if v_balance<v_price then raise exception 'Insufficient gems'; end if;

  perform pg_catalog.set_config('app.economy_authorized','true',true);
  update public.profiles
  set gems=gems-v_price,
      unlocked_items=v_unlocked || pg_catalog.jsonb_build_array(p_item_id)
  where id=auth.uid()
  returning gems into v_balance;
  return v_balance;
end;
$$;
revoke all on function public.buy_shop_item(text) from public,anon;
grant execute on function public.buy_shop_item(text) to authenticated;

create or replace function public.buy_shop_item(p_item_id text,p_price integer)
returns integer
language sql
security definer
set search_path=''
as $$ select public.buy_shop_item(p_item_id) $$;
revoke all on function public.buy_shop_item(text,integer) from public,anon;
grant execute on function public.buy_shop_item(text,integer) to authenticated;

create or replace function public.get_daily_question(p_question_date date)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_user_id uuid:=auth.uid();
  v_today date:=(pg_catalog.now() at time zone 'UTC')::date;
  v_question public.daily_questions%rowtype;
  v_response public.daily_question_responses%rowtype;
  v_correct_option text;
  v_explanation text;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if coalesce(public.current_profile_role(),'') not in ('member','admin') then
    raise exception 'Member access required';
  end if;
  if not exists(
    select 1 from public.feature_settings
    where key='daily_question' and enabled=true
  ) then raise exception 'Question of the Day is disabled'; end if;
  if p_question_date is distinct from v_today then
    raise exception 'Only today’s Question of the Day is available';
  end if;

  select * into v_question from public.daily_questions where question_date=v_today;
  if not found then return null; end if;

  select * into v_response
  from public.daily_question_responses
  where user_id=v_user_id and question_id=v_question.id;

  if found then
    select correct_option,explanation into v_correct_option,v_explanation
    from public.daily_question_keys where question_id=v_question.id;
    return pg_catalog.jsonb_build_object(
      'id',v_question.id,'question_date',v_question.question_date,'course',v_question.course,
      'question',v_question.question,'options',v_question.options,'answered',true,
      'selected_option',v_response.selected_option,'is_correct',v_response.is_correct,
      'correct_option',v_correct_option,'explanation',v_explanation
    );
  end if;

  return pg_catalog.jsonb_build_object(
    'id',v_question.id,'question_date',v_question.question_date,'course',v_question.course,
    'question',v_question.question,'options',v_question.options,'answered',false
  );
end;
$$;

create or replace function public.submit_daily_question_answer(p_question_date date,p_selected_option text)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_user_id uuid:=auth.uid();
  v_today date:=(pg_catalog.now() at time zone 'UTC')::date;
  v_question_id bigint;
  v_correct_option text;
  v_explanation text;
  v_response public.daily_question_responses%rowtype;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if coalesce(public.current_profile_role(),'') not in ('member','admin') then
    raise exception 'Member access required';
  end if;
  if not exists(
    select 1 from public.feature_settings
    where key='daily_question' and enabled=true
  ) then raise exception 'Question of the Day is disabled'; end if;
  if p_question_date is distinct from v_today then
    raise exception 'Only today’s Question of the Day can be answered';
  end if;
  if p_selected_option is null or p_selected_option not in ('A','B','C','D') then
    raise exception 'Choose one of the available answer options';
  end if;

  select id into v_question_id
  from public.daily_questions
  where question_date=v_today
  for update;
  if not found then raise exception 'No Question of the Day is scheduled for today'; end if;

  select correct_option,explanation into v_correct_option,v_explanation
  from public.daily_question_keys
  where question_id=v_question_id;
  if not found then raise exception 'The answer key is unavailable'; end if;

  insert into public.daily_question_responses(user_id,question_id,selected_option,is_correct)
  values(v_user_id,v_question_id,p_selected_option,p_selected_option=v_correct_option)
  on conflict(user_id,question_id) do nothing;

  select * into v_response
  from public.daily_question_responses
  where user_id=v_user_id and question_id=v_question_id;

  return pg_catalog.jsonb_build_object(
    'question_id',v_question_id,'selected_option',v_response.selected_option,
    'is_correct',v_response.is_correct,'correct_option',v_correct_option,'explanation',v_explanation
  );
end;
$$;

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
  if coalesce(public.current_profile_role(),'') not in ('member','admin') then
    raise exception 'Member access required';
  end if;
  if not exists(
    select 1 from public.feature_settings
    where key='daily_question' and enabled=true
  ) then raise exception 'Question of the Day is disabled'; end if;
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
revoke all on function public.get_daily_question(date) from public,anon;
grant execute on function public.get_daily_question(date) to authenticated;
revoke all on function public.submit_daily_question_answer(date,text) from public,anon;
grant execute on function public.submit_daily_question_answer(date,text) to authenticated;
revoke all on function public.claim_daily_question_popup(date) from public,anon;
grant execute on function public.claim_daily_question_popup(date) to authenticated;

commit;
