// plan-core.js 계산 확인:  node --test bike/   (저장소 맨 위 폴더에서, 따로 설치할 것 없음)
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { buildLoop, locate, pointAt, sliceLoop, makeStops, placesFrom, daysFromEnds, splitFree, anchoredSplit, onlyCheckpoints, splitDefault, wantsFine, mentionsDays, parseMaxKm, minDaysFree, normalizeAiStops, mergeTips,
  legsBetween, maxHeightBetween, tripUrl, parseTrip, makeGpx, wrapText, fitText, textWidth, tripName } = require("./plan-core.js");

// ── 만든 작은 한 바퀴: 인증센터 3곳, 구간 10·20·30km (경도 방향으로 곧게) ──
const LAT = 33.4;
const lngAt = (km) => 126.3 + km / (111.2 * Math.cos((LAT * Math.PI) / 180)); // 동쪽으로 km 만큼
const ROUTE3 = [[[LAT, lngAt(0)], [LAT, lngAt(10)]], [[LAT, lngAt(10)], [LAT, lngAt(30)]], [[LAT, lngAt(30)], [LAT, lngAt(60)]]];
const KM3 = [10, 20, 30];
const CPS3 = [{ name: "가" }, { name: "나" }, { name: "다" }];
const PLACES3 = [
  { id: "P1", name: "카페", lat: LAT + 0.001, lng: lngAt(5), kind: "카페" }, // 5km, 길에서 0.1km
  { id: "P2", name: "포구", lat: LAT, lng: lngAt(42), kind: "port" },        // 42km
  { id: "P3", name: "먼곳", lat: LAT + 0.1, lng: lngAt(20), kind: "peak" },  // 길에서 11km → 빠짐
];
const small = () => {
  const loop = buildLoop(ROUTE3, KM3, 0);
  return { loop, stops: makeStops(loop, KM3, 0, CPS3, PLACES3) };
};

test("한 바퀴 선: 점마다 출발점에서의 km, 끝은 합계", () => {
  const { loop } = small();
  assert.strictEqual(loop.total, 60);
  assert.strictEqual(loop.points[0].km, 0);
  assert.ok(Math.abs(loop.points[loop.points.length - 1].km - 60) < 1e-6);
  assert.ok(Math.abs(locate(loop, LAT, lngAt(25)).km - 25) < 0.01);
  assert.ok(Math.abs(pointAt(loop, 25)[1] - lngAt(25)) < 1e-6);
  assert.strictEqual(sliceLoop(loop, 5, 25).length, 3); // 양 끝 + 사이의 10km 점
});

test("멈출 곳: 인증센터 + 길 가까운 곳, km 순서, 끝은 출발 인증센터", () => {
  const { stops } = small();
  assert.deepStrictEqual(stops.map((s) => s.id), ["C0", "P1", "C1", "C2", "P2", "C0"]);
  assert.strictEqual(stops[stops.length - 1].km, 60);
  assert.ok(stops[stops.length - 1].end);
});

test("나누기: 가장 긴 날을 가장 짧게, 인증센터가 아닌 곳에서도 멈춤", () => {
  const { stops } = small();
  assert.deepStrictEqual(splitFree(stops, 2).map((d) => [d.from.id, d.to.id, d.km]), [["C0", "C2", 30], ["C2", "C0", 30]]);
  assert.deepStrictEqual(splitFree(stops, 3).map((d) => d.to.id), ["C2", "P2", "C0"]); // 30·12·18 (10·32·18 보다 가장 긴 날이 짧음)
  assert.strictEqual(minDaysFree(stops, 20), 4);        // 0→10→30→42→60
  assert.strictEqual(minDaysFree(stops, 11), Infinity); // 10→30 사이에 멈출 곳이 없음(20km)
});

test("AI 일정 검사: 목록에 없는 곳·뒤로 가는 곳은 버리고, 끝은 출발점으로", () => {
  const { stops } = small();
  const plan = normalizeAiStops([{ to: "가짜", tip: "x" }, { to: "C1", tip: "첫날" }, { to: "P1" }, { to: "P2", tip: "둘째 날", km: 999 }], stops);
  assert.deepStrictEqual(plan.map((d) => [d.to.id, d.km, d.tip]), [["C1", 10, "첫날"], ["P2", 32, "둘째 날"], ["C0", 18, ""]]);
  assert.strictEqual(normalizeAiStops([{ to: "없는곳" }], stops), null);
  assert.strictEqual(normalizeAiStops([], stops), null);
});

test("한마디 옮기기: 출발·도착 km 가 같은 날만", () => {
  const { stops } = small();
  const target = splitFree(stops, 2).map((d, k) => ({ ...d, tip: `원래${k}` }));
  const ai = normalizeAiStops([{ to: "C2", tip: "새 한마디" }, { to: "C0", tip: "" }], stops);
  assert.deepStrictEqual(mergeTips(target, ai).map((d) => d.tip), ["새 한마디", ""]);
  assert.deepStrictEqual(mergeTips(target, ai, true).map((d) => d.tip), ["새 한마디", "원래1"]);
});

