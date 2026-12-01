// 나의 제주 일주 루트 창 — 제주 전체 지도에 날짜별 색으로 구간을 그리고, 이미지·PDF·GPX 로 저장합니다.
// 루트는 주소(?start=0&cuts=2,4,7&date=…)에서 읽고(plan-core.js 의 parseTrip), 한마디는 일정 만들기 창이 남긴 것을 씁니다.

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const N = CHECKPOINTS.length;
const NAMES = CHECKPOINTS.map((c) => c.name);
const trip = parseTrip(location.search, N);
// 주소가 틀렸거나 없으면 2박 3일 예시 루트를 보여 줍니다.
const days = trip.ok ? daysFromCuts(SEGMENTS.map((s) => s.km), trip.start, trip.cuts) : splitDays(SEGMENTS.map((s) => s.km), 3, trip.start);
const TITLE = `나의 제주 일주 · ${tripName(days.length)}`;

// 날짜별 색: style.css 의 --day-1 ~ --day-7 (색은 한곳에서 정함). 이미지로 저장할 때도 써야 해서 실제 색 값으로 읽어 둡니다.
const css = getComputedStyle(document.documentElement);
const DAY_COLORS = [1, 2, 3, 4, 5, 6, 7].map((k) => css.getPropertyValue(`--day-${k}`).trim());
const colorOf = (n) => DAY_COLORS[n % DAY_COLORS.length];

// 일정 만들기 창이 남긴 한마디 (같은 루트일 때만)
const tips = (() => {
  try {
    const saved = JSON.parse(sessionStorage.getItem("bike-trip-tips") || "null");
    if (saved && saved.start === trip.start && String(saved.cuts) === String(trip.cuts)) return saved.tips || [];
  } catch { /* 저장이 막힌 브라우저 */ }
  return [];
})();

