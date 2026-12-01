// 일정 만들기 계산 (화면을 만지지 않는 순수 함수만) — plan.js·trip.js 가 씁니다.
//
// 한 바퀴를 "출발점에서 몇 km" 인 한 줄로 보고, 하루는 그 줄 위의 이름 있는 곳(인증센터·쉼터·포구·오름)에서 끝납니다.
// (2026-12-01 까지는 인증센터에서만 끝나게 했지만, 쉬고 싶은 곳에서 멈출 수 있게 바꿈)
//
// 왜 AI 가 아니라 계산으로?
//   "어디서 하루를 끊을지" 는 거리만 알면 정확히 정할 수 있고, AI 는 덧셈·나누기를 자주 틀립니다.
//   그래서 나누기는 여기서 하고, AI 는 말의 종류와 한마디만 맡깁니다.

const COS_LAT = Math.cos((33.4 * Math.PI) / 180);
const toXYkm = (lat, lng) => [lng * 111.2 * COS_LAT, lat * 111.2];
const round1 = (v) => Math.round(v * 10) / 10;

// ── 한 바퀴 선 ─────────────────────────────────────────
// route: 구간 i(인증센터 i → i+1)의 [[위도, 경도], …], segKms: 구간별 공식 km.
// 출발 인증센터(start)부터 달리는 순서로 점을 잇고, 점마다 "출발점에서 몇 km" 를 붙입니다.
// 지도 위 길이는 공식 거리와 조금 달라서, 구간마다 공식 km 에 맞게 늘이거나 줄입니다.
function buildLoop(route, segKms, start) {
  const n = segKms.length;
  const points = [];
  let base = 0;
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    const poly = route[i];
    const cum = [0];
    for (let j = 1; j < poly.length; j++) {
      const [ax, ay] = toXYkm(...poly[j - 1]), [bx, by] = toXYkm(...poly[j]);
      cum.push(cum[j - 1] + Math.hypot(bx - ax, by - ay));
    }
    const scale = segKms[i] / (cum[cum.length - 1] || 1);
    poly.forEach(([lat, lng], j) => {
      if (k > 0 && j === 0) return; // 구간이 만나는 점은 한 번만
      points.push({ lat, lng, km: base + cum[j] * scale, seg: i });
    });
    base += segKms[i];
  }
  return { points, total: base };
}

// 어떤 곳(위도, 경도)이 한 바퀴 선의 몇 km 지점인지, 길에서 얼마나 떨어졌는지(off, km)
function locate(loop, lat, lng) {
  const p = toXYkm(lat, lng);
  let best = { km: 0, off: Infinity };
  for (let j = 1; j < loop.points.length; j++) {
    const a = loop.points[j - 1], b = loop.points[j];
    const A = toXYkm(a.lat, a.lng), B = toXYkm(b.lat, b.lng);
    const vx = B[0] - A[0], vy = B[1] - A[1];
    const t = Math.max(0, Math.min(1, ((p[0] - A[0]) * vx + (p[1] - A[1]) * vy) / (vx * vx + vy * vy || 1)));
    const off = Math.hypot(A[0] + t * vx - p[0], A[1] + t * vy - p[1]);
    if (off < best.off) best = { km: a.km + t * (b.km - a.km), off };
  }
  return best;
}

// km 지점의 [위도, 경도]
function pointAt(loop, km) {
  const pts = loop.points;
  if (km <= 0) return [pts[0].lat, pts[0].lng];
  for (let j = 1; j < pts.length; j++) {
    if (pts[j].km >= km) {
      const a = pts[j - 1], b = pts[j], t = (km - a.km) / (b.km - a.km || 1);
      return [a.lat + t * (b.lat - a.lat), a.lng + t * (b.lng - a.lng)];
    }
  }
  const last = pts[pts.length - 1];
  return [last.lat, last.lng];
}

// fromKm ~ toKm 사이의 길 [[위도, 경도], …] (지도·GPX 용)
function sliceLoop(loop, fromKm, toKm) {
  const inside = loop.points.filter((p) => p.km > fromKm && p.km < toKm).map((p) => [p.lat, p.lng]);
  return [pointAt(loop, fromKm), ...inside, pointAt(loop, toKm)];
}