test("구간·고도: 지나는 구간 길이, 그 사이 가장 높은 곳", () => {
  assert.deepStrictEqual(legsBetween(KM3, 0, 5, 35), [{ seg: 0, km: 5 }, { seg: 1, km: 20 }, { seg: 2, km: 5 }]);
  const segs = [{ km: 10, profile: [0, 5, 10] }, { km: 20, profile: [10, 80, 20] }, { km: 30, profile: [20, 30, 0] }];
  assert.strictEqual(maxHeightBetween(segs, 0, 0, 15), 10); // 두 번째 구간 가운데(20km 지점, 80m)는 안 들어감
  assert.strictEqual(maxHeightBetween(segs, 0, 0, 25), 80);
});

test("루트 창 주소: 날마다 끝나는 곳 id, 다시 읽기", () => {
  const { stops } = small();
  const url = tripUrl(0, splitFree(stops, 3), "2026-12-05");
  assert.strictEqual(url, "trip.html?start=0&stops=C2%2CP2&date=2026-12-05");
  const back = parseTrip(url.split("?")[1], 3);
  assert.deepStrictEqual(back, { start: 0, ids: ["C2", "P2"], date: "2026-12-05", ok: true });
  assert.deepStrictEqual(normalizeAiStops(back.ids.map((to) => ({ to })), stops).map((d) => d.to.id), ["C2", "P2", "C0"]);
  assert.strictEqual(parseTrip("start=9&stops=C1", 3).ok, false);
  assert.deepStrictEqual(parseTrip("start=0&stops=<x>,C1", 3).ids, ["C1"]);
});

