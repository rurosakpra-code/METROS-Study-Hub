begin;

alter table public.daily_question_bank
  add column if not exists topic text;
update public.daily_question_bank
set topic=case
  when course='Gross Anatomy' then 'General Anatomy'
  when course='General Anatomy' then 'Gross Anatomy'
  else course
end
where topic is null;
alter table public.daily_question_bank
  alter column topic set default 'General Anatomy',
  alter column topic set not null;
alter table public.daily_question_bank
  drop constraint if exists daily_question_bank_topic_course_check;
alter table public.daily_question_bank
  add constraint daily_question_bank_topic_course_check check (
    (course='Gross Anatomy' and topic in ('General Anatomy','Embryology','Histology'))
    or (course='General Anatomy' and topic in ('Gross Anatomy','Embryology','Histology'))
    or (course in ('Biochemistry','Physiology') and topic=course)
  );

alter table public.daily_questions add column if not exists topic text;
update public.daily_questions
set topic=case when course='Gross Anatomy' then 'General Anatomy' else course end
where topic is null;

insert into public.daily_question_bank(course,topic,question,options,correct_option,explanation)
select mapped.course,v.topic,v.question,
  jsonb_build_object('A',v.option_a,'B',v.option_b,'C',v.option_c,'D',v.option_d),
  v.correct_option,v.explanation
