// plan-core.js 계산 확인:  node --test bike/
const test = require("node:test");
const assert = require("node:assert");
const { splitDays, minDaysFor, daysFromCuts, normalizeAiPlan, mergeTips, tripName, cutsOf, tripUrl, parseTrip, makeGpx, wrapText, textWidth } = require("./plan-core.js");

const KM = [21, 21, 35, 30, 14, 28, 22, 29, 9, 25]; // data.js 의 공식 구간 거리 (합 234km)

test("하루 나누기: 날짜 수만큼, 한 바퀴를 빠짐없이, 출발점으로 돌아온다", () => {
  for (const days of [2, 3, 4, 5]) {
    const plan = splitDays(KM, days, 0);
    assert.strictEqual(plan.length, days);
    assert.deepStrictEqual(plan.flatMap((d) => d.segs), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    assert.strictEqual(plan.reduce((a, d) => a + d.km, 0), 234);
    assert.strictEqual(plan[0].from, 0);
    assert.strictEqual(plan[days - 1].to, 0);
    plan.slice(1).forEach((d, k) => assert.strictEqual(d.from, plan[k].to)); // 전날 도착한 곳에서 출발
  }
});

test("하루 나누기: 2박 3일은 용두암 → 송악산 → 표선해변 → 용두암 (77 · 72 · 85km)", () => {
  const plan = splitDays(KM, 3, 0);
  assert.deepStrictEqual(plan.map((d) => [d.from, d.to, d.km]), [[0, 3, 77], [3, 6, 72], [6, 0, 85]]);
});

test("하루 나누기: 다른 인증센터에서 출발해도 그곳으로 돌아온다", () => {
  const plan = splitDays(KM, 4, 7); // 성산일출봉 출발
  assert.strictEqual(plan[0].from, 7);
  assert.strictEqual(plan[3].to, 7);
  assert.strictEqual(plan[0].segs[0], 7);
});

test("이름: 3박 4일, 하루면 당일 일주", () => {
  assert.strictEqual(tripName(4), "3박 4일");
  assert.strictEqual(tripName(1), "당일 일주");
});

test("하루 나누기: 당일 일주는 한 번에 234km", () => {
  const plan = splitDays(KM, 1, 0);
  assert.deepStrictEqual(plan.map((d) => [d.from, d.to, d.km]), [[0, 0, 234]]);
});

const SPOTS = [{ id: "S033", seg: 0 }, { id: "S004", seg: 1 }, { id: "S024", seg: 3 }, { id: "T130474", seg: 5 }];

test("AI 일정 검사: 바른 일정은 그대로, km 는 공식 거리로 다시 셈", () => {
  const ai = [
    { to: 3, spots: ["S033", "S004"], tip: "평지라 가볍게", stay: "모슬포항 근처", km: 999 },
    { to: 6, spots: ["S024"], tip: "오전에 오르막" },
    { to: 0, spots: [] },
  ];
  const plan = normalizeAiPlan(ai, KM, 0, SPOTS);
  assert.deepStrictEqual(plan.map((d) => [d.from, d.to, d.km]), [[0, 3, 77], [3, 6, 72], [6, 0, 85]]);
  assert.deepStrictEqual(plan[0].spots, ["S033", "S004"]);
  assert.strictEqual(plan[0].stay, "모슬포항 근처");
});

test("AI 일정 검사: 지어낸 쉼터·다른 날 쉼터는 버리고, 뒤로 가는 날은 건너뛰고, 마지막 날은 출발점으로", () => {
  const ai = [
    { to: 3, spots: ["가짜카페", "S024", "S033"] }, // S024 는 4일차 구간(3번)이라 1일차에서 버림
    { to: 2, spots: [] },                            // 뒤로 감 → 버림
    { to: 6, spots: ["S024", "S024"] },              // 같은 곳 두 번 → 한 번만
  ];
  const plan = normalizeAiPlan(ai, KM, 0, SPOTS);
  assert.deepStrictEqual(plan.map((d) => d.to), [3, 6, 0]);
  assert.deepStrictEqual(plan[0].spots, ["S033"]);
  assert.deepStrictEqual(plan[1].spots, ["S024"]);
});

test("AI 일정 검사: 다른 출발점, 쓸 수 없는 답이면 null", () => {
  const plan = normalizeAiPlan([{ to: 2 }, { to: 7 }], KM, 7, SPOTS); // 성산일출봉(7) 출발 → 2 → 7
  assert.deepStrictEqual(plan.map((d) => [d.from, d.to]), [[7, 2], [2, 7]]);
  assert.strictEqual(normalizeAiPlan([], KM, 0, SPOTS), null);
  assert.strictEqual(normalizeAiPlan([{ to: "어디" }], KM, 0, SPOTS), null);
});

test("루트 창으로 넘기기: 일정 → 끊는 위치 → 주소 → 다시 읽기", () => {
  const plan = splitDays(KM, 4, 7);
  const cuts = cutsOf(plan);
  assert.deepStrictEqual(daysFromCuts(KM, 7, cuts).map((d) => d.to), plan.map((d) => d.to));
  const url = tripUrl(7, cuts, "2026-12-05");
  const back = parseTrip(url.split("?")[1], 10);
  assert.deepStrictEqual(back, { start: 7, cuts, date: "2026-12-05", ok: true });
  assert.deepStrictEqual(cutsOf(splitDays(KM, 1, 0)), []); // 당일 일주
});

test("루트 창 주소: 틀린 값이면 ok=false", () => {
  assert.strictEqual(parseTrip("start=0&cuts=4,2", 10).ok, false);   // 거꾸로
  assert.strictEqual(parseTrip("start=12&cuts=3", 10).ok, false);    // 없는 인증센터
  assert.strictEqual(parseTrip("start=0&cuts=3&date=내일", 10).date, "");
});

test("GPX: 날마다 트랙 하나, 이름의 특수문자는 바꿔 씀", () => {
  const route = [[[33.5, 126.5], [33.49, 126.45]], [[33.49, 126.45], [33.46, 126.31]], [[33.46, 126.31], [33.5, 126.5]]];
  const days = daysFromCuts([2, 3, 4], 0, [1]);
  const gpx = makeGpx(days, route, ["용두암", "A&B", "C"], "제주 <일주>");
  assert.strictEqual((gpx.match(/<trk>/g) || []).length, 2);
  assert.strictEqual((gpx.match(/<trkpt /g) || []).length, 2 + 3); // 둘째 날은 겹치는 점 한 번만
  assert.ok(gpx.includes("A&amp;B") && gpx.includes("제주 &lt;일주&gt;"));
  assert.ok(gpx.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
});

test("줄바꿈: 폭 안에서 단어 단위로 나누고, 줄이 넘치면 말줄임", () => {
  assert.strictEqual(textWidth("가나", 20), 40);
  assert.strictEqual(Math.round(textWidth("ab", 10) * 10) / 10, 11.6);
  assert.deepStrictEqual(wrapText("송악산 오르막은 오전에", 160, 20, 3), ["송악산 오르막은", "오전에"]);
  const cut = wrapText("하나 둘 셋 넷 다섯 여섯 일곱", 60, 20, 2);
  assert.strictEqual(cut.length, 2);
  assert.ok(cut[1].endsWith("…"));
  assert.deepStrictEqual(wrapText("", 100, 20, 2), []);
});

test("하루 나누기: 가장 긴 날을 가장 짧게 — 6박 7일은 가장 긴 날 42km", () => {
  const plan = splitDays(KM, 7, 0);
  assert.strictEqual(Math.max(...plan.map((d) => d.km)), 42);
});

test("하루 최대 거리: 35km 이하는 9일, 35km 미만(34km 이하)은 불가능", () => {
  assert.strictEqual(minDaysFor(KM, 0, 35), 9);
  assert.strictEqual(minDaysFor(KM, 0, 34), Infinity); // 해거름마을공원 → 송악산 한 구간이 35km
  assert.strictEqual(minDaysFor(KM, 0, 234), 1);
});

test("한마디 옮기기: 출발·도착이 같은 날만, 없으면 비우거나(기본) 원래 것을 둠", () => {
  const target = splitDays(KM, 3, 0).map((d, k) => ({ ...d, tip: `원래${k}` }));
  const ai = [{ from: 0, to: 3, tip: "새 한마디" }, { from: 3, to: 7, tip: "다른 나누기" }];
  assert.deepStrictEqual(mergeTips(target, ai).map((d) => d.tip), ["새 한마디", "", ""]);
  assert.deepStrictEqual(mergeTips(target, ai, true).map((d) => d.tip), ["새 한마디", "원래1", "원래2"]);
  assert.deepStrictEqual(mergeTips(target, null).map((d) => d.tip), ["", "", ""]);
});
