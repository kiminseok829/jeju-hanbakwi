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
function toScreenSpot(s) {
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
    photo: s.image_url,
    featured: s.featured, // 구간 대표 쉼터
    credit: { author: credit[0] || "", license: credit.slice(1).join(" · "), url: s.image_source_url || "#" },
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

// 구간 추천(무작위 랜드마크 + AI 가 정한 이유·순서) — app.js 의 requestPick 이 부릅니다.
// seg 는 화면 기준 0~9, 서버는 1~10. 돌려주는 값: { landmark, more, reasons: {id: 이유}, source }
async function fetchRecommend(seg, exclude) {
  const q = exclude ? `?exclude=${encodeURIComponent(exclude)}` : "";
  // AI 모델 두 개를 차례로 써 볼 수 있어 넉넉히 기다립니다.
  const res = await apiGet(`/bike/segments/${seg + 1}/recommend${q}`, 25000);
  if (!res.ok) throw new Error(`서버 응답 ${res.status}`);
  const data = await res.json();
  if (!data.landmark) return { landmark: null, more: [], reasons: {}, source: data.source };
  const reasons = {};
  // AI 가 쓴 이유만 따로 보여 줍니다. (자동 추천의 이유는 라이더 한마디라 카드에 이미 있음)
  if (data.source === "ai") [data.landmark, ...data.more].forEach((s) => { if (s.reason) reasons[s.id] = s.reason; });
  return { landmark: toScreenSpot(data.landmark), more: data.more.map(toScreenSpot), reasons, source: data.source };
}

// 인증센터 근처 숙소 (TourAPI, 가까운 순) — app.js 의 renderStays 가 STAYS 로 그립니다.
// 서버는 인증센터 번호를 1부터, 화면은 0부터 셉니다.
async function loadStaysFromServer() {
  try {
    const res = await apiGet("/bike/stays", 15000);
    if (!res.ok) throw new Error(`서버 응답 ${res.status}`);
    const data = await res.json();
    if (data.source !== "tourapi") throw new Error("숙소 목록 없음(키가 없거나 TourAPI 실패)");
    STAYS = Object.fromEntries(data.items.map((r) => [r.checkpoint_id - 1, r]));
  } catch (e) {
    console.warn("근처 숙소를 서버에서 못 받았어요:", e.message);
    STAYS = "none";
  }
  renderStays();
}

loadSpotsFromServer();
loadStaysFromServer();
