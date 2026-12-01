// map.js 계산 확인:  node --test bike/   (저장소 맨 위 폴더에서, 따로 설치할 것 없음)
const test = require("node:test");
const assert = require("node:assert");
const { makeProjection, routeLatLngs, resample, slopeKinds } = require("./map.js");

test("경사: 평지·오르막·내리막을 나눈다", () => {
  // 1km 를 40칸 → 한 칸 약 25.6m. 10m 오르면 약 39% 라 오르막, 그대로면 평지
  const flat = Array(40).fill(10);
  assert.deepStrictEqual(new Set(slopeKinds(flat, 1)), new Set(["flat"]));
  const upDown = [...Array(20).keys()].map((k) => k * 10).concat([...Array(20).keys()].map((k) => 190 - k * 10));
  const kinds = slopeKinds(upDown, 1);
  assert.strictEqual(kinds.length, 39);
  assert.strictEqual(kinds[5], "up");
  assert.strictEqual(kinds[30], "down");
});

test("경사: 긴 구간의 작은 들쭉날쭉은 평지로 본다", () => {
  // 30km 를 40칸 → 한 칸 약 770m. 3m 차이는 0.4% 라 평지
  const bumpy = [...Array(40).keys()].map((k) => (k % 2 ? 3 : 0));
  assert.deepStrictEqual(new Set(slopeKinds(bumpy, 30)), new Set(["flat"]));
});

test("다시 찍기: 처음과 끝은 그대로, 점 개수는 n", () => {
  const out = resample([[0, 0], [10, 0], [10, 10]], 5);
  assert.strictEqual(out.length, 5);
  assert.deepStrictEqual(out[0], [0, 0]);
  assert.deepStrictEqual(out[4], [10, 10]);
  assert.deepStrictEqual(out[2], [10, 0]); // 전체 20 의 절반
});

test("길잡이: 길가 쉼터만 구간 순서대로 넣고, 마지막 구간은 처음으로 돌아온다", () => {
  const cps = [{ lat: 1, lng: 1 }, { lat: 2, lng: 2 }];
  const spots = [{ seg: 0, detour: "길가", lat: 1.5, lng: 1.5 }, { seg: 0, detour: "조금 들어감", lat: 9, lng: 9 }];
  assert.deepStrictEqual(routeLatLngs(cps, spots), [[[1, 1], [1.5, 1.5], [2, 2]], [[2, 2], [1, 1]]]);
});

test("좌표: 섬 너비를 600 에 맞추고 북쪽이 위", () => {
  const p = makeProjection([[33.2, 126.2], [33.5, 126.9]]);
  const [x1, y1] = p.toXY([33.2, 126.2]);
  const [x2, y2] = p.toXY([33.5, 126.9]);
  assert.strictEqual(Math.round(x1), 20);
  assert.strictEqual(Math.round(x2), 580);
  assert.ok(y2 < y1);
});
