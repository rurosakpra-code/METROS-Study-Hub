drop function if exists public.set_user_access(uuid,text,boolean);

create function public.set_user_access(
  p_user_id uuid,
  p_role text default null,
  p_gems_enabled boolean default null
)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare
  v_role text;
  v_gems_enabled boolean;
begin
  if not public.is_current_user_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_role is not null and p_role not in ('admin','member','guest') then
    raise exception 'Invalid role';
  end if;
  if not exists(select 1 from public.profiles where id=p_user_id) then
    raise exception 'User profile not found';
  end if;
  if exists(select 1 from public.profiles where id=p_user_id and role='admin')
     or exists(select 1 from public.admin_users where user_id=p_user_id) then
    raise exception 'Administrator accounts are protected';
  end if;

  update public.profiles
  set role=coalesce(p_role,role),
      is_guest=(coalesce(p_role,role)='guest'),
      gems_enabled=case
        when coalesce(p_role,role)='guest' then false
        else coalesce(p_gems_enabled,gems_enabled)
      end
  where id=p_user_id
  returning role,gems_enabled into v_role,v_gems_enabled;

  return jsonb_build_object('role',v_role,'gems_enabled',v_gems_enabled);
end;
$$;

revoke all on function public.set_user_access(uuid,text,boolean) from public;
grant execute on function public.set_user_access(uuid,text,boolean) to authenticated;