// ── 멈출 수 있는 곳 ────────────────────────────────────
// checkpoints: [{name, lat, lng}], places: [{id, name, lat, lng, kind}] (쉼터·포구·오름 등)
// 길에서 maxOff km 안의 곳만, 출발·도착(인증센터) 바로 옆은 빼고, 이름이 같으면 길에 더 가까운 하나만.
// 돌려주는 값: km 순서의 [{id, name, kind, km}]. 처음은 출발(0km), 마지막은 한 바퀴 끝(출발 인증센터).
function makeStops(loop, segKms, start, checkpoints, places, maxOff = 2) {
  const n = segKms.length;
  const stops = [];
  let km = 0;
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    stops.push({ id: `C${i}`, name: checkpoints[i].name, kind: "cp", km });
    km += segKms[i];
  }
  const byName = new Map();
  for (const pl of places) {
    const at = locate(loop, pl.lat, pl.lng);
    if (at.off > maxOff || at.km < 0.3 || at.km > loop.total - 0.3) continue;
    const prev = byName.get(pl.name);
    if (!prev || at.off < prev.off) byName.set(pl.name, { id: String(pl.id), name: pl.name, kind: pl.kind, km: at.km, off: at.off });
  }
  const cpNames = new Set(checkpoints.map((c) => c.name));
  for (const s of byName.values()) if (!cpNames.has(s.name)) stops.push({ id: s.id, name: s.name, kind: s.kind, km: s.km });
  stops.sort((a, b) => a.km - b.km);
  stops.push({ id: `C${start}`, name: checkpoints[start].name, kind: "cp", km: loop.total, end: true });
  return stops;
}

// 멈출 곳 후보: 쉼터 전부 + 포구·항 (오름 꼭대기는 하루를 마치기에 어색해서 뺌). id 는 쉼터 id, 랜드마크는 L+순번(원래 목록 기준)
function placesFrom(spots, landmarks) {
  return [
    ...spots.map((s) => ({ id: s.id, name: s.name, lat: s.lat, lng: s.lng, kind: s.kind })),
    ...landmarks.map((m, k) => ({ id: `L${k}`, name: m.name, lat: m.lat, lng: m.lng, kind: m.kind })).filter((m) => m.kind === "port"),
  ];
}

// ── 날짜별 일정 ────────────────────────────────────────
// ends: 날마다 끝나는 곳의 stops 번호 (커지는 순서, 마지막은 한 바퀴 끝)
// 돌려주는 값: [{ day, from, to, fromKm, toKm, km, tip }]  (from·to 는 stop)
function daysFromEnds(stops, ends) {
  let prev = 0;
  return ends.map((e, d) => {
    const day = { day: d + 1, from: stops[prev], to: stops[e], fromKm: stops[prev].km, toKm: stops[e].km, km: round1(stops[e].km - stops[prev].km), tip: "" };
    prev = e;
    return day;
  });
}

// stops[a] 에서 stops[b] 까지를 k 일로 가장 고르게 나눈 "끝나는 곳 번호들"(마지막은 b).
// ① 가장 긴 날이 가장 짧게 ② 그다음 하루 거리가 평균에서 덜 벗어나게. (곳이 100개쯤이라 모두 따져 봄)
function splitRange(stops, a, b, k) {
  if (k <= 1 || b - a < 2) return [b];
  k = Math.min(k, b - a);
  const base = stops[a].km, mean = (stops[b].km - base) / k;
  const better = (x, y) => !y || x.max < y.max - 1e-9 || (Math.abs(x.max - y.max) < 1e-9 && x.ss < y.ss);
  let row = stops.map((s, j) => (j <= a || j > b ? null : { max: s.km - base, ss: (s.km - base - mean) ** 2, path: [j] }));
  for (let d = 2; d <= k; d++) {
    const next = stops.map(() => null);
    for (let j = a + d; j <= b; j++) {
      for (let i = a + d - 1; i < j; i++) {
        if (!row[i]) continue;
        const len = stops[j].km - stops[i].km;
        const cand = { max: Math.max(row[i].max, len), ss: row[i].ss + (len - mean) ** 2, path: [...row[i].path, j] };
        if (better(cand, next[j])) next[j] = cand;
      }
    }
    row = next;
  }
  return row[b].path;
}

