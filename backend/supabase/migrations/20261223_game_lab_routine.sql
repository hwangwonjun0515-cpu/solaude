-- 게임 개발실: 게이머 에이전트의 루틴 지시문 한 개를 저장한다. 주인(users.is_owner)만 읽고 쓴다
begin;

-- 줄은 항상 하나(id = 1). 테이블은 직접 열지 않고 아래 함수로만 쓴다
create table public.game_lab_routine (
  id smallint primary key default 1 check (id = 1),
  content text not null check (char_length(content) between 1 and 5000),
  updated_at timestamptz not null default now()
);
alter table public.game_lab_routine enable row level security;
revoke all on public.game_lab_routine from public, anon, authenticated;

create function private.is_owner() returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.users u
    where lower(u.email) = lower((select auth.jwt() ->> 'email')) and u.is_owner
  );
$$;

create function public.game_lab_routine() returns json
language sql stable security definer set search_path to '' as $$
  select json_build_object('content', max(r.content), 'updated_at', max(r.updated_at))
  from public.game_lab_routine r where private.is_owner();
$$;

create function public.game_lab_save_routine(new_content text) returns boolean
language plpgsql security definer set search_path to '' as $$
begin
  insert into public.game_lab_routine as r (id, content)
  select 1, btrim(new_content) where private.is_owner()
  on conflict (id) do update set content = excluded.content, updated_at = now();
  return found;
end;
$$;

revoke all on function private.is_owner() from public, anon, authenticated;
revoke all on function public.game_lab_routine() from public, anon, authenticated;
revoke all on function public.game_lab_save_routine(text) from public, anon, authenticated;
grant execute on function public.game_lab_routine() to authenticated;
grant execute on function public.game_lab_save_routine(text) to authenticated;

-- 처음 내용
insert into public.game_lab_routine (content) values ($routine$매일 아침 7시(한국 시간)에 "지난밤 개발 보고" 루틴을 실행해줘.

1. 대상: GitHub 저장소 [계정/저장소이름]
2. 범위: 전날 저녁 6시부터 오늘 아침 7시까지의 커밋, PR, 이슈
3. 형식: 한국어로 짧게
   - 되는 것
   - 안 되는 것
   - 다음 할 일
   - 근거: 커밋 링크
4. 보내기: [관리자 메일 주소]로 메일 발송, 제목은 "[개발 보고] 날짜"
5. 변경이 없으면 "변경 없음" 한 줄만 보내줘.
6. 확인하지 못한 것은 추측하지 말고 "확인 불가"라고 써줘.
7. 코드 수정, 머지, 배포는 하지 마.

GitHub나 Gmail 연결이 안 되어 있으면 먼저 알려줘.
지금 테스트로 한 번 실행해줘.$routine$);

commit;
