// bike/data.js · bike/spots.js 의 내용을 supabase/seed_bike.sql 로 바꿉니다.
// 화면 자료를 고치면 저장소 맨 위 폴더에서 다시 실행:  node supabase/make_seed_bike.js .
const fs = require("fs");
const vm = require("vm");
const path = require("path");

const repo = process.argv[2];
const ctx = {};
vm.createContext(ctx);
const load = (f) => vm.runInContext(fs.readFileSync(path.join(repo, "bike", f), "utf8") + "\n;this.__x = {PACKING: typeof PACKING!=='undefined'?PACKING:null, CHECKPOINTS: typeof CHECKPOINTS!=='undefined'?CHECKPOINTS:null, SEGMENTS: typeof SEGMENTS!=='undefined'?SEGMENTS:null, SPOTS: typeof SPOTS!=='undefined'?SPOTS:null};", ctx);
load("data.js");
const { PACKING, CHECKPOINTS, SEGMENTS } = ctx.__x;
load("spots.js");
const { SPOTS } = ctx.__x;

const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a, type) => `'{${a.map((x) => (type === "text" ? `"${String(x).replace(/"/g, '\\"')}"` : x)).join(",")}}'::${type}[]`;
const minutes = (t) => {
  const h = t.match(/(\d+)시간/), m = t.match(/(\d+)분/);
  return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0);
};
const SITE = "https://jeju-hanbakwi-bike.vercel.app/";

let sql = `-- seed_bike.sql — 자전거 일주 데이터 (003_bike.sql 다음에 실행, 여러 번 실행해도 안전)
-- bike/data.js · bike/spots.js 와 같은 내용입니다. 화면 자료를 고치면 이 파일도 다시 만듭니다.
-- 쉬어 가기 좋은 곳: T… 는 한국관광공사 TourAPI(공공누리 제1·3유형 사진), S… 는 샘플 관광지(위키미디어 공용 사진).
-- 004_bike_featured.sql 까지 실행한 뒤에 실행합니다.

begin;

-- 인증센터 10곳
insert into public.bike_checkpoints (id, name, area, lat, lng, kakao_x, kakao_y, tags, stay_note) values
`;
sql += CHECKPOINTS.map((c, i) =>
  `  (${i + 1}, ${q(c.name)}, ${q(c.area)}, ${c.lat}, ${c.lng}, ${c.x}, ${c.y}, ${arr(c.tags, "text")}, ${q(c.stay)})`).join(",\n");
sql += `
on conflict (id) do update set name = excluded.name, area = excluded.area, lat = excluded.lat, lng = excluded.lng,
  kakao_x = excluded.kakao_x, kakao_y = excluded.kakao_y, tags = excluded.tags, stay_note = excluded.stay_note;

-- 구간 10개 (구간 i = 인증센터 i → i+1, 마지막은 용두암으로)
insert into public.bike_segments (id, from_checkpoint, to_checkpoint, km, kakao_km, minutes, min_height, max_height, kcal, note, profile) values
`;
sql += SEGMENTS.map((s, i) =>
  `  (${i + 1}, ${i + 1}, ${((i + 1) % CHECKPOINTS.length) + 1}, ${s.km}, ${s.kakaoKm}, ${minutes(s.time)}, ${s.minH}, ${s.maxH}, ${s.kcal}, ${q(s.note)},\n   ${arr(s.profile, "integer")})`).join(",\n");
sql += `
on conflict (id) do update set from_checkpoint = excluded.from_checkpoint, to_checkpoint = excluded.to_checkpoint,
  km = excluded.km, kakao_km = excluded.kakao_km, minutes = excluded.minutes, min_height = excluded.min_height,
  max_height = excluded.max_height, kcal = excluded.kcal, note = excluded.note, profile = excluded.profile;

-- 쉬어 가기 좋은 곳 ${SPOTS.length}곳 (featured = 구간 대표)
-- spots.js 에서 뺀 곳(예: 2026-12-07 카페 5곳)은 DB 에서도 지웁니다. 쉼터를 가리키는 표가 없어 지워도 깨지지 않습니다.
delete from public.bike_spots where id not in (${SPOTS.map((s) => q(s.id)).join(", ")});
insert into public.bike_spots (id, segment_id, name, address, lat, lng, kind, detour, stay_min, description, rider_tip, image_url, image_credit, image_source_url, ord, featured) values
`;
sql += SPOTS.map((s, k) =>
  `  (${q(s.id)}, ${s.seg + 1}, ${q(s.name)}, ${q(s.addr)}, ${s.lat}, ${s.lng}, ${q(s.kind)}, ${q(s.detour)}, ${s.stayMin},\n   ${q(s.desc)},\n   ${q(s.tip)},\n   ${q(s.photo.startsWith("http") ? s.photo : SITE + s.photo)}, ${q(`${s.credit.author} · ${s.credit.license}`)}, ${q(s.credit.url)}, ${k + 1}, ${s.featured ? "true" : "false"})`).join(",\n");
sql += `
on conflict (id) do update set segment_id = excluded.segment_id, name = excluded.name, address = excluded.address,
  lat = excluded.lat, lng = excluded.lng, kind = excluded.kind, detour = excluded.detour, stay_min = excluded.stay_min,
  description = excluded.description, rider_tip = excluded.rider_tip, image_url = excluded.image_url,
  image_credit = excluded.image_credit, image_source_url = excluded.image_source_url, ord = excluded.ord, featured = excluded.featured;

-- 준비물
insert into public.bike_packing (id, category, icon, name, why, surprise) values
`;
let n = 0;
sql += PACKING.flatMap((g) => g.items.map((it) =>
  `  (${++n}, ${q(g.category)}, ${q(g.icon)}, ${q(it.name)}, ${q(it.why)}, ${it.surprise ? "true" : "false"})`)).join(",\n");
sql += `
on conflict (id) do update set category = excluded.category, icon = excluded.icon, name = excluded.name,
  why = excluded.why, surprise = excluded.surprise;

commit;
`;
fs.writeFileSync(path.join(repo, "supabase", "seed_bike.sql"), sql, "utf8");
console.log(`인증센터 ${CHECKPOINTS.length} · 구간 ${SEGMENTS.length} · 쉼터 ${SPOTS.length} · 준비물 ${n}`);
