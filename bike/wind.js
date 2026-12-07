// 구간 바람 창(wind.html): 날짜·구간 고르기 → 서버 /bike/wind → 지도 위 말풍선.
// 계산(날짜 목록·말풍선 글)은 wind-core.js, 서버 주소는 remote.js 의 API_URL 을 씁니다.
const $ = (id) => document.getElementById(id);

const N = CHECKPOINTS.length;
const segName = (i) => `${CHECKPOINTS[i].name} → ${CHECKPOINTS[(i + 1) % N].name}`;
const PROJ = makeProjection(ROUTE.flat());
const XY = ROUTE.map((seg) => seg.map(PROJ.toXY));
const pts = (list) => list.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
let askNo = 0; // 빨리 바꿔 고르면 앞의 늦은 답이 덮어쓰지 않게

// 서버에 묻기. 서버가 낸 답(400·404 포함)은 그대로 쓰고, 내 PC 서버가 꺼졌거나 500대면 배포 서버로 한 번 더.
// (remote.js 의 apiGet 은 404 도 "안 됨" 으로 보고 배포 서버로 넘어가서, "예보 없음" 을 바르게 못 보여 줌)
async function windGet(path) {
  if (API_URL !== DEPLOYED_API) {
    try {
      const res = await fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(8000) });
      if (res.status < 500) return res;
    } catch (e) {
      console.warn(`내 PC 서버(${API_URL})가 답하지 않아 배포 서버로 바꿉니다:`, e.message);
    }
    API_URL = DEPLOYED_API;
  }
  return fetch(`${API_URL}${path}`, { signal: AbortSignal.timeout(8000) });
}

function fillPickers() {
  $("wind-date").innerHTML = dateChoices(new Date()).map((d) => `<option value="${d.value}">${d.label}</option>`).join("");
  $("wind-seg").innerHTML = SEGMENTS.map((s, i) => `<option value="${i}">${segName(i)} · ${s.km}km</option>`).join("");
}

// 섬 코스 지도: 모든 구간은 옅게, 고른 구간은 빛나는 파랑, 인증센터는 점.
// 말풍선은 섬 한가운데(비어 있는 곳)에 띄우고, 점선으로 고른 구간의 가운데를 가리킵니다 (구간·이름을 가리지 않게).
// w(서버 답)가 있으면 구간 가운데에 바람이 가는 쪽 화살표도 그림.
function drawMap(i, w) {
  const mid = PROJ.toXY(Object.values(segMid(CHECKPOINTS[i], CHECKPOINTS[(i + 1) % N])));
  const cx = MAP_W / 2, cy = PROJ.height / 2;
  const dots = CHECKPOINTS.map((c, k) => {
    const [x, y] = PROJ.toXY([c.lat, c.lng]);
    const on = k === i || k === (i + 1) % N;
    // 색은 style.css 의 .wind-dot · .wind-label 에서 (색 값은 한 곳에서만 정의)
    return `<circle class="wind-dot${on ? " on" : ""}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 7 : 4.5}"/>`
      + (on ? `<text class="wind-label" x="${x.toFixed(1)}" y="${(y - 13).toFixed(1)}" text-anchor="middle">${c.name}</text>` : "");
  }).join("");
  const arrow = w ? `<g class="wind-arrow" transform="translate(${mid[0].toFixed(1)} ${mid[1].toFixed(1)}) rotate(${windToDeg(w.direction_deg)})"><circle r="15"/><path d="M0 -10 L6 6 L0 2 L-6 6 Z"/></g>` : "";
  $("wind-draw").innerHTML = `
    <svg viewBox="0 0 ${MAP_W} ${PROJ.height}" role="img" aria-label="제주 환상자전거길 지도, ${segName(i)} 구간 표시">
      ${XY.map((seg) => `<polyline class="wind-route" points="${pts(seg)}"/>`).join("")}
      <polyline class="wind-route-glow" points="${pts(XY[i])}"/>
      <polyline class="wind-route-on" points="${pts(XY[i])}"/>
      ${w ? `<line class="wind-link" x1="${cx}" y1="${cy}" x2="${mid[0].toFixed(1)}" y2="${mid[1].toFixed(1)}"/>` : ""}
      ${dots}
      ${arrow}
      ${XY.map((seg, k) => `<polyline class="wind-hit" data-seg="${k}" points="${pts(seg)}"><title>${segName(k)}</title></polyline>`).join("")}
    </svg>
    ${w ? `<div class="wind-bubble">${bubbleHtml(w)}</div>` : ""}`;
}

