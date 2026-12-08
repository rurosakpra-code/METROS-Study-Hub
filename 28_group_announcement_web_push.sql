begin;

alter table public.push_subscriptions
  add column if not exists announcement_enabled boolean not null default false;

create or replace function public.queue_notification_push()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
begin
  insert into public.push_notification_queue(subscription_id,notification_id,title,body,url)
  select s.id,new.id,coalesce(new.title,'METROS Study Hub'),coalesce(new.body,''),'./'
  from public.push_subscriptions s
  where s.announcement_enabled=true
    and exists(
      select 1 from public.profiles p
      where p.id=s.user_id
        and coalesce(p.preferences->'announcementAlerts','true'::jsonb)<>'false'::jsonb
    );
  return new;
end;
$$;

commit;
