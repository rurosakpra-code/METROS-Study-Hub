begin;

alter table public.notifications
  drop constraint if exists notifications_expire_within_14_days,
  drop constraint if exists notifications_expire_within_7_days;

update public.notifications
set expires_at=created_at+interval '7 days'
where expires_at>created_at+interval '7 days';

alter table public.notifications
  alter column expires_at set default (now()+interval '7 days'),
  add constraint notifications_expire_within_7_days check (
    expires_at>created_at and expires_at<=created_at+interval '7 days'
  );

commit;