const levelOfH = (h) => (h >= 80 ? "오르막" : h >= 40 ? "언덕" : "평지");
const maxHOf = (d) => Math.max(...d.segs.map((i) => SEGMENTS[i].maxH));
function dayLabel(n) {
  if (!trip.date) return `${n + 1}일차`;
  const d = new Date(`${trip.date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${n + 1}일차 · ${d.getMonth() + 1}/${d.getDate()}(${"일월화수목금토"[d.getDay()]})`;
}

// ── 지도 (SVG 글자로 만들어 화면에도, 이미지 저장에도 씁니다) ──
const PROJ = makeProjection(ROUTE.flat());
const XY = ROUTE.map((seg) => seg.map(PROJ.toXY));
const ISLAND = XY.flatMap((s) => s.slice(0, -1));
const MAP_H = PROJ.height; // 너비 MAP_W(600)는 map.js 에 있음
const CENTER = [ISLAND.reduce((a, p) => a + p[0], 0) / ISLAND.length, ISLAND.reduce((a, p) => a + p[1], 0) / ISLAND.length];
const ptsAttr = (list) => list.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
const dayPoints = (d) => d.segs.flatMap((i, k) => (k === 0 ? XY[i] : XY[i].slice(1)));
const FONT = "'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif";

function mapSvg() {
  let routes = "", labels = "", stops = "";
  days.forEach((d, n) => {
    const pts = dayPoints(d);
    routes += `<polyline points="${ptsAttr(pts)}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<polyline points="${ptsAttr(pts)}" fill="none" stroke="${colorOf(n)}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    // 날짜 이름표: 그날 길의 가운데에서 섬 바깥쪽으로 조금 띄움
    const [mx, my] = pts[Math.floor(pts.length / 2)];
    const dx = mx - CENTER[0], dy = my - CENTER[1], len = Math.hypot(dx, dy) || 1;
    const lx = Math.min(MAP_W - 50, Math.max(50, mx + (dx / len) * 34)), ly = Math.min(MAP_H - 14, Math.max(14, my + (dy / len) * 30));
    const text = `${n + 1}일차 ${d.km}km`;
    labels += `<rect x="${(lx - 44).toFixed(1)}" y="${(ly - 12).toFixed(1)}" width="88" height="24" rx="12" fill="${colorOf(n)}"/>` +
      `<text x="${lx.toFixed(1)}" y="${(ly + 5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="${FONT}">${text}</text>`;
  });
  // 묵는 곳(날이 끝나는 인증센터)과 출발·도착
  const clampX = (x) => Math.min(MAP_W - 44, Math.max(44, x)); // 이름이 지도 밖으로 잘리지 않게
  days.slice(0, -1).forEach((d, n) => {
    const [x, y] = XY[d.to][0];
    stops += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="#fff" stroke="${colorOf(n)}" stroke-width="4"/>` +
      `<text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" fill="#222" font-family="${FONT}">${n + 1}</text>` +
      `<text x="${clampX(x).toFixed(1)}" y="${(y - 15).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#333" stroke="#fff" stroke-width="4" paint-order="stroke" font-family="${FONT}">${esc(NAMES[d.to])}</text>`;
  });
  const [sx, sy] = XY[trip.start][0];
  stops += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="11" fill="#222" stroke="#fff" stroke-width="3"/>` +
    `<text x="${sx.toFixed(1)}" y="${(sy + 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="#fff" font-family="${FONT}">🏁</text>` +
    `<text x="${clampX(sx).toFixed(1)}" y="${(sy - 16).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="#222" stroke="#fff" stroke-width="4" paint-order="stroke" font-family="${FONT}">출발·도착 ${esc(NAMES[trip.start])}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_W} ${MAP_H}" role="img" aria-label="${esc(TITLE)} 지도">
    <rect width="${MAP_W}" height="${MAP_H}" fill="#d7eaf7"/>
    <polygon points="${ptsAttr(ISLAND)}" fill="#f6f3ea" stroke="#d9d3c2" stroke-width="2"/>
    ${routes}${labels}${stops}
    <text x="${MAP_W - 8}" y="${MAP_H - 8}" text-anchor="end" font-size="10" fill="#7a8794" font-family="${FONT}">지도 © OpenStreetMap 기여자</text>
  </svg>`;
}

// ── 화면 그리기 ───────────────────────────────────────
function render() {
  $("trip-title").textContent = TITLE;
  $("trip-sub").textContent = `총 ${Math.round(days.reduce((a, d) => a + d.km, 0))}km · ${NAMES[trip.start]} 출발${trip.date ? ` · ${trip.date} 출발` : ""}`;
  $("trip-back").href = `plan.html?days=${days.length}`;
  $("trip-map").innerHTML = mapSvg();
  $("trip-days").innerHTML = days.map((d, n) => {
    const maxH = maxHOf(d);
    return `
      <li style="--c:${colorOf(n)}">
        <span class="trip-day-name">${dayLabel(n)}</span>
        <b>${esc(NAMES[d.from])} → ${esc(NAMES[d.to])}</b>
        <span class="trip-day-meta">${d.km}km · 최고 ${maxH}m · ${levelOfH(maxH)}</span>
        ${tips[n] ? `<span class="trip-day-tip">💬 ${esc(tips[n])}</span>` : ""}
      </li>`;
  }).join("");
  if (!trip.ok) $("trip-note").textContent = "일정 정보가 없어 2박 3일 예시 루트를 보여 줘요. '일정 고치기' 에서 내 일정을 만들어 주세요.";
}

// ── 저장 ─────────────────────────────────────────────
const fileBase = `제주일주_${tripName(days.length).replace(/\s/g, "")}`;
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// 이미지: 제목 + 지도 + 날짜별 목록을 한 장(SVG)으로 만들고 → 캔버스에 그려 → PNG
function posterSvg() {
  const W = 1200, pad = 60, mapW = W - pad * 2, mapH = Math.round(MAP_H * (mapW / MAP_W));
  const top = 150, listTop = top + mapH + 40, rowH = 74;
  const H = listTop + days.length * rowH + 60;
  const rows = days.map((d, n) => {
    const y = listTop + n * rowH;
    const tip = tips[n] ? esc(tips[n].length > 60 ? `${tips[n].slice(0, 59)}…` : tips[n]) : "";
    return `<rect x="${pad}" y="${y}" width="10" height="${rowH - 16}" rx="5" fill="${colorOf(n)}"/>
      <text x="${pad + 26}" y="${y + 22}" font-size="22" font-weight="700" fill="#222" font-family="${FONT}">${esc(dayLabel(n))}  ${esc(NAMES[d.from])} → ${esc(NAMES[d.to])}  ·  ${d.km}km · 최고 ${maxHOf(d)}m</text>
      ${tip ? `<text x="${pad + 26}" y="${y + 50}" font-size="18" fill="#555" font-family="${FONT}">💬 ${tip}</text>` : ""}`;
  }).join("");
  const inner = mapSvg().replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <rect width="${W}" height="${H}" fill="#ffffff"/>
    <text x="${pad}" y="78" font-size="44" font-weight="900" fill="#222" font-family="${FONT}">🚲 ${esc(TITLE)}</text>
    <text x="${pad}" y="118" font-size="22" fill="#666" font-family="${FONT}">${esc($("trip-sub").textContent)}</text>
    <svg x="${pad}" y="${top}" width="${mapW}" height="${mapH}" viewBox="0 0 ${MAP_W} ${MAP_H}">${inner}</svg>
    ${rows}
  </svg>`;
}

function savePng() {
  const svg = posterSvg();
  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.getContext("2d").drawImage(img, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) return note("이미지를 만들지 못했어요. 다른 브라우저로 다시 시도해 주세요.");
      download(blob, `${fileBase}.png`);
      note("🖼️ 이미지를 저장했어요.");
    }, "image/png");
  };
  img.onerror = () => note("이미지를 만들지 못했어요. 다른 브라우저로 다시 시도해 주세요.");
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// PDF: 브라우저 인쇄 창에서 "PDF로 저장" 을 고르면 됩니다. (따로 라이브러리를 쓰지 않으려고) 인쇄용 모양은 style.css 의 @media print
function savePdf() {
  note('📄 인쇄 창에서 대상(프린터)을 "PDF로 저장" 으로 고르세요.');
  setTimeout(() => window.print(), 300);
}

function saveGpx() {
  const gpx = makeGpx(days, ROUTE, NAMES, TITLE);
  download(new Blob([gpx], { type: "application/gpx+xml" }), `${fileBase}.gpx`);
  note("🧭 GPX 파일을 만들었어요. 자전거 내비나 운동 앱에서 '경로 가져오기' 로 열어 보세요.");
}

function note(text) { $("trip-note").textContent = text; }

const SAVERS = { png: savePng, pdf: savePdf, gpx: saveGpx };
function toggleSave(open) {
  $("save-list").hidden = !open;
  $("save-btn").setAttribute("aria-expanded", String(open));
}
$("save-btn").addEventListener("click", (e) => { e.stopPropagation(); toggleSave($("save-list").hidden); });
$("save-list").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { toggleSave(false); SAVERS[b.dataset.save](); }));
document.addEventListener("click", (e) => { if (!$("save-menu").contains(e.target)) toggleSave(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") toggleSave(false); });

render();
