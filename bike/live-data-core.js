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

// ── 서버 글을 화면에 넣기 전에 안전하게 (2026-12-07 보안 진단 1번: 저장형 XSS) ──
// 화면 코드 여러 곳(app.js·plan.js·trip.js·wind.js)이 글을 innerHTML 로 그립니다.
// 관리자 화면이나 "AI 적용"으로 DB 에 <img onerror=…> 같은 글이 들어가면 방문자 브라우저에서 코드로 실행돼요.
// 그리는 곳을 하나하나 고치면 빠뜨리기 쉬워서, 서버 글이 들어오는 입구(여기와 remote.js)에서 한 번에 막습니다.
// 지우지 않고 모양이 비슷한 전각 글자로 바꿔서, 보통 글은 그대로 보이고 태그·속성만 깨집니다.
const SAFE_CHAR = { "<": "＜", ">": "＞", '"': "＂", "'": "＇", "`": "｀" };
const safeText = (v) => (typeof v === "string" ? v.replace(/[<>"'`]/g, (c) => SAFE_CHAR[c]) : v);

// 사진·출처 주소: http(s) 주소나 사이트 안 경로만. javascript:·data: 같은 주소와 따옴표가 든 주소는 빈 글자로.
function safeUrl(v) {
  if (typeof v !== "string") return "";
  const url = v.trim();
  if (/["'<>`\s]/.test(url)) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return /^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//") ? "" : url; // 다른 "이름:" 주소는 막고 상대 경로만
}

// 서버 한 줄의 글 칸(배열 안 글 포함)을 모두 safeText 로.
const safeRow = (r) => Object.fromEntries(Object.entries(r || {}).map(([k, v]) => [k, Array.isArray(v) ? v.map(safeText) : safeText(v)]));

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
  for (const row of rows.map(safeRow).sort((a, b) => a.id - b.id)) {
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
  const byId = new Map(rows.map((r) => [r.id, safeRow(r)]));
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
  const byId = new Map(rows.map((r) => [r.id, safeRow(r)]));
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

// ── 쉼터: AI 질문에는 구간마다 대표 4곳만, 나머지는 "더보기" 때 쪽마다 (2026-12-08) ──
// 쉼터가 231곳으로 늘어 AI 질문 자료가 44KB 가 되자 서버 한도(30KB)에 걸려 늘 "자동 답변" 이 떴습니다.
// AI 에게는 구간마다 대표 4곳(40곳)만 보내 토큰을 줄입니다. 대표는 AI 가 고른 곳이 있으면 그곳, 없으면 featured → 가게 아닌 곳 순.
const SHOP_RE = /카페|커피|식당|맛집|베이커리/;
const isShopSpot = (s) => s.kind === "카페" || SHOP_RE.test(s.name);

// spots: 화면 모양 쉼터 전부 · picksBySeg: { 구간(0~9): [AI 가 고른 쉼터 id] } → 구간마다 n곳씩 고른 쉼터 목록
function spotsForAi(spots, picksBySeg = {}, n = 4) {
  const bySeg = {};
  spots.forEach((s) => (bySeg[s.seg] = bySeg[s.seg] || []).push(s));
  return Object.keys(bySeg).sort((a, b) => a - b).flatMap((seg) => {
    const list = bySeg[seg];
    const picked = (picksBySeg[seg] || []).map((id) => list.find((s) => s.id === id)).filter(Boolean);
    const others = [...list.filter((s) => s.featured), ...list.filter((s) => !s.featured && !isShopSpot(s)), ...list.filter((s) => !s.featured && isShopSpot(s))];
    return [...new Set([...picked, ...others])].slice(0, n);
  });
}

// 서버가 안 될 때 "더보기" 를 화면 안 자료로 나눠 보여 주기. cursor 는 앞 쪽이 끝난 자리(숫자 글자), 없으면 처음.
// 서버 /bike/spots 와 같은 모양 { items, total, next_cursor } 으로 돌려줘서 부르는 쪽이 같은 코드를 씁니다.
function localSpotPage(list, cursor, size) {
  const start = cursor ? Number(cursor) || 0 : 0;
  const items = list.slice(start, start + size);
  return { items, total: list.length, next_cursor: start + size < list.length ? String(start + size) : null };
}

// ── AI 질문이 자동 답변으로 바뀐 까닭 (2026-12-08) ──
// 예전엔 늘 "AI 연결 전이라…" 라고 했는데, 키가 있어도 AI 가 늦거나 붐비면 같은 말이 떠서 헷갈렸습니다.
// status: 서버 응답 번호(서버에 닿지 못했으면 0) · body: 서버가 준 내용 (bike/api/ask.py 의 error·reason·message)
function askFallbackNote(status, body = {}) {
  const again = "잠시 뒤 다시 물어봐 주세요.";
  if (body.error === "limit" && body.message) return `${body.message} 그동안은 사이트 자료로 답해요`;
  if (body.error === "ai_failed") {
    if (body.reason === "slow") return `AI 답이 늦어 사이트 자료로 먼저 답했어요. ${again}`;
    if (body.reason === "busy") return `AI 가 지금 붐벼 사이트 자료로 먼저 답했어요. ${again}`;
    return `AI 가 답하지 못해 사이트 자료로 답했어요. ${again}`;
  }
  if (body.error === "no_key") return "AI 연결 전이라 사이트 자료로 계산했어요";
  if (status === 413) return "질문 자료가 너무 커서 사이트 자료로 답했어요";
  if (!status) return "AI 서버에 닿지 못해 사이트 자료로 답했어요";
  return `AI 서버가 답하지 못해(${status}) 사이트 자료로 답했어요`;
}

if (typeof module !== "undefined") {
  module.exports = { formatMinutes, packingFromServer, checkpointsFromServer, segmentsFromServer, safeText, safeUrl, spotsForAi, localSpotPage, askFallbackNote };
}
