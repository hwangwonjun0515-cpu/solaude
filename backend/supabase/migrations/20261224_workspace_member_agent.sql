-- 우리 팀원도 라운지 에이전트로 회의에 참가하기: 주인만 agent를 저장하던 조건을 없앤다
-- 우리 팀 확인은 그대로 private.workspace_user_id()가 한다. create or replace라서 실행 권한도 그대로다
create or replace function public.workspace_set_meeting(joined boolean, agent text default null) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  update public.workspace_presence p
  set in_meeting = joined,
      agent_name = case when joined then agent end
  where p.user_id = private.workspace_user_id() and p.expires_at > now();
  return found;
end;
$$;
