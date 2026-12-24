-- 회의 대화에 파일 올리기: 비공개 저장소 workspace-files에 넣고, 대화에는 이름·위치·크기만 남긴다
-- 올리기·받기 모두 지금 회의에 참가 중인 우리 팀원만 할 수 있다
begin;

create function private.workspace_in_meeting() returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.workspace_presence p
    where p.user_id = private.workspace_user_id() and p.expires_at > now() and p.in_meeting
  );
$$;
revoke all on function private.workspace_in_meeting() from public, anon, authenticated;
grant execute on function private.workspace_in_meeting() to authenticated;

insert into storage.buckets (id, name, public, file_size_limit) values ('workspace-files', 'workspace-files', false, 4194304);

create policy workspace_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'workspace-files' and (select private.workspace_in_meeting()));
create policy workspace_files_select on storage.objects for select to authenticated
  using (bucket_id = 'workspace-files' and (select private.workspace_in_meeting()));

-- 파일 대화는 content가 비어 있다. 글 대화의 1~500자 제한은 그대로다
alter table public.workspace_messages
  add column file_name text check (char_length(file_name) between 1 and 200),
  add column file_path text unique,
  add column file_size integer check (file_size between 1 and 4194304),
  add constraint workspace_messages_file_check check (num_nonnulls(file_name, file_path, file_size) in (0, 3)),
  drop constraint workspace_messages_content_check,
  add constraint workspace_messages_content_check check (
    char_length(btrim(content)) between 1 and 500 or (content = '' and file_path is not null)
  );

-- 본인이 방금 저장소에 올린 파일만 대화에 남길 수 있다
create function public.workspace_send_file(name text, path text, size integer) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.workspace_messages (user_id, content, agent_name, file_name, file_path, file_size)
  select p.user_id, '', p.agent_name, workspace_send_file.name, workspace_send_file.path, workspace_send_file.size
  from public.workspace_presence p
  where p.user_id = private.workspace_user_id() and p.expires_at > now() and p.in_meeting
    and exists (
      select 1 from storage.objects o
      where o.bucket_id = 'workspace-files' and o.name = workspace_send_file.path and o.owner_id = (select auth.uid())::text
    );
  return found;
end;
$$;

-- 받을 파일의 이름과 위치. 회의에 참가 중이 아니거나 파일이 없으면 null
create function public.workspace_file(message_id bigint) returns json
language sql stable security definer set search_path to '' as $$
  select json_build_object('name', m.file_name, 'path', m.file_path)
  from public.workspace_messages m
  where m.id = message_id and m.file_path is not null and private.workspace_in_meeting();
$$;

revoke all on function public.workspace_send_file(text, text, integer), public.workspace_file(bigint) from public, anon, authenticated;
grant execute on function public.workspace_send_file(text, text, integer), public.workspace_file(bigint) to authenticated;

-- 예전 내용에 messages의 file_name, file_size만 더했다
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
    select m.id, u.name, m.agent_name, m.content, m.created_at, m.user_id = me.id as is_me, m.file_name, m.file_size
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

commit;