from (values
  ('Gross Anatomy','Embryology','During which weeks does the embryonic period of organ formation primarily occur?','Weeks 1–2','Weeks 3–8','Weeks 9–12','Weeks 13–20','B','The embryonic period, when most major organs form, spans approximately weeks 3 through 8 after fertilization.'),
  ('Gross Anatomy','Embryology','Gastrulation establishes which major embryonic structure?','The bilaminar disc','The trilaminar germ disc','The neural tube','The primitive heart tube','B','Gastrulation in week 3 produces ectoderm, mesoderm and endoderm in the trilaminar disc.'),
  ('Gross Anatomy','Embryology','The primitive streak first appears in which embryonic week?','Week 1','Week 2','Week 3','Week 5','C','The primitive streak forms at the beginning of week 3 and initiates gastrulation.'),
  ('Gross Anatomy','Embryology','The notochord most directly induces formation of the:','Neural plate','Limb buds','Yolk sac','Placental villi','A','Signals from the notochord induce the overlying ectoderm to form the neural plate.'),
  ('Gross Anatomy','Embryology','Which adult structure is derived from neural crest cells?','Dorsal root ganglia','Anterior pituitary','Adrenal cortex','Notochord nucleus pulposus','A','Neural crest forms much of the peripheral nervous system, including dorsal root ganglia.'),
  ('Gross Anatomy','Embryology','The fetal part of the placenta is derived mainly from the:','Decidua basalis','Chorion frondosum','Amnion','Yolk sac','B','The chorion frondosum forms the fetal component of the placenta; the decidua basalis is maternal.'),
  ('Gross Anatomy','Embryology','In fetal circulation, the foramen ovale directs blood from the:','Left atrium to right atrium','Right atrium to left atrium','Pulmonary artery to aorta','Aorta to umbilical vein','B','The foramen ovale shunts blood from the right atrium into the left atrium, bypassing the fetal lungs.'),
  ('Gross Anatomy','Embryology','The ductus arteriosus connects the:','Pulmonary trunk to descending aorta','Right atrium to left atrium','Umbilical vein to inferior vena cava','Aorta to pulmonary veins','A','The ductus arteriosus diverts blood from the pulmonary trunk to the aorta before birth.'),
  ('Gross Anatomy','Embryology','Persistence of the vitelline duct can produce which congenital remnant?','Meckel diverticulum','Urachal cyst','Branchial cyst','Omphalocele','A','A persistent vitelline duct may remain as Meckel diverticulum on the ileum.'),
  ('Gross Anatomy','Embryology','The urachus is the remnant of the embryonic:','Allantois','Vitelline artery','Ductus venosus','Cloacal membrane','A','The allantois becomes the urachus, which normally obliterates to form the median umbilical ligament.'),
  ('Gross Anatomy','Embryology','The paramesonephric ducts normally form the uterine tubes and:','Uterus and upper vagina','Epididymis and vas deferens','Prostate and seminal vesicles','Urinary bladder trigone only','A','The paramesonephric (Müllerian) ducts form the uterine tubes, uterus, cervix and upper vagina.'),
  ('Gross Anatomy','Embryology','In a typical male embryo, the mesonephric ducts contribute to the:','Uterine tubes','Epididymis and ductus deferens','Ovarian follicles','Lower vagina','B','Testosterone supports mesonephric (Wolffian) duct development into structures including the epididymis and ductus deferens.'),
  ('Gross Anatomy','Embryology','The three primary germ layers are established during:','Neurulation','Gastrulation','Implantation','Fertilization','B','Gastrulation reorganizes the epiblast into ectoderm, mesoderm and endoderm.'),
  ('Gross Anatomy','Embryology','The embryo is generally most sensitive to major structural teratogens during:','The first two weeks after fertilization only','Weeks 3–8 after fertilization','The final two weeks before birth','The entire fetal period equally','B','Organogenesis in weeks 3–8 is a particularly sensitive period for major structural abnormalities.'),
  ('Gross Anatomy','Embryology','Which embryonic cell population contributes to the conotruncal septum of the heart?','Neural crest cells','Surface ectoderm','Intermediate mesoderm','Primordial germ cells','A','Cardiac neural crest cells migrate into the outflow tract and contribute to conotruncal septation.'),
  ('Gross Anatomy','Histology','Which epithelium normally lines pulmonary alveoli to support gas exchange?','Simple squamous epithelium','Stratified squamous epithelium','Transitional epithelium','Pseudostratified ciliated columnar epithelium','A','Type I pneumocytes form a thin simple squamous lining suited to alveolar gas exchange.'),
  ('Gross Anatomy','Histology','Which organelle-rich structures are characteristic of type II pneumocytes?','Lamellar bodies','Zymogen granules','Weibel–Palade bodies','Melanosomes','A','Type II pneumocytes store surfactant in lamellar bodies before secretion.'),
  ('Gross Anatomy','Histology','In a liver lobule, hepatocyte plates are separated by:','Sinusoids','Lymphatic follicles','Haversian canals','Serous acini','A','Liver sinusoids run between plates of hepatocytes and carry mixed portal and arterial blood.'),
  ('Gross Anatomy','Histology','Which feature is prominent in proximal convoluted tubule cells?','Brush border of microvilli','Motile cilia','Keratinized surface','Numerous goblet cells','A','A dense apical brush border increases surface area for proximal tubular reabsorption.'),
  ('Gross Anatomy','Histology','The colloid within thyroid follicles is rich in:','Thyroglobulin','Insulin','Hemoglobin','Bile salts','A','Thyroid follicular cells store thyroglobulin, the protein precursor for thyroid hormones, in the follicular colloid.'),
  ('Gross Anatomy','Histology','Goblet cells primarily secrete:','Mucins that form mucus','Hydrochloric acid','Surfactant','Collagen type II','A','Goblet cells are unicellular glands that release mucins, which hydrate to form mucus.'),
  ('Gross Anatomy','Histology','Which cell type forms most of the epidermis?','Keratinocyte','Melanocyte','Langerhans cell','Merkel cell','A','Keratinocytes are the predominant cells of the epidermis and produce keratin.'),
  ('Gross Anatomy','Histology','Osteoclasts are best described as:','Multinucleated bone-resorbing cells','Single-nucleus bone-forming cells','Cartilage-producing fibroblasts','Mature osteocytes in lacunae','A','Osteoclasts are multinucleated cells of monocyte/macrophage lineage that resorb bone.'),
  ('Gross Anatomy','Histology','Chondrocytes in hyaline cartilage are found within:','Lacunae','Sinusoids','Haversian canals','Glomeruli','A','Cartilage chondrocytes sit in lacunae within the extracellular matrix.'),
  ('Gross Anatomy','Histology','Which location normally contains elastic cartilage?','Epiglottis','Articular surface of the femur','Intervertebral disc annulus','Costal cartilage','A','The epiglottis contains elastic cartilage, which provides flexibility and recoil.'),
  ('Gross Anatomy','Histology','The esophagus is normally lined by:','Nonkeratinized stratified squamous epithelium','Simple columnar epithelium','Simple cuboidal epithelium','Pseudostratified transitional epithelium','A','Nonkeratinized stratified squamous epithelium protects the esophagus from abrasion.'),
  ('Gross Anatomy','Histology','Gastric parietal cells secrete hydrochloric acid and:','Intrinsic factor','Pepsinogen','Gastrin','Mucus only','A','Parietal cells secrete hydrochloric acid and intrinsic factor, which is needed for vitamin B12 absorption.'),
  ('Gross Anatomy','Histology','Chief cells of the stomach primarily release:','Pepsinogen','Intrinsic factor','Secretin','Bile','A','Chief cells secrete pepsinogen, which is activated to pepsin in the acidic stomach.'),
  ('Gross Anatomy','Histology','The exocrine pancreas is organized mainly into:','Serous acini','Mucous tubules','Thyroid follicles','Hepatic plates','A','Serous acinar cells produce digestive enzymes; endocrine islets are scattered among the acini.'),
  ('Gross Anatomy','Histology','A typical skeletal muscle fiber has:','Multiple peripheral nuclei and striations','One central nucleus and intercalated discs','No visible contractile organization','Branching cells joined by gap junctions','A','Skeletal muscle fibers are long, striated, multinucleated cells with nuclei near the periphery.')
) as v(course,topic,question,option_a,option_b,option_c,option_d,correct_option,explanation)
cross join lateral (
  select case
    when exists(
      select 1
      from pg_catalog.pg_constraint c
      where c.conrelid='public.daily_question_bank'::regclass
        and c.conname='daily_question_bank_course_check'
        and pg_catalog.pg_get_constraintdef(c.oid) like '%General Anatomy%'
        and pg_catalog.pg_get_constraintdef(c.oid) not like '%Gross Anatomy%'
    ) and v.course='Gross Anatomy' then 'General Anatomy'
    else v.course
  end as course
) mapped
where not exists(
  select 1 from public.daily_question_bank b
  where lower(btrim(b.question))=lower(btrim(v.question))
);

