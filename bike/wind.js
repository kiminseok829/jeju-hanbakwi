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
      <polygon class="wind-island" points="${pts(XY.flat())}"/>
      ${XY.map((seg) => `<polyline class="wind-route" points="${pts(seg)}"/>`).join("")}
      <polyline class="wind-route-glow" points="${pts(XY[i])}"/>
      <polyline class="wind-route-on" points="${pts(XY[i])}"/>
      ${w ? `<line class="wind-link" x1="${cx}" y1="${cy}" x2="${mid[0].toFixed(1)}" y2="${mid[1].toFixed(1)}"/>` : ""}
      ${dots}
      ${arrow}
      ${XY.map((seg, k) => `<polyline class="wind-hit" data-seg="${k}" points="${pts(seg)}"><title>${segName(k)}</title></polyline>`).join("")}
    </svg>
    ${w ? `<div class="wind-bubble">${bubbleHtml(w)}</div>` : ""}`;
  placeFlow(mid);
}

// 바람 입자: 작은 점들이 짧은 꼬리를 끌며 바람이 가는 쪽으로 흐름 (셀수록 빨리).
// 지도 전체가 아니라 고른 구간 가운데(바람을 잰 자리) 둘레에만 — "그 위치의 바람" 으로 읽히게 (2026-12-07 사용자).
// 목적은 "바람 방향" 하나라서 점은 작고 옅게, 개수도 적게 — 지도를 거슬리지 않게 (2026-12-07 사용자가 1번 "입자 흐름" 고름).
// 꼬리는 매 장면 캔버스를 조금씩 지워서 생김(destination-out). 움직임 줄이기 설정이면 아예 그리지 않음.
const flow = { ctx: null, w: 0, h: 0, v: { dx: 0, dy: 0 }, pts: [], cx: 0, cy: 0, r: 60, mid: null };
// 구간 가운데(SVG 좌표) → 지도 상자 안 좌표. 지도를 다시 그릴 때와 크기가 바뀔 때 부름
function placeFlow(mid) {
  if (mid) flow.mid = mid;
  const svg = $("wind-draw").querySelector("svg");
  if (!svg || !flow.mid) return;
  const box = $("wind-map").getBoundingClientRect(), r = svg.getBoundingClientRect();
  flow.cx = r.left - box.left + (flow.mid[0] / MAP_W) * r.width;
  flow.cy = r.top - box.top + (flow.mid[1] / PROJ.height) * r.height;
  flow.r = Math.max(36, r.width * 0.07);
}
function sizeFlow() {
  const c = flow.ctx.canvas, r = $("wind-map").getBoundingClientRect(), d = window.devicePixelRatio || 1;
  c.width = r.width * d; c.height = r.height * d;
  flow.ctx.setTransform(d, 0, 0, d, 0, 0);
  flow.w = r.width; flow.h = r.height;
  placeFlow();
}
// 구간 가운데를 중심으로 한 동그라미 안 아무 데나 (가운데에 조금 더 많이)
function spawn(p) {
  const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * flow.r;
  p.x = flow.cx + Math.cos(a) * d; p.y = flow.cy + Math.sin(a) * d; p.life = 25 + Math.random() * 45;
  return p;
}
function stepFlow() {
  const g = flow.ctx;
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "rgba(0, 0, 0, 0.16)";
  g.fillRect(0, 0, flow.w, flow.h);
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "rgba(235, 244, 255, 0.6)";
  for (const p of flow.pts) {
    p.x += flow.v.dx; p.y += flow.v.dy;
    if (--p.life < 0 || Math.hypot(p.x - flow.cx, p.y - flow.cy) > flow.r * 1.5) spawn(p);
    else g.fillRect(p.x, p.y, 1.2, 1.2);
  }
  requestAnimationFrame(stepFlow);
}
function startFlow(w) {
  flow.v = flowVector(w.direction_deg, w.speed_ms); // 이미 흐르는 중이면 방향·빠르기만 바꿈
  if (flow.ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  flow.ctx = $("wind-flow").appendChild(document.createElement("canvas")).getContext("2d");
  sizeFlow(); // 입자를 뿌리기 전에 크기부터
  new ResizeObserver(sizeFlow).observe($("wind-map")); // 창 크기·휴대전화 카드 때문에 지도 높이가 바뀌어도 맞춤
  flow.pts = Array.from({ length: 30 }, () => spawn({}));
  requestAnimationFrame(stepFlow);
}

// 날씨 배경·바람 입자·나침반. 서버 답이 올 때만 바꿔서, 불러오는 동안 배경이 깜빡이지 않게 합니다.
function setWeather(w) {
  $("wind-sky").className = `wind-sky ${skyClass(w.sky)}`;
  const to = windToDeg(w.direction_deg);
  startFlow(w);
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
