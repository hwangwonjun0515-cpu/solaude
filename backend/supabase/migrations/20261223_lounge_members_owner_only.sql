-- 라운지 회원 목록 함수: 주인(users.is_owner)이 부를 때만 목록을 돌려주고, 그 외에는 빈 목록
create or replace function public.lounge_members()
returns table(id bigint, name text, team text)
language sql stable security definer set search_path to '' as $$
  select u.id, u.name, u.team
  from public.users u
  where u.name is not null and u.name <> ''
    and exists (
      select 1 from public.users me
      where lower(me.email) = lower((select auth.jwt() ->> 'email')) and me.is_owner
    )
  order by u.team, u.name;
$$;