drop function if exists public.admin_save_daily_question_bank(bigint,text,text,text,jsonb,text,text,boolean);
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
  if p_course is null or p_course not in ('Gross Anatomy','General Anatomy','Biochemistry','Physiology') then
    raise exception 'Choose General Anatomy, Biochemistry or Physiology';
  end if;
  if not (
    (p_course in ('Gross Anatomy','General Anatomy') and p_topic in ('General Anatomy','Gross Anatomy','Embryology','Histology'))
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

create or replace function public.admin_list_daily_question_bank()
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_result jsonb;
begin
  if not public.is_current_user_admin() then raise exception 'Administrator access required'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'course',course,'topic',topic,'question',question,'options',options,
    'correct_option',correct_option,'explanation',explanation,'enabled',enabled
  ) order by course,topic,id),'[]'::jsonb)
  into v_result
  from public.daily_question_bank;
  return v_result;
end;
$$;

create or replace function public.admin_list_daily_questions()
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  v_result jsonb;
begin
  if not public.is_current_user_admin() then raise exception 'Administrator access required'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',q.id,'question_date',q.question_date,'course',q.course,'topic',coalesce(q.topic,q.course),
    'question',q.question,'options',q.options,'correct_option',k.correct_option,
    'explanation',k.explanation,'source_bank_id',q.source_bank_id,
    'response_count',(select count(*) from public.daily_question_responses r where r.question_id=q.id)
  ) order by q.question_date desc),'[]'::jsonb)
  into v_result
  from public.daily_questions q
  join public.daily_question_keys k on k.question_id=q.id;
  return v_result;
end;
$$;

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
  v_bank_question public.daily_question_bank%rowtype;
  v_response public.daily_question_responses%rowtype;
  v_correct_option text;
  v_explanation text;
