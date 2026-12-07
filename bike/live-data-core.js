// 서버(DB) 자료 → data.js 모양으로 바꾸는 계산 — 화면을 만지지 않는 순수 함수만. live-data.js 가 쓰고 node --test 로 확인합니다.
//
// 왜 필요한가?
//   관리자 화면은 DB 를 고치는데, 화면들은 data.js 에 적어 둔 PACKING · CHECKPOINTS · SEGMENTS 로 그렸습니다.
//   그래서 관리자 화면에서 고쳐도 홈페이지가 그대로였어요. (2026-12-07 준비물 "소금 사탕" 을 지웠는데 계속 보임)
//   서버 모양(docs/api.md)과 화면 모양(data.js)이 달라서 여기서 맞춥니다.
//
// 규칙: 서버 값이 비었거나(null) 이상하면 data.js 의 값을 그대로 둡니다. 화면이 깨지지 않게 하려고요.

const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const isText = (v) => typeof v === "string" && v.trim() !== "";

// 80 → "1시간 20분", 58 → "58분", 120 → "2시간" (app.js 의 minutesOf 가 다시 읽을 수 있는 모양)
function formatMinutes(min) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}분`;
  return m === 0 ? `${h}시간` : `${h}시간 ${m}분`;
}

// 준비물: 서버는 한 줄에 물건 하나(id 순서) → 화면은 묶음(category)별 목록.
// 그림(art)은 번호가 같은 내장 그림(images/packing/P05.svg …)을 씁니다.
// 관리자가 새로 더한 물건은 그림 파일이 없으니 art 를 null 로 두고, 화면은 그림 없이 그립니다.
function packingFromServer(rows, current) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("서버에 준비물이 없음");
  const knownArts = new Set(current.flatMap((g) => g.items.map((it) => it.art)));
  const iconOf = new Map(current.map((g) => [g.category, g.icon]));
  const groups = [];
  for (const row of [...rows].sort((a, b) => a.id - b.id)) {
    if (!isText(row.name) || !isText(row.category)) continue;
    let group = groups.find((g) => g.category === row.category);
    if (!group) {
      group = { category: row.category, icon: row.icon || iconOf.get(row.category) || "", items: [] };
      groups.push(group);
    }
    const art = `P${String(row.id).padStart(2, "0")}`;
    group.items.push({ name: row.name, why: row.why || "", surprise: Boolean(row.surprise), art: knownArts.has(art) ? art : null });
  }
  return groups;
}

// 인증센터: 서버 id 1~10 = CHECKPOINTS 순서. 관리자가 고칠 수 있는 칸(이름·동네·좌표·숙소 기호·숙소 메모)만 바꾸고
// 사진·카카오맵 좌표(x, y)는 DB 에 없어서 data.js 값을 그대로 씁니다.
function checkpointsFromServer(rows, current) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("서버에 인증센터가 없음");
  const byId = new Map(rows.map((r) => [r.id, r]));
  return current.map((c, i) => {
    const r = byId.get(i + 1);
    if (!r) return c;
    return {
      ...c,
      name: isText(r.name) ? r.name : c.name,
      area: isText(r.area) ? r.area : c.area,
      lat: isNum(r.lat) ? r.lat : c.lat,
      lng: isNum(r.lng) ? r.lng : c.lng,
      tags: Array.isArray(r.tags) ? r.tags : c.tags,
      stay: isText(r.stay_note) ? r.stay_note : c.stay,
    };
  });
}

// 구간: 서버 id 1~10 = SEGMENTS 순서. 시간은 서버가 분(minutes)으로 주고 화면은 "1시간 20분" 글자로 씁니다.
function segmentsFromServer(rows, current) {
  if (!Array.isArray(rows) || rows.length === 0) throw new Error("서버에 구간이 없음");
  const byId = new Map(rows.map((r) => [r.id, r]));
  return current.map((s, i) => {
    const r = byId.get(i + 1);
    if (!r) return s;
    return {
      ...s,
      km: isNum(r.km) && r.km > 0 ? r.km : s.km,
      kakaoKm: isNum(r.kakao_km) && r.kakao_km > 0 ? r.kakao_km : s.kakaoKm,
      time: isNum(r.minutes) && r.minutes > 0 ? formatMinutes(r.minutes) : s.time,
      kcal: isNum(r.kcal) ? r.kcal : s.kcal,
      note: isText(r.note) ? r.note : s.note,
      minH: isNum(r.min_height) ? r.min_height : s.minH,
      maxH: isNum(r.max_height) ? r.max_height : s.maxH,
      profile: Array.isArray(r.profile) && r.profile.length > 1 && r.profile.every(isNum) ? r.profile : s.profile,
    };
  });
}

if (typeof module !== "undefined") {
  module.exports = { formatMinutes, packingFromServer, checkpointsFromServer, segmentsFromServer };
}
