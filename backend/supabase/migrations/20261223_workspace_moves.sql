-- 작업장: 주인이 마우스로 옮긴 캐릭터를 팀원 화면에도 보여 준다. 잠깐 재생할 기록이라 1분이 지나면 지운다
begin;

create table public.workspace_moves (
  id bigint generated always as identity primary key,
  user_id bigint not null references public.users(id) on delete cascade,
  x real not null check (x between -15 and 15),
  z real not null check (z between -15 and 15),
  height real not null check (height between 0 and 10),
  created_at timestamptz not null default now()
);
create index workspace_moves_user_id_idx on public.workspace_moves(user_id);
alter table public.workspace_moves enable row level security;
revoke all on public.workspace_moves from public, anon, authenticated;

-- 주인만, 지금 접속 중인 우리 팀원의 캐릭터만 옮길 수 있다
create function public.workspace_move_member(member bigint, to_x real, to_z real, from_height real) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_owner() then
    return false;
  end if;
  delete from public.workspace_moves where created_at < now() - interval '1 minute';
  insert into public.workspace_moves (user_id, x, z, height)
  select u.id, to_x, to_z, from_height
  from public.users u
  join public.workspace_presence p on p.user_id = u.id and p.expires_at > now()
  where u.id = member and u.team = '3팀';
  return found;
end;
$$;

-- 예전 내용에 moves(최근 12초 동안 옮긴 기록)만 더했다
create or replace function public.workspace_state() returns json
language sql stable security definer set search_path to '' as $$
  with me as (select private.workspace_user_id() as id),
  members as (
    select u.id, u.name, u.team, coalesce(u.is_owner, false) as is_leader, u.id = me.id as is_me,
           p.user_id is not null as is_online, coalesce(p.in_meeting, false) as in_meeting,
           case when p.in_meeting then p.agent_name end as agent_name
    from me
    join public.users u on u.team = '3팀' and u.name is not null and u.name <> ''
    left join public.workspace_presence p on p.user_id = u.id and p.expires_at > now()
    where me.id is not null
  ),
  messages as (
    select m.id, u.name, m.agent_name, m.content, m.created_at, m.user_id = me.id as is_me
    from me
    join public.workspace_messages m on exists (select 1 from members where members.is_me and members.in_meeting)
    join public.users u on u.id = m.user_id
    order by m.id desc limit 50
  ),
  moves as (
    select v.id, v.user_id as member_id, v.x, v.z, v.height
    from me
    join public.workspace_moves v on v.created_at > now() - interval '12 seconds'
    where me.id is not null
  )
  select json_build_object(
    'members', coalesce((select json_agg(members order by members.name) from members), '[]'::json),
    'messages', coalesce((select json_agg(messages order by messages.id) from messages), '[]'::json),
    'moves', coalesce((select json_agg(moves order by moves.id) from moves), '[]'::json)
  );
$$;

revoke all on function public.workspace_move_member(bigint, real, real, real) from public, anon, authenticated;
grant execute on function public.workspace_move_member(bigint, real, real, real) to authenticated;

commit;
