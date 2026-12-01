-- 004_bike_featured.sql — 구간마다 "대표 쉼터" 한 곳을 표시합니다.
-- 왜? 화면에서 구간을 고르면 가장 매력적인 한 곳을 크게 보여 주고, 나머지는 "더보기" 로 펼치기 때문입니다.
-- 003_bike.sql 다음에 실행합니다. 여러 번 실행해도 안전합니다.

alter table public.bike_spots add column if not exists featured boolean not null default false;
