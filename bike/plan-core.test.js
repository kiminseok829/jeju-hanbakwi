// plan-core.js 계산 확인:  node --test bike/
const test = require("node:test");
const assert = require("node:assert");
const { splitDays, tripName } = require("./plan-core.js");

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

test("이름: 3박 4일", () => {
  assert.strictEqual(tripName(4), "3박 4일");
});
