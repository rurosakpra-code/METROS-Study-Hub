create or replace function public.level_for_xp(p_xp integer)
returns integer
language sql
immutable
as $$
  select floor(
    (sqrt(49::numeric+0.4::numeric*greatest(coalesce(p_xp,0),0)::numeric)-7::numeric)/2::numeric
  )::integer+1;
$$;

create or replace function public.sync_profile_level_from_xp()
returns trigger
language plpgsql
set search_path=public
as $$
begin
  new.level:=public.level_for_xp(new.xp);
  return new;
end; $$;

drop trigger if exists sync_profile_level_from_xp_trigger on public.profiles;
create trigger sync_profile_level_from_xp_trigger
before insert or update of xp on public.profiles
for each row execute function public.sync_profile_level_from_xp();

do $$
begin
  perform set_config('app.economy_authorized','true',true);
  update public.profiles
  set level=public.level_for_xp(xp)
  where level is distinct from public.level_for_xp(xp);
end; $$;
