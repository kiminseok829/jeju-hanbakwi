// 첫 화면 두 번째 배너의 "AI 일정 예시" 지도(images/slides/plan-example.svg)를 만듭니다.
//
// 실행:  node bike/tools/make_plan_example.js
//
// 실제 자전거길 좌표(route.js)를 plan-core.js 의 계산으로 3박 4일(인증센터에서 하루 마침)로 나눠
// 날마다 다른 색으로 그립니다. AI 일정 창(plan.html)이 처음 보여 주는 나누기와 같습니다.
// 직접 그린 그림이라 지도 사진의 저작권 걱정이 없습니다. 자료가 바뀌면 다시 실행하세요.

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const BIKE = path.join(__dirname, "..");
const DAYS = 4; // 3박 4일
const COLORS = ["#F26B1D", "#0F766E", "#7C4DFF", "#2F9BD6", "#E2483D", "#3BB273"];

// 화면용 파일(const 로 값을 정의)을 한 상자 안에서 차례로 읽습니다.
const box = {};
vm.createContext(box);
for (const f of ["data.js", "route.js", "plan-core.js"]) {
  vm.runInContext(fs.readFileSync(path.join(BIKE, f), "utf8"), box, { filename: f });
}
const { CHECKPOINTS, SEGMENTS, ROUTE, buildLoop, makeStops, splitDefault, sliceLoop, tripName } = vm.runInContext(
  "({ CHECKPOINTS, SEGMENTS, ROUTE, buildLoop, makeStops, splitDefault, sliceLoop, tripName })", box);

const segKm = SEGMENTS.map((s) => s.km);
const loop = buildLoop(ROUTE, segKm, 0);
const stops = makeStops(loop, segKm, 0, CHECKPOINTS, []); // 인증센터만 (하루는 인증센터에서 마침)
const plan = splitDefault(stops, DAYS);

// ── 위도·경도 → 그림 좌표 (왼쪽에 지도, 오른쪽에 날짜 목록) ─────
const W = 1000, H = 460;
const MAP = { x: 30, y: 40, w: 600, h: 380 };
const all = ROUTE.flat();
const lat0 = (Math.min(...all.map((p) => p[0])) + Math.max(...all.map((p) => p[0]))) / 2;
const cos = Math.cos((lat0 * Math.PI) / 180);
const xs = all.map((p) => p[1] * cos), ys = all.map((p) => -p[0]);
const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
const scale = Math.min(MAP.w / (maxX - minX), MAP.h / (maxY - minY));
const offX = MAP.x + (MAP.w - (maxX - minX) * scale) / 2, offY = MAP.y + (MAP.h - (maxY - minY) * scale) / 2;
const xy = ([lat, lng]) => [offX + (lng * cos - minX) * scale, offY + (-lat - minY) * scale];
const pts = (list) => list.map((p) => xy(p).map((v) => v.toFixed(1)).join(",")).join(" ");

const FONT = "Pretendard, 'Noto Sans KR', 'Malgun Gothic', sans-serif";
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const routes = plan.map((d, k) =>
  `<polyline points="${pts(sliceLoop(loop, d.fromKm, d.toKm))}" fill="none" stroke="${COLORS[k]}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`);

// 날마다 끝나는 곳: 번호 동그라미 + 이름
const ends = plan.map((d, k) => {
  const [x, y] = xy([CHECKPOINTS[Number(d.to.id.slice(1))].lat, CHECKPOINTS[Number(d.to.id.slice(1))].lng]);
  if (k === plan.length - 1) return ""; // 마지막 날은 출발점으로 돌아옴 (출발 표시와 겹침)
  const below = y < offY + 60; // 위쪽 끝에 있으면 이름을 아래로
  const right = x > MAP.x + MAP.w - 90; // 오른쪽 끝이면 이름을 왼쪽에 (길과 겹치지 않게)
  const label = right
    ? `<text x="${(x - 24).toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="end" font-size="15" font-weight="700" fill="#1F2430">${esc(d.to.name)}</text>`
    : `<text x="${x.toFixed(1)}" y="${(below ? y + 38 : y - 24).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="700" fill="#1F2430">${esc(d.to.name)}</text>`;
  return `<g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" fill="#fff" stroke="${COLORS[k]}" stroke-width="5"/>
  <text x="${x.toFixed(1)}" y="${(y + 6).toFixed(1)}" text-anchor="middle" font-size="16" font-weight="800" fill="${COLORS[k]}">${k + 1}</text>
  ${label}</g>`;
});
const [sx, sy] = xy([CHECKPOINTS[0].lat, CHECKPOINTS[0].lng]);
const start = `<g><circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="11" fill="#1F2430"/>
  <text x="${sx.toFixed(1)}" y="${(sy - 22).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="800" fill="#1F2430">출발·도착 ${esc(CHECKPOINTS[0].name)}</text></g>`;

// 한라산 (방향 감을 잡게 가운데에 작은 산)
const [hx, hy] = xy([33.3617, 126.5292]);
const halla = `<path d="M${hx - 34} ${hy + 14} L${hx} ${hy - 22} L${hx + 34} ${hy + 14} Z" fill="#DDE5E1"/>
  <text x="${hx}" y="${hy + 36}" text-anchor="middle" font-size="13" fill="#8A93A0">한라산</text>`;

// 오른쪽 목록
const LX = 660;
const list = plan.map((d, k) => {
  const y = 150 + k * 62;
  return `<rect x="${LX}" y="${y - 22}" width="8" height="40" rx="4" fill="${COLORS[k]}"/>
  <text x="${LX + 22}" y="${y - 4}" font-size="15" font-weight="800" fill="${COLORS[k]}">${k + 1}일차 · ${d.km}km</text>
  <text x="${LX + 22}" y="${y + 17}" font-size="15" fill="#1F2430">${esc(d.from.name)} → ${esc(d.to.name)}</text>`;
});

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="AI 일정 예시: ${tripName(DAYS)}를 날마다 다른 색으로 나눈 제주 환상자전거길 지도" font-family="${FONT}">
<!-- make_plan_example.js 로 만든 그림입니다. 손으로 고치지 말고 스크립트를 고쳐 다시 실행하세요. -->
${halla}
${routes.join("\n")}
${start}
${ends.join("\n")}
<text x="${LX}" y="62" font-size="14" font-weight="700" fill="#F26B1D">AI 일정 예시</text>
<text x="${LX}" y="96" font-size="28" font-weight="900" fill="#1F2430">${tripName(DAYS)} · ${Math.round(plan.reduce((a, d) => a + d.km, 0))}km</text>
${list.join("\n")}
<text x="${LX}" y="${150 + plan.length * 62}" font-size="14" fill="#6B7280">날마다 한마디도 붙여 줘요 ✨</text>
</svg>
`;
const out = path.join(BIKE, "images", "slides", "plan-example.svg");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, svg);
console.log(`${out} — ${plan.map((d) => `${d.to.name} ${d.km}km`).join(" / ")}`);
