begin;

alter table public.feature_settings
  drop constraint if exists feature_settings_key_check;

alter table public.feature_settings
  add constraint feature_settings_key_check check (key in (
    'classes','exams','daily_question','group_chat','quizzes','resources','leaderboards',
    'practice_scores','announcements','schedule_reminders','phone_class_notifications','notifications_reset'
  ));

insert into public.feature_settings(key,enabled)
values ('daily_question',true)
on conflict(key) do nothing;

commit;