// days 일로 가장 고르게 (한 바퀴 전체)
function splitFree(stops, days) {
  return daysFromEnds(stops, splitRange(stops, 0, stops.length - 1, days));
}

// 정해 둔 곳(anchors: [{day: 그날이 끝나는 날짜(1부터), idx: 멈출 곳 번호}])은 지키고, 그 사이를 고르게 나눔.
// 예) "둘째 날은 위미항에서" → 1~2일은 출발~위미항을 2일로, 3일부터는 위미항~끝을 남은 날로
function anchoredSplit(stops, days, anchors) {
  const last = stops.length - 1, ends = [];
  let prevIdx = 0, prevDay = 0;
  for (const an of [...anchors].sort((x, y) => x.day - y.day)) {
    if (an.day <= prevDay || an.day >= days || an.idx <= prevIdx || an.idx >= last) continue; // 순서가 안 맞는 것은 건너뜀
    ends.push(...splitRange(stops, prevIdx, an.idx, an.day - prevDay));
    prevIdx = an.idx;
    prevDay = an.day;
  }
  ends.push(...splitRange(stops, prevIdx, last, days - prevDay));
  return daysFromEnds(stops, ends);
}

// 기본 나누기: 하루는 인증센터에서 끝내는 것이 원칙. 인증센터만으로 안 되는 날 수(10일 넘게)면 모든 멈출 곳으로.
// fine(세밀하게)이면 처음부터 쉼터·포구까지 모두 씀. 돌려주는 값에 usedFine 을 붙여 어떤 방식이었는지 알 수 있게 합니다.
const onlyCheckpoints = (stops) => stops.filter((s) => s.kind === "cp");
function splitDefault(stops, days, fine = false) {
  const cps = onlyCheckpoints(stops);
  const useFine = fine || days > cps.length - 1;
  const plan = splitFree(useFine ? stops : cps, days);
  plan.usedFine = useFine;
  return plan;
}

// 사용자의 말이 "세밀한 조절" 요청인지 (AI 가 이 판단을 자주 놓쳐서 화면이 직접 봅니다)
// 세밀하게·미세하게·잘게, km 숫자, 쉼터·포구·항·해변에서 묵기, "인증센터 아니어도/말고"
function wantsFine(text) {
  return /세밀|미세|잘게|촘촘|쉼터|포구|항에서|해변에서|인증\s*센터\s*(아니|말고|안\s*거)|\d+\s*(km|㎞|키로|킬로)/i.test(String(text));
}

// 사용자가 날 수를 직접 말했는지 ("3박", "5일 동안/짜리/로/일정", "보름", "열흘", "일주일", "한 달", "하루 더", "당일")
// "6일 7일이 길어" 처럼 몇째 날을 가리키는 말은 날 수가 아님
function mentionsDays(text) {
  return /\d+\s*박|\d+\s*일\s*(동안|짜리|간|로|으로|일정|코스|만에|에\s*걸쳐)|보름|열흘|일주일|한\s*달|하루\s*(더|줄|빼)|당일|하루\s*만에/.test(String(text));
}

// "하루 50km 이하", "35키로보다 적게", "40킬로 넘지 않게", "15km 씩" → 하루 최대 거리(km). 없으면 null
// "미만·보다 적게·보다 짧게" 는 그 숫자보다 조금 작게 봅니다.
function parseMaxKm(text) {
  const m = String(text).match(/(\d+(?:\.\d+)?)\s*(?:km|㎞|키로|킬로(?:미터)?)\s*([^\d]{0,14})/i);
  if (!m) return null;
  const km = Number(m[1]), after = m[2];
  if (!/(이하|이내|안쪽|안으로|미만|보다\s*적|보다\s*짧|넘지|넘기지|이상\S*\s*못|못|씩|정도)/.test(after)) return null;
  return /(미만|보다\s*적|보다\s*짧|이상\S*\s*못)/.test(after) ? km - 0.05 : km;
}

