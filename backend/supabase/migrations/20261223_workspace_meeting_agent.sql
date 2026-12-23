-- 회의에 라운지 에이전트로 참가하기: 주인이 고른 에이전트 이름을 접속 상태와 대화에 함께 남긴다
begin;

alter table public.workspace_presence add column agent_name text check (char_length(agent_name) between 1 and 30);
alter table public.workspace_messages add column agent_name text check (char_length(agent_name) between 1 and 30);

-- agent를 생략하면 예전처럼 본인 이름으로 참가한다. 주인이 아니면 agent를 저장하지 않는다
drop function public.workspace_set_meeting(boolean);
create function public.workspace_set_meeting(joined boolean, agent text default null) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  update public.workspace_presence p
  set in_meeting = joined,
      agent_name = case when joined and u.is_owner then agent end
  from public.users u
  where p.user_id = private.workspace_user_id() and u.id = p.user_id and p.expires_at > now();
  return found;
end;
$$;

create or replace function public.workspace_send_message(message text) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.workspace_messages (user_id, content, agent_name)
  select p.user_id, btrim(message), p.agent_name from public.workspace_presence p
  where p.user_id = private.workspace_user_id() and p.expires_at > now() and p.in_meeting;
  return found;
end;
$$;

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
  )
  select json_build_object(
    'members', coalesce((select json_agg(members order by members.name) from members), '[]'::json),
    'messages', coalesce((select json_agg(messages order by messages.id) from messages), '[]'::json)
  );
$$;

revoke all on function public.workspace_set_meeting(boolean, text) from public, anon, authenticated;
grant execute on function public.workspace_set_meeting(boolean, text) to authenticated;

commit;
