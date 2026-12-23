-- 작업장: 로그인한 팀원 표시와 회의 대화
-- 새 테이블 2개와 함수만 추가한다 (기존 테이블·데이터는 바꾸지 않는다)
-- 테이블은 직접 접근을 막고 아래 함수로만 쓴다
begin;

create table public.workspace_presence (
  user_id bigint primary key references public.users(id) on delete cascade,
  expires_at timestamptz not null,
  in_meeting boolean not null default false
);
create table public.workspace_messages (
  id bigint generated always as identity primary key,
  user_id bigint not null references public.users(id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index workspace_messages_user_id_idx on public.workspace_messages(user_id);
alter table public.workspace_presence enable row level security;
alter table public.workspace_messages enable row level security;
revoke all on public.workspace_presence, public.workspace_messages from anon, authenticated;

-- 로그인한 사람이 우리 팀(3팀)이면 users.id, 아니면 null
create function private.workspace_user_id() returns bigint
language sql stable security definer set search_path to '' as $$
  select u.id from public.users u
  where lower(u.email) = lower((select auth.jwt() ->> 'email')) and u.team = '3팀'
  limit 1;
$$;

-- 들어오기: 로그인 토큰이 끝나는 시각까지 접속 중으로 본다
create function public.workspace_enter() returns void
language sql security definer set search_path to '' as $$
  insert into public.workspace_presence as p (user_id, expires_at)
  select private.workspace_user_id(), to_timestamp((auth.jwt() ->> 'exp')::bigint)
  where private.workspace_user_id() is not null
  on conflict (user_id) do update
    set in_meeting = p.in_meeting and p.expires_at > now(),
        expires_at = greatest(p.expires_at, excluded.expires_at);
$$;

create function public.workspace_leave() returns void
language sql security definer set search_path to '' as $$
  delete from public.workspace_presence where user_id = private.workspace_user_id();
$$;

create function public.workspace_set_meeting(joined boolean) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  update public.workspace_presence set in_meeting = joined
  where user_id = private.workspace_user_id() and expires_at > now();
  return found;
end;
$$;

-- 회의에 참가 중인 사람만 말할 수 있다
create function public.workspace_send_message(message text) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.workspace_messages (user_id, content)
  select p.user_id, btrim(message) from public.workspace_presence p
  where p.user_id = private.workspace_user_id() and p.expires_at > now() and p.in_meeting;
  return found;
end;
$$;

-- 우리 팀 전원의 상태와, 회의에 참가 중이면 최근 대화 50개
create function public.workspace_state() returns json
language sql stable security definer set search_path to '' as $$
  with me as (select private.workspace_user_id() as id),
  members as (
    select u.id, u.name, u.team, coalesce(u.is_owner, false) as is_leader, u.id = me.id as is_me,
           p.user_id is not null as is_online, coalesce(p.in_meeting, false) as in_meeting
    from me
    join public.users u on u.team = '3팀' and u.name is not null and u.name <> ''
    left join public.workspace_presence p on p.user_id = u.id and p.expires_at > now()
    where me.id is not null
  ),
  messages as (
    select m.id, u.name, m.content, m.created_at, m.user_id = me.id as is_me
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

revoke all on function private.workspace_user_id(), public.workspace_enter(), public.workspace_leave(),
  public.workspace_set_meeting(boolean), public.workspace_send_message(text), public.workspace_state() from public, anon, authenticated;
grant execute on function public.workspace_enter(), public.workspace_leave(),
  public.workspace_set_meeting(boolean), public.workspace_send_message(text), public.workspace_state() to authenticated;

commit;
