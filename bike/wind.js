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

// 섬 코스 지도: 모든 구간은 옅게, 고른 구간은 굵은 주황, 인증센터는 점. 말풍선은 그 위에 HTML 로 띄움
// (섬 위쪽 구간은 말풍선이 지도 밖으로 넘치지 않게 점 아래에 — below)
function drawMap(i, bubbleHtml) {
  const mid = PROJ.toXY(Object.values(segMid(CHECKPOINTS[i], CHECKPOINTS[(i + 1) % N])));
  const dots = CHECKPOINTS.map((c, k) => {
    const [x, y] = PROJ.toXY([c.lat, c.lng]);
    const on = k === i || k === (i + 1) % N;
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 7 : 5}" fill="${on ? "var(--orange)" : "#fff"}" stroke="${on ? "#fff" : "var(--gray)"}" stroke-width="2.5"/>`
      + (on ? `<text x="${x.toFixed(1)}" y="${(y - 12).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="700" fill="var(--ink)" stroke="#fff" stroke-width="5" paint-order="stroke">${c.name}</text>` : "");
  }).join("");
  $("wind-map").innerHTML = `
    <svg viewBox="0 0 ${MAP_W} ${PROJ.height}" role="img" aria-label="제주 환상자전거길 지도, ${segName(i)} 구간 표시">
      ${XY.map((seg) => `<polyline points="${pts(seg)}" fill="none" stroke="var(--line)" stroke-width="5" stroke-linejoin="round"/>`).join("")}
      <polyline points="${pts(XY[i])}" fill="none" stroke="var(--orange)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      ${dots}
      ${XY.map((seg, k) => `<polyline class="wind-hit" data-seg="${k}" points="${pts(seg)}"><title>${segName(k)}</title></polyline>`).join("")}
    </svg>
    ${bubbleHtml ? `<div class="wind-bubble${mid[1] < PROJ.height * 0.45 ? " below" : ""}" style="left:${((mid[0] / MAP_W) * 100).toFixed(1)}%;top:${((mid[1] / PROJ.height) * 100).toFixed(1)}%">${bubbleHtml}</div>` : ""}`;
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
  drawMap(i, "");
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
    drawMap(i, bubbleHtml(body));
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
