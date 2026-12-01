// 일정 만들기 계산 (화면을 만지지 않는 순수 함수만) — plan.js 가 씁니다.
//
// 왜 AI 가 아니라 계산으로?
//   "어느 인증센터에서 하루를 끊을지" 는 거리만 알면 정확히 정할 수 있고, AI 는 가끔 틀리게 더합니다.
//   그래서 하루 나누기는 여기서 하고, AI 는 나중에 쉼터 고르기·설명만 맡깁니다.

// 출발 인증센터(start)부터 한 바퀴를 days 일로 나눕니다. 하루는 인증센터에서만 끝납니다.
// segKms: 구간 i(인증센터 i → i+1)의 km 10개.
// 고르는 기준: ① 가장 긴 날이 가장 짧게(타는 사람이 가장 힘든 날을 먼저 봄) ② 그다음 하루 거리가 평균에서 덜 벗어나게.
// 돌려주는 값: [{ day, from, to, segs: [구간 번호…], km }]  (from·to 는 인증센터 번호)
function splitDays(segKms, days, start = 0) {
  const n = segKms.length;
  const order = [...Array(n).keys()].map((k) => (start + k) % n); // 달리는 순서의 구간 번호
  const total = segKms.reduce((a, b) => a + b, 0);
  const mean = total / days;
  let best = null;

  // 끊는 위치 = 몇 번째 구간 뒤에서 쉬는지(1 ~ n-1). days-1 개를 고르는 모든 경우를 봅니다. (최대 9개 중 4개 = 126가지)
  const pick = (from, left, cuts) => {
    if (left === 0) {
      const bounds = [0, ...cuts, n];
      const kms = bounds.slice(1).map((b, d) => order.slice(bounds[d], b).reduce((a, i) => a + segKms[i], 0));
      const longest = Math.max(...kms);
      const score = kms.reduce((a, k) => a + (k - mean) ** 2, 0);
      if (!best || longest < best.longest || (longest === best.longest && score < best.score)) best = { longest, score, bounds };
      return;
    }
    for (let c = from; c <= n - left; c++) pick(c + 1, left - 1, [...cuts, c]);
  };
  pick(1, days - 1, []);

  return daysFromCuts(segKms, start, best.bounds.slice(1, -1));
}

// 하루 maxKm 이하로만 달리려면 최소 며칠이 필요한지. 한 구간이 이미 maxKm 보다 길면 Infinity (하루는 인증센터에서만 끝나므로 불가능)
// 앞에서부터 하루에 넣을 수 있을 만큼 구간을 넣는 방법이 가장 적은 날 수를 줍니다.
function minDaysFor(segKms, start, maxKm) {
  const n = segKms.length;
  if (Math.max(...segKms) > maxKm) return Infinity;
  let days = 1, today = 0;
  for (let k = 0; k < n; k++) {
    const km = segKms[(start + k) % n];
    if (today + km > maxKm) { days += 1; today = 0; }
    today += km;
  }
  return days;
}

// 끊는 위치(출발점에서 몇 구간 뒤에서 쉬는지, 1 ~ n-1, 커지는 순서)로 날짜별 일정을 만듭니다.
function daysFromCuts(segKms, start, cuts) {
  const n = segKms.length;
  const order = [...Array(n).keys()].map((k) => (start + k) % n);
  const bounds = [0, ...cuts, n];
  return bounds.slice(1).map((b, d) => {
    const segs = order.slice(bounds[d], b);
    return {
      day: d + 1,
      from: segs[0],
      to: (segs[segs.length - 1] + 1) % n,
      segs,
      km: Math.round(segs.reduce((a, i) => a + segKms[i], 0) * 10) / 10,
    };
  });
}

// AI 가 돌려준 일정(days: [{to, spots, tip, stay}])을 검사해 화면에 쓸 일정으로 바꿉니다. 쓸 수 없으면 null.
//   - to 는 인증센터 번호. 출발점에서 달리는 순서로 점점 멀어지는 것만 남기고, 마지막 날은 출발점으로 돌아오게 맞춥니다.
//   - km 는 AI 값이 아니라 공식 구간 거리로 다시 셉니다.
//   - 쉼터는 그날 지나는 구간에 실제로 있는 id 만 3개까지 남깁니다. (AI 가 지어낸 곳은 버림)
// spots: [{id, seg}] (seg = 구간 번호)
function normalizeAiPlan(aiDays, segKms, start, spots) {
  const n = segKms.length;
  if (!Array.isArray(aiDays) || !aiDays.length) return null;
  const stepOf = (to) => ((Number(to) - start + n) % n) || n; // 출발점에서 몇 구간 뒤인지 (출발점 = n)
  const picked = [];
  let last = 0;
  for (const d of aiDays) {
    const to = Number(d && d.to);
    if (!Number.isInteger(to) || to < 0 || to >= n) continue;
    const step = stepOf(to);
    if (step <= last) continue; // 뒤로 가거나 제자리면 버림
    picked.push({ step, d });
    last = step;
    if (step === n) break;
  }
  if (!picked.length) return null;
  if (last !== n) picked.push({ step: n, d: {} }); // 출발점으로 돌아오는 마지막 날을 채움

  const days = daysFromCuts(segKms, start, picked.slice(0, -1).map((p) => p.step));
  const segOf = new Map(spots.map((s) => [String(s.id), s.seg]));
  return days.map((day, k) => {
    const d = picked[k].d || {};
    const ids = (Array.isArray(d.spots) ? d.spots : []).map(String)
      .filter((id, j, all) => segOf.has(id) && day.segs.includes(segOf.get(id)) && all.indexOf(id) === j)
      .slice(0, 3);
    return { ...day, spots: ids, tip: String(d.tip || "").trim().slice(0, 120), stay: String(d.stay || "").trim().slice(0, 40) };
  });
}

