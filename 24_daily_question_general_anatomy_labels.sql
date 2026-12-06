begin;

alter table public.daily_question_bank
  drop constraint if exists daily_question_bank_course_check;
alter table public.daily_question_bank
  drop constraint if exists daily_question_bank_topic_course_check;
update public.daily_question_bank
set course='General Anatomy',
    topic=case when topic='General Anatomy' then 'Gross Anatomy' else topic end
where course='Gross Anatomy';
alter table public.daily_question_bank
  alter column topic set default 'Gross Anatomy';
alter table public.daily_question_bank
  add constraint daily_question_bank_course_check
  check (course in ('General Anatomy','Biochemistry','Physiology'));
alter table public.daily_question_bank
  add constraint daily_question_bank_topic_course_check check (
    (course='General Anatomy' and topic in ('Gross Anatomy','Embryology','Histology'))
    or (course in ('Biochemistry','Physiology') and topic=course)
  );

alter table public.daily_questions
  drop constraint if exists daily_questions_course_check;
update public.daily_questions
set course='General Anatomy',
    topic=case
      when course='Gross Anatomy' and (topic is null or topic='General Anatomy') then 'Gross Anatomy'
      when course in ('Embryology','Histology') and (topic is null or topic=course) then course
      else coalesce(topic,course)
    end
where course in ('Gross Anatomy','Embryology','Histology');
alter table public.daily_questions
  add constraint daily_questions_course_check
  check (course in ('Biochemistry','Physiology','General Anatomy'));

create or replace function public.admin_save_daily_question(
  p_question_date date,
  p_course text,
  p_question text,
  p_options jsonb,
  p_correct_option text,
  p_explanation text
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_question_id bigint;
  v_option text;
  v_today date:=(pg_catalog.now() at time zone 'UTC')::date;
begin
  if not public.is_current_user_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_question_date is null or p_question_date<v_today then
    raise exception 'Questions can only be scheduled for today or a future date';
  end if;
  if p_course is null or p_course not in ('Biochemistry','Physiology','General Anatomy') then
    raise exception 'Choose Biochemistry, Physiology or General Anatomy';
  end if;
  if char_length(btrim(coalesce(p_question,''))) not between 1 and 1000 then
    raise exception 'Question text must be between 1 and 1000 characters';
  end if;
  if p_options is null or jsonb_typeof(p_options)<>'object'
     or not p_options ?& array['A','B','C','D']
     or (p_options - array['A','B','C','D'])<>'{}'::jsonb then
    raise exception 'Provide exactly four answer options labelled A, B, C and D';
  end if;
  foreach v_option in array array['A','B','C','D']
  loop
    if jsonb_typeof(p_options->v_option)<>'string'
       or char_length(btrim(p_options->>v_option)) not between 1 and 300 then
      raise exception 'Each answer option must be between 1 and 300 characters';
    end if;
  end loop;
  if p_correct_option is null or p_correct_option not in ('A','B','C','D') then
    raise exception 'Choose the correct answer option';
  end if;
  if char_length(coalesce(p_explanation,''))>1500 then
    raise exception 'Explanation must be 1500 characters or fewer';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_question_date::text));
  select id into v_question_id
  from public.daily_questions
  where question_date=p_question_date
  for update;
  if v_question_id is not null and exists(
    select 1 from public.daily_question_responses where question_id=v_question_id
  ) then
    raise exception 'This question already has student responses and cannot be changed';
  end if;

  insert into public.daily_questions as existing_question(question_date,course,topic,question,options,updated_at)
  values(
    p_question_date,p_course,
    case when p_course='General Anatomy' then 'Gross Anatomy' else p_course end,
    btrim(p_question),p_options,pg_catalog.now()
  )
  on conflict(question_date) do update
    set course=excluded.course,
        topic=case
          when excluded.course='General Anatomy'
            and existing_question.topic in ('Embryology','Histology')
          then existing_question.topic
          else excluded.topic
        end,
        question=excluded.question,options=excluded.options,updated_at=pg_catalog.now()
  returning id into v_question_id;

  insert into public.daily_question_keys(question_id,correct_option,explanation,updated_at)
  values(v_question_id,p_correct_option,coalesce(p_explanation,''),pg_catalog.now())
  on conflict(question_id) do update
    set correct_option=excluded.correct_option,explanation=excluded.explanation,updated_at=pg_catalog.now();

  return jsonb_build_object('id',v_question_id,'question_date',p_question_date);
end;
$$;

create or replace function public.admin_save_daily_question_bank(
  p_question_id bigint,
  p_course text,
  p_topic text,
  p_question text,
  p_options jsonb,
  p_correct_option text,
  p_explanation text,
  p_enabled boolean
)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_question_id bigint;
  v_option text;
begin
  if not public.is_current_user_admin() then raise exception 'Administrator access required'; end if;
  if p_course is null or p_course not in ('General Anatomy','Biochemistry','Physiology') then
    raise exception 'Choose General Anatomy, Biochemistry or Physiology';
  end if;
  if p_topic is null or not (
    (p_course='General Anatomy' and p_topic in ('Gross Anatomy','Embryology','Histology'))
    or (p_course in ('Biochemistry','Physiology') and p_topic=p_course)
  ) then raise exception 'Choose a valid topic for the selected course'; end if;
  if char_length(btrim(coalesce(p_question,''))) not between 1 and 1000 then
    raise exception 'Question text must be between 1 and 1000 characters';
  end if;
  if p_options is null or jsonb_typeof(p_options)<>'object'
     or not p_options ?& array['A','B','C','D']
     or (p_options - array['A','B','C','D'])<>'{}'::jsonb then
    raise exception 'Provide exactly four answer options labelled A, B, C and D';
  end if;
  foreach v_option in array array['A','B','C','D']
  loop
    if jsonb_typeof(p_options->v_option)<>'string'
       or char_length(btrim(p_options->>v_option)) not between 1 and 300 then
      raise exception 'Each answer option must be between 1 and 300 characters';
    end if;
  end loop;
  if p_correct_option is null or p_correct_option not in ('A','B','C','D') then
    raise exception 'Choose the correct answer option';
  end if;
  if char_length(coalesce(p_explanation,''))>1500 then
    raise exception 'Explanation must be 1500 characters or fewer';
  end if;
  if p_question_id is null then
    insert into public.daily_question_bank(course,topic,question,options,correct_option,explanation,enabled,updated_at)
    values(p_course,p_topic,btrim(p_question),p_options,p_correct_option,coalesce(p_explanation,''),coalesce(p_enabled,true),pg_catalog.now())
    returning id into v_question_id;
  else
    update public.daily_question_bank
    set course=p_course,topic=p_topic,question=btrim(p_question),options=p_options,
        correct_option=p_correct_option,explanation=coalesce(p_explanation,''),
        enabled=coalesce(p_enabled,true),updated_at=pg_catalog.now()
    where id=p_question_id
    returning id into v_question_id;
    if not found then raise exception 'Question bank entry not found'; end if;
  end if;
  return jsonb_build_object('id',v_question_id);
end;
$$;

revoke all on function public.admin_save_daily_question(date,text,text,jsonb,text,text) from public,anon;
grant execute on function public.admin_save_daily_question(date,text,text,jsonb,text,text) to authenticated;
revoke all on function public.admin_save_daily_question_bank(bigint,text,text,text,jsonb,text,text,boolean) from public,anon;
grant execute on function public.admin_save_daily_question_bank(bigint,text,text,text,jsonb,text,text,boolean) to authenticated;

commit;
