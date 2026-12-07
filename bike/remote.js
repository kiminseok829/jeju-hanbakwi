// 쉼터 20곳을 서버(API) → DB 에서 불러와 화면을 다시 그립니다.
//
// 왜 이렇게 하나?
//   자료를 DB 한 곳에서 고치면 화면이 따라 바뀌게 하려고요. (화면 → 서버 → DB)
//   서버가 꺼져 있거나 느리면 spots.js 의 내장 자료를 그대로 씁니다. 그래서 화면이 죽지 않습니다.

// 내 PC 에서 열면 내 PC 서버를, 배포 주소에서 열면 배포한 서버를 부릅니다.
const DEPLOYED_API = "https://jeju-hanbakwi-api-psi.vercel.app";
const ON_MY_PC = ["localhost", "127.0.0.1"].includes(location.hostname);
let API_URL = ON_MY_PC ? "http://localhost:8000" : DEPLOYED_API;

// 서버에 GET 으로 묻기. 내 PC 서버가 4초 안에 제대로 답하지 않으면(꺼짐 · 내 PC 의 DB 가 꺼져 500 등)
// 배포 서버로 다시 묻고, 그다음부터는 바로 배포 서버를 씁니다. (2026-12-03 "내장 자료로 보는 중" 이 계속 떠서)
async function apiGet(path, timeoutMs) {
  if (API_URL !== DEPLOYED_API) {
    try {
      const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(Math.min(timeoutMs, 4000)) });
      if (res.ok) return res;
      throw new Error(`서버 응답 ${res.status}`);
    } catch (e) {
      console.warn(`내 PC 서버(${API_URL})가 답하지 않아 배포 서버로 바꿉니다:`, e.message);
      API_URL = DEPLOYED_API;
    }
  }
  return fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(timeoutMs) });
}
// 지금 배포 서버로 바꿔 쓰는 중인지 (화면에 밝힘)
const usingDeployedFallback = () => ON_MY_PC && API_URL === DEPLOYED_API;

// 서버의 모양(docs/api.md 의 BikeSpot) → 화면이 쓰는 모양(spots.js) 으로 바꿉니다.
// 서버 글은 safeRow·safeUrl(live-data-core.js)로 먼저 안전하게 바꿉니다 — 화면이 innerHTML 로 그리기 때문 (저장형 XSS 막기).
function toScreenSpot(raw) {
  const s = safeRow(raw);
  // image_credit 은 "저작자 · 라이선스" 한 줄로 옵니다.
  const credit = (s.image_credit || "").split(" · ");
  return {
    id: s.id,
    name: s.name,
    addr: s.address,
    lat: s.lat,
    lng: s.lng,
    seg: s.segment_id - 1, // 서버는 1~10구간, 화면은 0~9
    kind: s.kind,
    detour: s.detour,
    stayMin: s.stay_min,
    desc: s.description,
    tip: s.rider_tip,
    photo: safeUrl(raw.image_url),
    featured: s.featured, // 구간 대표 쉼터
    credit: { author: credit[0] || "", license: credit.slice(1).join(" · "), url: safeUrl(raw.image_source_url) || "#" },
  };
}

function showSpotsSource(text, ok) {
  const el = $("spots-source");
  el.textContent = text;
  el.classList.toggle("ok", ok);
}

async function loadSpotsFromServer() {
  showSpotsSource("서버에서 불러오는 중…", false);
  try {
    const res = await apiGet("/bike/spots", 8000);
    if (!res.ok) throw new Error(`서버 응답 ${res.status}`);
    const data = await res.json();
    if (!data.items.length) throw new Error("서버에 쉼터가 없음");
    // SPOTS 는 const 라 새로 넣지 못하므로, 안의 내용만 바꿉니다.
    SPOTS.splice(0, SPOTS.length, ...data.items.map(toScreenSpot));
    renderSpots();
    showSpotsSource(`서버(DB)에서 불러옴 · ${data.total}곳${usingDeployedFallback() ? " (내 PC 서버 대신 배포 서버)" : ""}`, true);
  } catch (e) {
    console.warn("쉼터를 서버에서 못 불러와 내장 자료를 씁니다:", e.message);
    showSpotsSource("내장 자료로 보는 중 (서버 연결 안 됨)", false);
  }
}
// 구간 추천(AI 가 고른 대표 4곳 + 나머지) — app.js 의 requestPick 이 부릅니다.
// 구간 추천(무작위 랜드마크 + AI 가 정한 이유·순서) — app.js 의 requestPick 이 부릅니다.
// seg 는 화면 기준 0~9, 서버는 1~10.
// exclude: 방금 본 대표 곳 id 목록 ("다른 곳 추천받기"). → { picks, rest, reasons, source }
async function fetchRecommend(seg, exclude = []) {
  const q = exclude.length ? `?exclude=${encodeURIComponent(exclude.join(","))}` : "";
  // AI 모델 두 개를 차례로 써 볼 수 있어 넉넉히 기다립니다.
  const res = await apiGet(`/bike/segments/${seg + 1}/recommend${q}`, 25000);
  if (!res.ok) throw new Error(`서버 응답 ${res.status}`);
  const data = await res.json();
  // picks 가 없는 예전 서버면 landmark 하나를 대표로
  const picks = data.picks && data.picks.length ? data.picks : data.landmark ? [data.landmark] : [];
  const pickIds = new Set(picks.map((s) => s.id));
  const reasons = {};
  // AI 가 쓴 대표 이유만 따로 보여 줍니다. (나머지 곳의 이유는 소개글이라 카드에 이미 있음)
  if (data.source === "ai") picks.forEach((s) => { if (s.reason) reasons[s.id] = s.reason; });
  return { picks: picks.map(toScreenSpot), rest: data.more.filter((s) => !pickIds.has(s.id)).map(toScreenSpot), reasons, source: data.source };
}

// 쉼터 불러오기(loadSpotsFromServer)는 app.js 가 처음 그리기를 마친 뒤 부릅니다.
// (2026-12-07 부터 이 파일은 app.js 보다 먼저 읽힙니다. live-data.js 가 apiGet 으로 준비물·인증센터·구간을 먼저 받아야 해서.
//  여기서 바로 부르면 renderSpots 가 아직 없을 수 있어요.)