// 화면이 계산한 나누기(target)에 AI 한마디를 옮겨 붙입니다. 출발·도착이 같은 날의 한마디만 쓰고,
// 없으면 keepOld 일 때 target 에 원래 있던 한마디를 둡니다.
function mergeTips(target, aiPlan, keepOld = false) {
  const tipOf = new Map((aiPlan || []).filter((d) => d.tip).map((d) => [`${d.from}-${d.to}`, d.tip]));
  return target.map((d) => ({ ...d, tip: tipOf.get(`${d.from}-${d.to}`) || (keepOld ? d.tip || "" : "") }));
}

// ── 전체 루트 창(trip.html)으로 넘기기 ─────────────────
// 날짜별 일정 → 끊는 위치 [2, 4, 7] (출발점에서 몇 구간 뒤에서 쉬는지)
const cutsOf = (plan) => plan.slice(0, -1).map((_, k) => plan.slice(0, k + 1).reduce((a, d) => a + d.segs.length, 0));

// 주소 만들기: trip.html?start=0&cuts=2,4,7&date=2026-12-05
function tripUrl(start, cuts, date) {
  const q = new URLSearchParams({ start: String(start), cuts: cuts.join(",") });
  if (date) q.set("date", date);
  return `trip.html?${q}`;
}

// 주소 읽기: 틀린 값은 버리고 쓸 수 있는 것만. 끊는 위치가 없으면 당일 일주(빈 배열).
function parseTrip(search, n) {
  const q = new URLSearchParams(search);
  const start = Number(q.get("start"));
  const cuts = (q.get("cuts") || "").split(",").filter(Boolean).map(Number);
  const okStart = Number.isInteger(start) && start >= 0 && start < n;
  const okCuts = cuts.every((c, k) => Number.isInteger(c) && c >= 1 && c < n && (k === 0 || c > cuts[k - 1]));
  const date = /^\d{4}-\d{2}-\d{2}$/.test(q.get("date") || "") ? q.get("date") : "";
  return { start: okStart ? start : 0, cuts: okCuts ? cuts : [], date, ok: okStart && okCuts && q.has("cuts") };
}

// ── GPX 만들기 (자전거 내비·앱에 넣는 경로 파일) ──────────
// days: daysFromCuts 결과, route: 구간별 [[위도, 경도], …], names: 인증센터 이름들
const xmlEsc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]);
function makeGpx(days, route, names, title) {
  const pt = (tag, [lat, lng], inner = "") => `<${tag} lat="${lat.toFixed(5)}" lon="${lng.toFixed(5)}">${inner}</${tag}>`;
  const trks = days.map((d) => {
    const pts = d.segs.flatMap((i, k) => (k === 0 ? route[i] : route[i].slice(1))); // 구간 사이 겹치는 점은 한 번만
    const lines = pts.map((p) => `    ${pt("trkpt", p)}`);
    return [`  <trk><name>${xmlEsc(`${d.day}일차 ${names[d.from]} → ${names[d.to]} (${d.km}km)`)}</name><trkseg>`, ...lines, "  </trkseg></trk>"].join("\n");
  });
  const wpts = days.map((d) => `  ${pt("wpt", route[d.segs[0]][0], `<name>${xmlEsc(`${d.day}일차 출발 · ${names[d.from]}`)}</name>`)}`);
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
  let last = kept[maxLines - 1];
  while (last.length > 1 && textWidth(`${last}…`, size) > maxWidth) last = last.slice(0, -1);
  kept[maxLines - 1] = `${last}…`; // 넘치는 줄은 말줄임
  return kept;
}

// "3박 4일" 처럼 부르는 이름 (하루면 "당일 일주")
const tripName = (days) => (days === 1 ? "당일 일주" : `${days - 1}박 ${days}일`);

if (typeof module !== "undefined") module.exports = { splitDays, minDaysFor, daysFromCuts, normalizeAiPlan, mergeTips, tripName, cutsOf, tripUrl, parseTrip, makeGpx, wrapText, textWidth };
