// 제주환상자전거길 루트 창 — A4 가로 한 장(제목 → 날짜별 상자 한 줄 → 지도)을 그리고, 같은 한 장을 이미지·PDF 로 저장합니다.
// 루트는 주소(?start=0&stops=S033,C3,…&date=…)에서 읽고(plan-core.js 의 parseTrip), 한마디는 일정 만들기 창이 남긴 것을 씁니다.
// 하루는 인증센터만이 아니라 길 위의 이름 있는 곳(쉼터·포구 등)에서도 끝납니다.

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const N = CHECKPOINTS.length;
const NAMES = CHECKPOINTS.map((c) => c.name);
const KM = SEGMENTS.map((s) => s.km);
const trip = parseTrip(location.search, N);
const LOOP = buildLoop(ROUTE, KM, trip.start);
const STOPS = makeStops(LOOP, KM, trip.start, CHECKPOINTS, placesFrom(SPOTS, LANDMARKS));
// 주소의 멈출 곳으로 날짜를 만들고, 주소가 틀렸거나 없으면 2박 3일 예시 루트를 보여 줍니다. (멈출 곳이 없으면 당일 일주)
const fromUrl = trip.ok ? (trip.ids.length ? normalizeAiStops(trip.ids.map((to) => ({ to })), STOPS) : daysFromEnds(STOPS, [STOPS.length - 1])) : null;
const days = fromUrl || splitFree(STOPS, 3);
const BRAND = "제주환상자전거길";                       // 제목: 제주 자전거길을 알릴 때 쓰는 이름
const TITLE = `${BRAND} · ${tripName(days.length)}`;
const TOTAL_KM = Math.round(days.reduce((a, d) => a + d.km, 0));

// 날짜별 색: style.css 의 --day-1 ~ --day-7 (색은 한곳에서 정함). 이미지로 저장할 때도 써야 해서 실제 색 값으로 읽어 둡니다.
const css = getComputedStyle(document.documentElement);
const DAY_COLORS = [1, 2, 3, 4, 5, 6, 7].map((k) => css.getPropertyValue(`--day-${k}`).trim());
// 7일이 넘으면 8일째부터는 색상환을 황금각(137.5도)씩 돌려 옆날과 겹치지 않는 색을 만듭니다.
const colorOf = (n) => (n < DAY_COLORS.length ? DAY_COLORS[n] : `hsl(${Math.round((n * 137.5 + 20) % 360)}, 62%, 45%)`);

// 일정 만들기 창이 남긴 한마디 (같은 루트일 때만)
const tips = (() => {
  try {
    const saved = JSON.parse(sessionStorage.getItem("bike-trip-tips") || "null");
    if (saved && saved.start === trip.start && String(saved.ids) === String(trip.ids)) return saved.tips || [];
  } catch { /* 저장이 막힌 브라우저 */ }
  return [];
})();