begin
  if v_user_id is null then raise exception 'Sign-in required'; end if;
  if p_question_date is distinct from v_today then
    raise exception 'Only today’s Question of the Day is available';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(v_today::text));
  select * into v_question from public.daily_questions
  where question_date=v_today for update;
  if not found then
    if exists(select 1 from public.daily_question_suppressed_dates where question_date=v_today) then
      return null;
    end if;
    select * into v_bank_question
    from public.daily_question_bank b
    where b.enabled and not exists(
      select 1 from public.daily_questions q where q.source_bank_id=b.id
    )
    order by pg_catalog.random()
    limit 1;
    if not found then
      select * into v_bank_question from public.daily_question_bank
      where enabled order by pg_catalog.random() limit 1;
    end if;
    if not found then return null; end if;
    insert into public.daily_questions(question_date,course,topic,question,options,source_bank_id)
    values(v_today,v_bank_question.course,v_bank_question.topic,v_bank_question.question,v_bank_question.options,v_bank_question.id)
    returning * into v_question;
    insert into public.daily_question_keys(question_id,correct_option,explanation)
    values(v_question.id,v_bank_question.correct_option,v_bank_question.explanation);
  end if;

  select * into v_response from public.daily_question_responses
  where user_id=v_user_id and question_id=v_question.id;
  if found then
    select correct_option,explanation into v_correct_option,v_explanation
    from public.daily_question_keys where question_id=v_question.id;
    return jsonb_build_object(
      'id',v_question.id,'question_date',v_question.question_date,'course',v_question.course,
      'topic',coalesce(v_question.topic,v_question.course),
      'question',v_question.question,'options',v_question.options,'answered',true,
      'selected_option',v_response.selected_option,'is_correct',v_response.is_correct,
      'correct_option',v_correct_option,'explanation',v_explanation
    );
  end if;
  return jsonb_build_object(
    'id',v_question.id,'question_date',v_question.question_date,'course',v_question.course,
    'topic',coalesce(v_question.topic,v_question.course),
    'question',v_question.question,'options',v_question.options,'answered',false
  );
end;
$$;

insert into public.achievements
  (title,description,icon,gem_reward,requirement_type,requirement_value,requirement_scope,is_default,difficulty)
select v.title,v.description,v.icon,v.gem_reward,v.requirement_type,v.requirement_value,null,true,v.difficulty
from (values
  ('Quiz Veteran','Complete seventy-five quiz attempts.','📖',175,'quizzes_completed',75,'Hard'),
  ('Quiz Centurion','Complete one hundred quiz attempts.','💯',250,'quizzes_completed',100,'Expert'),
  ('Three-Week Streak','Maintain a 21-day study streak.','🗓️',100,'streak_days',21,'Hard'),
  ('Half-Year Habit','Maintain a 180-day study streak.','🌄',450,'streak_days',180,'Expert'),
  ('Distinction Average','Reach an average score of at least 90%.','🏅',200,'average_threshold',90,'Expert'),
  ('Outstanding Average','Reach an average score of at least 95%.','🏆',300,'average_threshold',95,'Expert'),
  ('Course Connoisseur','Complete quizzes in ten different courses.','🌍',200,'courses_completed',10,'Expert'),
  ('Study Session Pro','Complete seventy-five focus sessions.','⏱️',200,'study_sessions',75,'Expert'),
  ('Recall Expert','Review two thousand five hundred flashcards.','🧠',400,'flashcards_reviewed',2500,'Expert'),
  ('XP Powerhouse','Earn 5,000 total XP.','⚡',350,'xp_threshold',5000,'Expert')
) as v(title,description,icon,gem_reward,requirement_type,requirement_value,difficulty)
where not exists(select 1 from public.achievements a where a.title=v.title);

revoke all on function public.admin_save_daily_question_bank(bigint,text,text,text,jsonb,text,text,boolean) from public,anon;
grant execute on function public.admin_save_daily_question_bank(bigint,text,text,text,jsonb,text,text,boolean) to authenticated;
revoke all on function public.admin_list_daily_question_bank() from public,anon;
grant execute on function public.admin_list_daily_question_bank() to authenticated;
revoke all on function public.admin_list_daily_questions() from public,anon;
grant execute on function public.admin_list_daily_questions() to authenticated;
revoke all on function public.get_daily_question(date) from public,anon;
grant execute on function public.get_daily_question(date) to authenticated;

commit;