test("GPX: 날마다 트랙 하나, 이름의 특수문자는 바꿔 씀", () => {
  const loop = buildLoop(ROUTE3, KM3, 0);
  const stops = makeStops(loop, KM3, 0, [{ name: "A&B" }, { name: "나" }, { name: "다" }], PLACES3);
  const gpx = makeGpx(splitFree(stops, 2), loop, "제주 <일주>");
  assert.strictEqual((gpx.match(/<trk>/g) || []).length, 2);
  assert.ok(gpx.includes("A&amp;B") && gpx.includes("제주 &lt;일주&gt;"));
  assert.ok(gpx.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
});

// ── 실제 제주 자료로 ──
function loadReal() {
  const ctx = {};
  vm.createContext(ctx);
  for (const f of ["data.js", "spots.js", "route.js"]) {
    vm.runInContext(`${fs.readFileSync(path.join(__dirname, f), "utf8")}
      ;if (typeof CHECKPOINTS !== "undefined") { this.CP = CHECKPOINTS; this.SG = SEGMENTS; }
      if (typeof SPOTS !== "undefined") this.SP = SPOTS;
      if (typeof ROUTE !== "undefined") { this.RT = ROUTE; this.LM = LANDMARKS; }`, ctx);
  }
  const km = ctx.SG.map((s) => s.km);
  const loop = buildLoop(ctx.RT, km, 0);
  return { stops: makeStops(loop, km, 0, ctx.CP, placesFrom(ctx.SP, ctx.LM)), loop };
}

test("실제 자료: 멈출 곳이 70곳 넘게(오름 꼭대기는 뺌), 가장 먼 간격도 20km 안", () => {
  const { stops, loop } = loadReal();
  assert.strictEqual(loop.total, 234);
  assert.ok(stops.length > 70, `멈출 곳 ${stops.length}`);
  assert.ok(stops.every((s) => s.kind !== "peak"));
  const gap = Math.max(...stops.slice(1).map((s, k) => s.km - stops[k].km));
  assert.ok(gap < 20, `가장 먼 간격 ${gap}`);
});

test("실제 자료: 하루 35km 이하가 7일 안에 됨 (인증센터에서만 끝날 때는 9일 필요했음)", () => {
  const { stops } = loadReal();
  const need = minDaysFree(stops, 35);
  assert.ok(need <= 7, `필요한 날 ${need}`);
  const plan = splitFree(stops, 7);
  assert.ok(Math.max(...plan.map((d) => d.km)) <= 35);
  assert.strictEqual(Math.round(plan.reduce((a, d) => a + d.km, 0)), 234);
});

test("줄바꿈: 폭 안에서 단어 단위로 나누고, 줄이 넘치면 말줄임", () => {
  assert.strictEqual(textWidth("가나", 20), 40);
  assert.deepStrictEqual(wrapText("송악산 오르막은 오전에", 160, 20, 3), ["송악산 오르막은", "오전에"]);
  const cut = wrapText("하나 둘 셋 넷 다섯 여섯 일곱", 60, 20, 2);
  assert.strictEqual(cut.length, 2);
  assert.ok(cut[1].endsWith("…"));
  assert.strictEqual(fitText("→ 이호테우해수욕장", 100, 20), "→ 이호…"); // →·… 도 한 칸 너비 // 띄어쓰기 없는 긴 이름도 글자 단위로
  assert.strictEqual(fitText("짧음", 100, 20), "짧음");
});

test("이름: 3박 4일, 하루면 당일 일주", () => {
  assert.strictEqual(tripName(4), "3박 4일");
  assert.strictEqual(tripName(1), "당일 일주");
});

test("당일 일주: 끝나는 곳이 한 바퀴 끝 하나", () => {
  const { stops } = small();
  assert.deepStrictEqual(daysFromEnds(stops, [stops.length - 1]).map((d) => [d.from.id, d.to.id, d.km]), [["C0", "C0", 60]]);
});

test("기본 나누기: 인증센터에서 끝냄, 세밀하게(fine)일 때나 인증센터로 안 되는 날 수일 때만 다른 곳", () => {
  const { stops } = small();
  const plan = splitDefault(stops, 2);
  assert.ok(plan.every((d) => d.to.kind === "cp") && !plan.usedFine);
  const fine = splitDefault(stops, 3, true);
  assert.ok(fine.usedFine && fine.some((d) => d.to.kind !== "cp"));
  const many = splitDefault(stops, 4); // 인증센터 3곳으로는 3일까지라 자동으로 세밀하게
  assert.ok(many.usedFine);
  assert.strictEqual(onlyCheckpoints(stops).length, 4); // 출발·C1·C2·끝
});

test("실제 자료: 기본(인증센터) 6박 7일은 가장 긴 날 42km, 세밀하게는 35km 이하", () => {
  const { stops } = loadReal();
  const base = splitDefault(stops, 7);
  assert.ok(base.every((d) => d.to.kind === "cp"));
  assert.strictEqual(Math.max(...base.map((d) => d.km)), 42);
  assert.ok(Math.max(...splitDefault(stops, 7, true).map((d) => d.km)) <= 35);
});

test("세밀한 조절 요청 알아보기와 하루 최대 거리 읽기", () => {
  assert.ok(wantsFine("하루 50km 이하로 세밀하게 나눠줘"));
  assert.ok(wantsFine("둘째 날은 위미항에서 묵고 싶어"));
  assert.ok(wantsFine("35키로 이상으로 못 뛸거 같아"));
  assert.ok(!wantsFine("4박 5일로 바꿔줘"));
  assert.ok(!wantsFine("다시 고르게 나눠줘"));
  assert.strictEqual(parseMaxKm("하루 50km 이하로 세밀하게"), 50);
  assert.strictEqual(parseMaxKm("35키로보다 적게 달리고 싶어"), 34.95);
  assert.strictEqual(parseMaxKm("35키로 이상으로 못 뛸거 같아"), 34.95);
  assert.strictEqual(parseMaxKm("40 킬로미터 넘지 않게"), 40);
  assert.strictEqual(parseMaxKm("보름 동안 하루 15km 씩만"), 15);
  assert.strictEqual(parseMaxKm("234km 일주를 4박 5일로"), null);
  assert.strictEqual(parseMaxKm("4박 5일로 바꿔줘"), null);
  assert.ok(mentionsDays("4박 5일로 바꿔줘") && mentionsDays("보름 동안") && mentionsDays("하루 더 늘려줘") && mentionsDays("하루 만에 다 돌고 싶어"));
  assert.ok(!mentionsDays("더 세밀하게 해줘") && !mentionsDays("35키로보다 적게") && !mentionsDays("둘째 날은 위미항에서") && !mentionsDays("6, 7일차가 길어"));
  assert.ok(!mentionsDays("6일 7일이 35키로보다 적게 달릴 수 있도록") && mentionsDays("15일로 해줘") && mentionsDays("10일 동안"));
});

test("정해 둔 곳 지키며 나누기: 그 날은 그곳에서 끝나고, 날 수는 그대로", () => {
  const { stops } = small(); // C0 0 · P1 5 · C1 10 · C2 30 · P2 42 · C0 60
  const p2 = stops.findIndex((s) => s.id === "P2");
  const plan = anchoredSplit(stops, 3, [{ day: 2, idx: p2 }]);
  assert.strictEqual(plan.length, 3);
  assert.strictEqual(plan[1].to.id, "P2");
  assert.deepStrictEqual(plan.map((d) => d.km), [30, 12, 18]);
  assert.deepStrictEqual(anchoredSplit(stops, 3, []).map((d) => d.to.id), splitFree(stops, 3).map((d) => d.to.id));
  assert.strictEqual(anchoredSplit(stops, 2, [{ day: 5, idx: p2 }]).length, 2); // 날짜가 맞지 않는 곳은 건너뜀
});

test("실제 자료: 5일 일정에서 둘째 날 위미항 → 5일 그대로, 2일차 도착 위미항", () => {
  const { stops } = loadReal();
  const wimi = stops.findIndex((s) => s.name === "위미항");
  const plan = anchoredSplit(stops, 5, [{ day: 2, idx: wimi }]);
  assert.strictEqual(plan.length, 5);
  assert.strictEqual(plan[1].to.name, "위미항");
  assert.strictEqual(Math.round(plan.reduce((a, d) => a + d.km, 0)), 234);
});
