-- 005_ai_usage.sql — AI(챗봇·일정) 사용 횟수를 세고, 한도를 넘으면 막습니다.
-- 왜? 누군가 AI 주소를 수천 번 불러 AI 요금·할당량을 바닥내지 못하게 하려고요.
--   한 사람(IP)당 1분 5번 · 하루 30번, 사이트 전체 하루 500번 (숫자는 bike/api/_limit.py 에서 정함)
-- 004 다음에 실행합니다. 여러 번 실행해도 안전합니다.

create table if not exists public.ai_usage (
  bucket     text primary key,        -- 무엇을 세는 칸인지. 예: "m:<사람>:202612031451", "d:<사람>:20261203", "all:20261203"
  hits       int not null default 0,  -- 그 칸에서 지금까지 부른 횟수
  expires_at timestamptz not null     -- 이 시각이 지나면 필요 없는 칸 (지워도 됨)
);
create index if not exists ai_usage_expires_idx on public.ai_usage (expires_at);

-- 아무도 화면에서 이 표를 직접 읽거나 쓰지 못하게 합니다. (서버는 비밀 키로 아래 함수만 부름)
alter table public.ai_usage enable row level security;

-- 한 번 부를 때마다 칸의 숫자를 1 올리고 결과를 돌려줍니다.
--   'ok'     : 써도 됨
--   'minute' : 이 사람이 1분 한도를 넘음
--   'day'    : 이 사람이 하루 한도를 넘음
--   'total'  : 사이트 전체 하루 한도를 넘음
-- 1분 → 하루 → 전체 순서로 보고, 앞에서 막히면 뒤 칸은 올리지 않습니다.
-- (공격자가 1분 한도에 막힌 호출로 사이트 전체 한도까지 바닥내지 못하게)
-- 날짜는 한국 시각으로 셉니다. 숫자 올리기는 "insert … on conflict" 한 문장이라 동시에 불러도 정확합니다.
create or replace function public.ai_take(who text, per_minute int, per_day int, total_day int)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  kst    timestamp := now() at time zone 'Asia/Seoul';
  minute text := to_char(kst, 'YYYYMMDDHH24MI');
  day    text := to_char(kst, 'YYYYMMDD');
  n      int;
begin
  -- 지난 칸은 조금씩 치웁니다. (표가 끝없이 커지지 않게)
  delete from ai_usage where expires_at < now();

  insert into ai_usage (bucket, hits, expires_at) values ('m:' || who || ':' || minute, 1, now() + interval '2 minutes')
  on conflict (bucket) do update set hits = ai_usage.hits + 1 returning hits into n;
  if n > per_minute then return 'minute'; end if;

  insert into ai_usage (bucket, hits, expires_at) values ('d:' || who || ':' || day, 1, now() + interval '2 days')
  on conflict (bucket) do update set hits = ai_usage.hits + 1 returning hits into n;
  if n > per_day then return 'day'; end if;

  insert into ai_usage (bucket, hits, expires_at) values ('all:' || day, 1, now() + interval '2 days')
  on conflict (bucket) do update set hits = ai_usage.hits + 1 returning hits into n;
  if n > total_day then return 'total'; end if;

  return 'ok';
end;
$$;

-- 비밀 키를 가진 서버(service_role)만 부를 수 있게 합니다. 화면용 키(anon)로는 못 부릅니다.
revoke all on function public.ai_take(text, int, int, int) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on function public.ai_take(text, int, int, int) from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on function public.ai_take(text, int, int, int) from authenticated;
  end if;
end $$;
grant execute on function public.ai_take(text, int, int, int) to service_role;