// 하루 maxKm 이하로 달리려면 최소 며칠인지. 다음 멈출 곳까지가 maxKm 보다 멀면 Infinity.
function minDaysFree(stops, maxKm) {
  const last = stops.length - 1;
  let pos = 0, days = 0;
  while (pos < last) {
    let j = pos;
    while (j + 1 <= last && stops[j + 1].km - stops[pos].km <= maxKm + 1e-9) j++;
    if (j === pos) return Infinity;
    pos = j;
    days++;
  }
  return days;
}

// AI 가 돌려준 일정([{to: 멈출 곳 id, tip}])을 검사해 날짜별 일정으로. 쓸 수 없으면 null.
//   - 목록에 없는 곳(지어낸 곳)은 버리고, 뒤로 가거나 제자리면 건너뛰고, 마지막 날은 출발점으로 돌아오게 맞춤
//   - km 는 AI 값이 아니라 목록의 km 로 다시 셈
function normalizeAiStops(aiDays, stops) {
  if (!Array.isArray(aiDays) || !aiDays.length) return null;
  const last = stops.length - 1;
  const ends = [], tips = [];
  let pos = 0;
  for (const d of aiDays) {
    const id = String(d && d.to);
    let j = stops.findIndex((s, k) => k > pos && s.id === id);
    if (j < 0) continue;
    if (stops[j].id === stops[last].id) j = last; // 출발 인증센터로 돌아오는 날
    ends.push(j);
    tips.push(String((d && d.tip) || "").trim().slice(0, 120));
    pos = j;
    if (j === last) break;
  }
  if (!ends.length) return null;
  if (pos !== last) { ends.push(last); tips.push(""); }
  return daysFromEnds(stops, ends).map((day, k) => ({ ...day, tip: tips[k] }));
}

// 화면이 계산한 나누기(target)에 AI 한마디를 옮겨 붙입니다. 출발·도착이 같은 날의 한마디만 쓰고,
// 없으면 keepOld 일 때 target 에 원래 있던 한마디를 둡니다.
const dayKey = (d) => `${round1(d.fromKm)}-${round1(d.toKm)}`;
function mergeTips(target, aiPlan, keepOld = false) {
  const tipOf = new Map((aiPlan || []).filter((d) => d.tip).map((d) => [dayKey(d), d.tip]));
  return target.map((d) => ({ ...d, tip: tipOf.get(dayKey(d)) || (keepOld ? d.tip || "" : "") }));
}

// ── 고도·구간 (구간마다 고도 40칸, 공식 km) ─────────────
// fromKm ~ toKm 이 지나는 구간과 그 길이: [{seg, km}]
function legsBetween(segKms, start, fromKm, toKm) {
  const n = segKms.length, legs = [];
  let base = 0;
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n, a = Math.max(base, fromKm), b = Math.min(base + segKms[i], toKm);
    if (b - a > 1e-6) legs.push({ seg: i, km: round1(b - a) });
    base += segKms[i];
  }
  return legs;
}

// fromKm ~ toKm 사이 가장 높은 곳(m). segments: [{km, profile: [고도…]}]
function maxHeightBetween(segments, start, fromKm, toKm) {
  const n = segments.length;
  let base = 0, max = 0;
  for (let k = 0; k < n; k++) {
    const s = segments[(start + k) % n], m = s.profile.length;
    s.profile.forEach((h, j) => {
      const at = base + (j / (m - 1)) * s.km;
      if (at >= fromKm - 1e-6 && at <= toKm + 1e-6) max = Math.max(max, h);
    });
    base += s.km;
  }
  return max;
}

// ── 전체 루트 창(trip.html)으로 넘기기 ─────────────────
// 주소: trip.html?start=0&stops=S033,C3,T2779527&date=2026-12-05 (날마다 끝나는 곳, 마지막 날 도착은 빼고)
function tripUrl(start, plan, date) {
  const q = new URLSearchParams({ start: String(start), stops: plan.slice(0, -1).map((d) => d.to.id).join(",") });
  if (date) q.set("date", date);
  return `trip.html?${q}`;
}