// 날씨 배경·바람 줄기·나침반. 서버 답이 올 때만 바꿔서, 불러오는 동안 배경이 깜빡이지 않게 합니다.
// 바람 줄기: 바람이 가는 쪽으로 돌린 큰 판 위에서, 끝이 돌돌 말린 "바람 기호" 곡선이 그려지며 지나감 (셀수록 빨리).
// 가는 점선만 흐르면 별똥별·은하수처럼 보여서(2026-12-07 사용자), 누구나 바람으로 읽는 말린 곡선으로 바꿈.
// 짧게: 길면 지렁이처럼 보여서(2026-12-07 사용자) 짧은 획 + 작은 말림
const GUST_PATH = "M2 18 C22 18 40 11 62 14 C72 15 76 7 70 4 C65 2 61 8 66 10";
const STREAKS = Array.from({ length: 16 }, (_, k) => ({
  top: ((k * 37) % 94) + 2, delay: -Math.random() * 8, len: 38 + Math.random() * 26,
}));
function setWeather(w) {
  $("wind-sky").className = `wind-sky ${skyClass(w.sky)}`;
  const to = windToDeg(w.direction_deg);
  $("wind-flow").style.setProperty("--flow-dur", `${flowSeconds(w.speed_ms)}s`);
  $("wind-flow").innerHTML = `<div class="flow-board" style="transform:translate(-50%,-50%) rotate(${to - 90}deg)">${
    STREAKS.map((s) => `<svg class="gust" viewBox="0 0 80 24" style="top:${s.top.toFixed(1)}%;width:${s.len.toFixed(0)}px;animation-delay:${s.delay.toFixed(2)}s"><path d="${GUST_PATH}" pathLength="100" style="animation-delay:${s.delay.toFixed(2)}s"/></svg>`).join("")}</div>`;
  $("wind-compass").hidden = false;
  $("wind-compass").innerHTML = `<span class="dial"><b>N</b><svg viewBox="-20 -20 40 40" style="transform:rotate(${to}deg)"><path d="M0 -14 L7 8 L0 3 L-7 8 Z"/></svg></span>`
    + `<span class="txt"><b>${w.direction_name} ${w.speed_ms}m/s</b><small>화살표 = 바람이 가는 쪽</small></span>`;
}

function bubbleHtml(w) {
  const t = bubbleText(w);
  return `<b class="wind-head">${t.head}</b>${t.gust ? `<span class="wind-gust">${t.gust}</span>` : ""}`
    + `<span class="wind-rel rel-${w.relative}">${t.rel}</span><small>${t.sub}</small>`;
}

function setStatus(text) { $("wind-status").textContent = text; }

async function show() {
  const i = Number($("wind-seg").value), day = $("wind-date").value;
  const no = ++askNo;
  drawMap(i, null);
  setStatus("바람을 불러오는 중…");
  try {
    const res = await windGet(`/bike/wind?segment_id=${i + 1}&date=${day}`);
    if (no !== askNo) return;
    const body = await res.json().catch(() => ({}));
    if (res.status === 404 && body.detail && body.detail !== "Not Found" && !body.detail.includes("구간")) {
      setStatus("아직 그날 예보가 없어요. 다른 날을 골라 보세요.");
      return;
    }
    if (!res.ok) throw new Error(`서버 응답 ${res.status}`);
    drawMap(i, body);
    setWeather(body);
    setStatus("");
    $("wind-source").textContent = sourceNote(body.source);
  } catch (e) {
    if (no !== askNo) return;
    console.warn("바람을 불러오지 못함:", e.message);
    setStatus("서버에 연결하지 못했어요. 잠시 뒤 다시 골라 보세요.");
  }
}

fillPickers();
$("wind-source").textContent = sourceNote("open-meteo-kma");
$("wind-date").addEventListener("change", show);
$("wind-seg").addEventListener("change", show);

// 지도에서 구간 고르기: 마우스를 올리면(휴대전화는 누르면) 그 구간이 골라지고 바람을 불러옴.
// 지도를 가로질러 지나가기만 해도 구간마다 서버에 묻지 않게, 0.2초 머문 구간만 고름.
// 지도는 고를 때마다 새로 그려서, 매번 다는 대신 바깥 상자(#wind-map)에 한 번만 답니다.
let hoverTimer = 0;
function pickSeg(k) {
  if (String(k) === $("wind-seg").value) return;
  $("wind-seg").value = String(k);
  show();
}
$("wind-map").addEventListener("pointerover", (e) => {
  const hit = e.target.closest(".wind-hit");
  clearTimeout(hoverTimer);
  if (hit) hoverTimer = setTimeout(() => pickSeg(hit.dataset.seg), 200);
});
$("wind-map").addEventListener("pointerleave", () => clearTimeout(hoverTimer));
$("wind-map").addEventListener("click", (e) => {
  const hit = e.target.closest(".wind-hit");
  if (hit) { clearTimeout(hoverTimer); pickSeg(hit.dataset.seg); }
});
show();
