-- 003_bike.sql — 자전거 일주(my-jeju 주제) 테이블
-- Supabase 대시보드 > SQL Editor 에 통째로 붙여 넣고 실행합니다. (여러 번 실행해도 안전)
-- 로컬 Docker DB 에는: docker compose -f dev/docker-compose.yml exec -T db psql -U postgres -f - < supabase/migrations/003_bike.sql
-- 데이터는 이어서 supabase/seed_bike.sql 을 실행해 넣습니다.

-- 1) 인증센터 10곳 -------------------------------------------------------------
create table if not exists public.bike_checkpoints (
  id          smallint primary key,                   -- 1 = 용두암 ... 10 = 함덕서우봉해변 (도는 순서)
  name        text not null,
  area        text not null,                          -- 숙소를 찾을 때 쓰는 동네 이름
  lat         double precision not null,
  lng         double precision not null,
  kakao_x     integer,                                -- 카카오맵 웹 주소에 쓰는 좌표
  kakao_y     integer,
  tags        text[] not null default '{}',           -- 숙소 기호 (게스트하우스 · 호텔 ...)
  stay_note   text not null default ''
);

-- 2) 구간 10개 -----------------------------------------------------------------
create table if not exists public.bike_segments (
  id               smallint primary key,              -- 1 ~ 10
  from_checkpoint  smallint not null references public.bike_checkpoints (id),
  to_checkpoint    smallint not null references public.bike_checkpoints (id),
  km               numeric(5,1) not null,             -- 공식 코스 거리
  kakao_km         numeric(5,1),                      -- 카카오맵 자전거 길찾기 거리
  minutes          integer,                           -- 카카오맵 예상 시간 (평속 20km/h)
  min_height       integer,
  max_height       integer,
  kcal             integer,
  note             text not null default '',
  profile          integer[] not null default '{}'    -- 출발→도착 고도(m) 40칸
);

-- 3) 쉬어 가기 좋은 곳 (샘플 데이터 20곳) ---------------------------------------
create table if not exists public.bike_spots (
  id                text primary key,                 -- 샘플 관광지 번호 (S004 등)
  segment_id        smallint not null references public.bike_segments (id),
  name              text not null,
  address           text not null default '',
  lat               double precision,
  lng               double precision,
  kind              text not null,                    -- 해변 · 바위·절벽 · 오름·산 · 폭포 · 포구 · 마을길
  detour            text not null,                    -- 길가 · 조금 들어감
  stay_min          integer not null default 20,      -- 쉬어 가는 시간(분), 예시 값
  description       text not null default '',
  rider_tip         text not null default '',         -- 라이더 한마디, 예시 값
  image_url         text,
  image_credit      text,                             -- 저작자 · 라이선스 (화면에 꼭 표시)
  image_source_url  text,
  ord               smallint not null default 0         -- 길에서 만나는 순서
);

-- 이 파일을 먼저 실행한 DB 에도 ord 가 생기도록 (여러 번 실행해도 안전)
alter table public.bike_spots add column if not exists ord smallint not null default 0;

create index if not exists bike_spots_segment_idx on public.bike_spots (segment_id);

-- 4) 준비물 --------------------------------------------------------------------
create table if not exists public.bike_packing (
  id        smallint primary key,                     -- 보여 주는 순서
  category  text not null,
  icon      text not null default '',
  name      text not null,
  why       text not null default '',
  surprise  boolean not null default false            -- 의외로 놓치기 쉬운 것
);

-- 5) 보안 — 001 과 같습니다. 서버(service_role)만 읽고 씁니다. -----------------
alter table public.bike_checkpoints enable row level security;
alter table public.bike_segments    enable row level security;
alter table public.bike_spots       enable row level security;
alter table public.bike_packing     enable row level security;

revoke all on public.bike_checkpoints, public.bike_segments, public.bike_spots, public.bike_packing from anon, authenticated;
grant  all on public.bike_checkpoints, public.bike_segments, public.bike_spots, public.bike_packing to service_role;