// 주소 읽기: 출발과 멈출 곳 id 들. 목록에 맞는지는 stops 를 만든 뒤 normalizeAiStops 로 검사합니다.
function parseTrip(search, n) {
  const q = new URLSearchParams(search);
  const start = Number(q.get("start"));
  const okStart = Number.isInteger(start) && start >= 0 && start < n;
  const ids = (q.get("stops") || "").split(",").map((s) => s.trim()).filter((s) => /^[A-Za-z0-9]{1,20}$/.test(s));
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.get("date") || "") ? q.get("date") : "";
  return { start: okStart ? start : 0, ids, date, ok: okStart && q.has("stops") };
}

// ── GPX 만들기 (자전거 내비·앱에 넣는 경로 파일) ──────────
const xmlEsc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
function makeGpx(days, loop, title) {
  const pt = (tag, [lat, lng], inner = "") => `<${tag} lat="${lat.toFixed(5)}" lon="${lng.toFixed(5)}">${inner}</${tag}>`;
  const trks = days.map((d) => {
    const lines = sliceLoop(loop, d.fromKm, d.toKm).map((p) => `    ${pt("trkpt", p)}`);
    return [`  <trk><name>${xmlEsc(`${d.day}일차 ${d.from.name} → ${d.to.name} (${d.km}km)`)}</name><trkseg>`, ...lines, "  </trkseg></trk>"].join("\n");
  });
  const wpts = days.map((d) => `  ${pt("wpt", pointAt(loop, d.fromKm), `<name>${xmlEsc(`${d.day}일차 출발 · ${d.from.name}`)}</name>`)}`);
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="제주 자전거 한 바퀴" xmlns="http://www.topografix.com/GPX/1/1">',
    `  <metadata><name>${xmlEsc(title)}</name></metadata>`,
    ...wpts,
    ...trks,
    "</gpx>",
    "",
  ].join("\n");
}

// ── 그림(SVG) 글자 줄바꿈 ─────────────────────────────
// SVG 글자는 저절로 줄이 바뀌지 않아서, 글자 폭을 어림해 maxWidth 안에서 줄을 나눕니다.
// 한글·그림 글자는 글자 크기만큼, 영문·숫자·기호는 그 절반 조금 넘게 차지한다고 봅니다.
const charWidth = (ch, size) => (ch.codePointAt(0) >= 0x1100 ? size : size * 0.58);
const textWidth = (text, size) => [...String(text)].reduce((a, ch) => a + charWidth(ch, size), 0);
function wrapText(text, maxWidth, size, maxLines) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (textWidth(next, size) <= maxWidth || !line) line = next;
    else { lines.push(line); line = word; }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let lastLine = kept[maxLines - 1];
  while (lastLine.length > 1 && textWidth(`${lastLine}…`, size) > maxWidth) lastLine = lastLine.slice(0, -1);
  kept[maxLines - 1] = `${lastLine}…`; // 넘치는 줄은 말줄임
  return kept;
}

// 한 줄에 맞게 글자 단위로 줄이고 넘치면 말줄임 (띄어쓰기가 없는 긴 이름도 줄어들게)
function fitText(text, maxWidth, size) {
  let t = String(text);
  if (textWidth(t, size) <= maxWidth) return t;
  while (t.length > 1 && textWidth(`${t}…`, size) > maxWidth) t = t.slice(0, -1);
  return `${t}…`;
}

// "3박 4일" 처럼 부르는 이름 (하루면 "당일 일주")
const tripName = (days) => (days === 1 ? "당일 일주" : `${days - 1}박 ${days}일`);

if (typeof module !== "undefined") {
  module.exports = {
    buildLoop, locate, pointAt, sliceLoop, makeStops, placesFrom, daysFromEnds, splitFree, anchoredSplit, onlyCheckpoints, splitDefault, wantsFine, mentionsDays, parseMaxKm, minDaysFree, normalizeAiStops, mergeTips,
    legsBetween, maxHeightBetween, tripUrl, parseTrip, makeGpx, wrapText, fitText, textWidth, tripName,
  };
}