const levelOfH = (h) => (h >= 80 ? "오르막" : h >= 40 ? "언덕" : "평지");
const maxHOf = (d) => maxHeightBetween(SEGMENTS, trip.start, d.fromKm, d.toKm);
function dateOf(n) {
  if (!trip.date) return null;
  const d = new Date(`${trip.date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getMonth() + 1}/${d.getDate()}(${"일월화수목금토"[d.getDay()]})`;
}
const dayLabel = (n) => (dateOf(n) ? `${n + 1}일차 · ${dateOf(n)}` : `${n + 1}일차`);
const subLine = () => [tripName(days.length), `${TOTAL_KM}km`, `${NAMES[trip.start]} 출발`,
  trip.date ? (days.length > 1 ? `${dateOf(0)} ~ ${dateOf(days.length - 1)}` : dateOf(0)) : ""].filter(Boolean).join(" · ");

// ── 섬 지도 (600 × MAP_H 그림, 한 장 안에 끼워 넣음) ─────────
const PROJ = makeProjection(ROUTE.flat());
const XY = ROUTE.map((seg) => seg.map(PROJ.toXY));
const ISLAND = XY.flatMap((s) => s.slice(0, -1));
const MAP_H = PROJ.height; // 너비 MAP_W(600)는 map.js 에 있음
const CENTER = [ISLAND.reduce((a, p) => a + p[0], 0) / ISLAND.length, ISLAND.reduce((a, p) => a + p[1], 0) / ISLAND.length];
const ptsAttr = (list) => list.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
const dayPoints = (d) => sliceLoop(LOOP, d.fromKm, d.toKm).map(PROJ.toXY);
const FONT = "'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
const halo = 'stroke="#fff" stroke-width="4" paint-order="stroke"';

function islandSvg() {
  let routes = "", labels = "", stops = "";
  const clampX = (x) => Math.min(MAP_W - 44, Math.max(44, x)); // 이름이 지도 밖으로 잘리지 않게
  const many = days.length > 8;   // 날이 많으면 지도 위 글자를 줄여 겹치지 않게
  days.forEach((d, n) => {
    const pts = dayPoints(d);
    routes += `<polyline points="${ptsAttr(pts)}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<polyline points="${ptsAttr(pts)}" fill="none" stroke="${colorOf(n)}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (many) return;
    // 날짜 이름표: 그날 길의 가운데에서 섬 바깥쪽으로 조금 띄움
    const [mx, my] = pts[Math.floor(pts.length / 2)];
    const dx = mx - CENTER[0], dy = my - CENTER[1], len = Math.hypot(dx, dy) || 1;
    const lx = Math.min(MAP_W - 46, Math.max(46, mx + (dx / len) * 34)), ly = Math.min(MAP_H - 14, Math.max(14, my + (dy / len) * 30));
    labels += `<rect x="${(lx - 44).toFixed(1)}" y="${(ly - 12).toFixed(1)}" width="88" height="24" rx="12" fill="${colorOf(n)}"/>` +
      `<text x="${lx.toFixed(1)}" y="${(ly + 5).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff" font-family="${FONT}">${n + 1}일차 ${d.km}km</text>`;
  });
  // 묵는 곳(날이 끝나는 곳)과 출발·도착
  days.slice(0, -1).forEach((d, n) => {
    const [x, y] = PROJ.toXY(pointAt(LOOP, d.toKm));
    stops += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10" fill="#fff" stroke="${colorOf(n)}" stroke-width="4"/>` +
      `<text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" fill="#222" font-family="${FONT}">${n + 1}</text>` +
      (days.length <= 12 ? `<text x="${clampX(x).toFixed(1)}" y="${(y - 15).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="#333" ${halo} font-family="${FONT}">${esc(d.to.name)}</text>` : "");
  });
  const [sx, sy] = XY[trip.start][0];
  stops += `<circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="11" fill="#222" stroke="#fff" stroke-width="3"/>` +
    `<text x="${sx.toFixed(1)}" y="${(sy + 4).toFixed(1)}" text-anchor="middle" font-size="11" fill="#fff" font-family="${FONT}">🏁</text>` +
    `<text x="${clampX(sx).toFixed(1)}" y="${(sy - 16).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="800" fill="#222" ${halo} font-family="${FONT}">출발·도착 ${esc(NAMES[trip.start])}</text>`;
  return `<polygon points="${ptsAttr(ISLAND)}" fill="#f6f3ea" stroke="#d9d3c2" stroke-width="2"/>${routes}${labels}${stops}`;
}

// ── A4 가로 한 장 (화면·이미지·PDF 가 모두 이것을 씀) ─────────
// 297 × 210mm 비율을 1754 × 1240 칸(150dpi)으로 그립니다.
// 위에서부터: 작은 제목 → 날짜별 상자 한 줄(가로) → 지도. 저장용이라 AI 한마디는 넣지 않습니다.
const SHEET = { w: 1754, h: 1240, pad: 36 };

const BOX_GAP = 16, ROW_GAP = 12;
// 상자 배치: 7일까지는 한 줄, 21일까지는 한 줄에 7개 이하, 그보다 많으면 10개 이하씩 여러 줄.
// 줄마다 개수를 고르게 나눠(15일 → 5·5·5) 마지막 줄에 하나만 남지 않게 합니다.
const ROWS = Math.ceil(days.length / (days.length <= 21 ? 7 : 10));
const PER_ROW = Math.ceil(days.length / ROWS);
const boxWidth = (rowW) => Math.min(420, (rowW - BOX_GAP * (PER_ROW - 1)) / PER_ROW); // 날이 적으면 너무 넓어지지 않게
// 구간 이름: 한 줄에 들어가면 크게, 아니면 조금 작게 두 줄로 (여러 줄 배치에서는 한 줄로 줄임)
function routeLines(d, textW, maxLines = 2) {
  const route = `${d.from.name} → ${d.to.name}`;
  const size = textWidth(route, 24) <= textW ? 24 : maxLines > 1 ? 21 : 19;
  if (textWidth(route, size) <= textW) return { size, lines: [route] };
  // 한 줄에 다 안 들어가면: 두 줄로, 한 줄뿐이면 도착지만 (출발지는 전날 도착지라 앞 상자에 있음)
  return maxLines > 1 ? { size, lines: wrapText(route, textW, size, maxLines) } : { size, lines: [fitText(`→ ${d.to.name}`, textW, size)] };
}

// 상자 크기 세 가지: 크게(7일까지, 한 줄) / 작게(8~21일) / 아주 작게(22일부터: 날짜·km 한 줄 + 구간 한 줄)
function boxStyle(rowW) {
  if (ROWS === 1) {
    const twoLine = days.some((d) => routeLines(d, boxWidth(rowW) - 46).lines.length > 1);
    return { size: "large", h: twoLine ? 156 : 128 };
  }
  return days.length <= 21 ? { size: "small", h: 108 } : { size: "tiny", h: 76 };
}

function dayBoxes(x, y, rowW, style) {
  const boxW = boxWidth(rowW), boxH = style.h, textW = boxW - 46;
  return days.map((d, k) => {
    const bx = x + (k % PER_ROW) * (boxW + BOX_GAP), by = y + Math.floor(k / PER_ROW) * (boxH + ROW_GAP);
    const maxH = maxHOf(d);
    const frame = `
      <rect x="${bx.toFixed(1)}" y="${by}" width="${boxW.toFixed(1)}" height="${boxH}" rx="16" fill="#fff" stroke="#c9dbe9" stroke-width="2"/>
      <rect x="${bx.toFixed(1)}" y="${by}" width="10" height="${boxH}" rx="5" fill="${colorOf(k)}"/>`;
    const text = (tx, ty, size, weight, fill, t) =>
      `<text x="${(bx + tx).toFixed(1)}" y="${ty}" font-size="${size}" font-weight="${weight}" fill="${fill}" font-family="${FONT}">${esc(t)}</text>`;
    if (style.size === "tiny") {
      const head = `${dayLabel(k)} · ${d.km}km`;
      const full = `${d.from.name} → ${d.to.name}`; // 좁으면 도착지만 (출발지는 앞 상자의 도착지)
      const route = textWidth(full, 16) <= textW ? full : fitText(`→ ${d.to.name}`, textW, 16);
      return frame + text(24, by + 30, textWidth(head, 16) <= textW ? 16 : 14, 700, colorOf(k), head) + text(24, by + 56, 16, 700, "#1d2a36", route);
    }
    const { size, lines } = routeLines(d, textW, style.size === "small" ? 1 : 2);
    // 거리·고도 줄: 상자가 좁으면 글자를 줄이고, 그래도 넘치면 난이도 낱말은 뺌 (색 막대·지도에서 보임)
    const full = `${d.km}km · 최고 ${maxH}m · ${levelOfH(maxH)}`, short = `${d.km}km · 최고 ${maxH}m`;
    const meta = textWidth(full, 18) <= textW ? { text: full, size: 18 }
      : textWidth(full, 15) <= textW ? { text: full, size: 15 } : { text: short, size: 15 };
    return frame + text(28, by + 34, 18, 700, colorOf(k), dayLabel(k)) +
      lines.map((t, j) => text(28, by + 66 + j * 28, size, 800, "#1d2a36", t)).join("") +
      text(28, by + boxH - 20, meta.size, 400, "#6b7680", meta.text);
  }).join("");
}

function sheetSvg() {
  const { w, h, pad } = SHEET;
  const panelW = w - pad * 2, panelH = h - pad * 2, inX = pad + 40, inW = panelW - 80;
  // 제목 아래 날짜 상자: 날 수에 따라 한 줄~여러 줄, 그 아래 남은 칸이 지도
  const style = boxStyle(inW);
  const boxY = pad + 126, boxesH = ROWS * style.h + (ROWS - 1) * ROW_GAP;
  const mapTop = boxY + boxesH + 24, mapBottom = pad + panelH - 44;

  // 지도: 상자 줄 아래 남은 칸에 섬을 꽉 차게
  const s = Math.min(inW / MAP_W, (mapBottom - mapTop) / MAP_H);
  const iw = MAP_W * s, ih = MAP_H * s;
  const ix = pad + (panelW - iw) / 2, iy = mapTop + (mapBottom - mapTop - ih) / 2;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(TITLE)} 루트">
    <rect width="${w}" height="${h}" fill="#ffffff"/>
    <rect x="${pad}" y="${pad}" width="${panelW}" height="${panelH}" rx="28" fill="#d7eaf7"/>
    <circle cx="${inX + 22}" cy="${pad + 60}" r="24" fill="#f47a20"/>
    <text x="${inX + 22}" y="${pad + 69}" text-anchor="middle" font-size="24" font-family="${FONT}">🚲</text>
    <text x="${inX + 60}" y="${pad + 60}" font-size="34" font-weight="900" fill="#1d2a36" font-family="${FONT}">${BRAND}</text>
    <text x="${inX + 60}" y="${pad + 94}" font-size="21" font-weight="500" fill="#4a5a68" font-family="${FONT}">${esc(subLine())}</text>
    ${dayBoxes(inX, boxY, inW, style)}
    <g transform="translate(${ix.toFixed(1)} ${iy.toFixed(1)}) scale(${s.toFixed(4)})">${islandSvg()}</g>
    <text x="${pad + panelW - 24}" y="${pad + panelH - 20}" text-anchor="end" font-size="16" fill="#6f7f8d" font-family="${FONT}">지도 © OpenStreetMap 기여자 · 거리는 공식 코스 안내 기준</text>
  </svg>`;
}

// ── 화면 그리기 ───────────────────────────────────────
function render() {
  document.title = `${TITLE} — 제주 자전거 한 바퀴`;
  $("trip-title").textContent = TITLE;
  $("trip-back").href = `plan.html?days=${days.length}`;
  $("trip-sheet").innerHTML = sheetSvg();
  // 휴대전화처럼 좁은 화면에서는 한 장이 작아 글이 안 보이므로, 아래에 날짜별 상자를 한 번 더 크게(한마디 포함) 보여 줍니다.
  $("trip-days").innerHTML = days.map((d, n) => {
    const maxH = maxHOf(d);
    return `
      <li style="--c:${colorOf(n)}">
        <span class="trip-day-name">${dayLabel(n)}</span>
        <b>${esc(d.from.name)} → ${esc(d.to.name)}</b>
        <span class="trip-day-meta">${d.km}km · 최고 ${maxH}m · ${levelOfH(maxH)}</span>
        ${tips[n] ? `<span class="trip-day-tip">💬 ${esc(tips[n])}</span>` : ""}
      </li>`;
  }).join("");
  if (!fromUrl) note("일정 정보가 없거나 맞지 않아 2박 3일 예시 루트를 보여 줘요. '일정 고치기' 에서 내 일정을 만들어 주세요.");
}

// ── 저장: 이미지·PDF 는 화면에 보이는 한 장 그대로 ─────────
const fileBase = `${BRAND}_${tripName(days.length).replace(/\s/g, "")}`;
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// 이미지: 한 장(SVG) → 캔버스 → PNG (A4 가로 1754 × 1240)
function sheetPng() {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = SHEET.w;
      canvas.height = SHEET.h;
      canvas.getContext("2d").drawImage(img, 0, 0);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("toBlob"))), "image/png");
    };
    img.onerror = () => reject(new Error("image"));
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sheetSvg())}`;
  });
}
async function savePng() {
  try {
    download(await sheetPng(), `${fileBase}.png`);
    note("🖼️ 이미지를 저장했어요. (A4 가로)");
  } catch {
    note("이미지를 만들지 못했어요. 다른 브라우저로 다시 시도해 주세요.");
  }
}

// PDF: 인쇄 창에서 "PDF로 저장" 을 고르면 됩니다. 인쇄할 때는 한 장만 A4 가로로 (style.css 의 @media print, @page)
function savePdf() {
  note('📄 인쇄 창에서 대상(프린터)을 "PDF로 저장" 으로 고르세요. 용지는 A4 가로로 맞춰 둘게요.');
  setTimeout(() => window.print(), 300);
}

function saveGpx() {
  const gpx = makeGpx(days, LOOP, TITLE);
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
