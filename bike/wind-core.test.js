// wind-core.js 계산 확인:  node --test bike/   (저장소 맨 위 폴더에서)
const test = require("node:test");
const assert = require("node:assert");
const { dateChoices, bubbleText, segMid, sourceNote } = require("./wind-core.js");

test("고를 수 있는 날짜: 오늘(한국 시각)부터 7일", () => {
  const got = dateChoices(new Date("2026-12-03T10:00:00+09:00"));
  assert.strictEqual(got.length, 7);
  assert.deepStrictEqual(got[0], { value: "2026-12-03", label: "12/3(목)" });
  assert.deepStrictEqual(got[6], { value: "2026-12-09", label: "12/9(수)" });
});

test("한국 날짜 기준: UTC 로는 전날 밤이어도 한국은 다음 날", () => {
  const got = dateChoices(new Date("2026-12-03T16:00:00Z")); // 한국 12/4 01시
  assert.strictEqual(got[0].value, "2026-12-04");
});

const W = { direction_name: "북동풍", speed_ms: 6.2, gust_ms: 9.1, relative: "맞바람", strength: "꽤 센 바람", hours: "09~18시" };

test("말풍선 글: 맞바람·옆바람·뒷바람", () => {
  const head = bubbleText(W);
  assert.strictEqual(head.head, "💨 북동풍 6.2m/s");
  assert.strictEqual(head.gust, "순간 최대 9.1m/s");
  assert.match(head.rel, /맞바람이에요 — 기어를 미리 낮추고/);
  assert.match(head.sub, /09~18시 평균 · 꽤 센 바람/);
  assert.match(bubbleText({ ...W, relative: "옆바람" }).rel, /옆바람이에요 — 다리·해안도로에서 핸들을 단단히/);
  assert.match(bubbleText({ ...W, relative: "뒷바람" }).rel, /뒷바람이에요 — 편하지만 내리막 속도 조심/);
});

test("돌풍 자료가 없으면 돌풍 글을 뺀다", () => {
  assert.strictEqual(bubbleText({ ...W, gust_ms: null }).gust, "");
});

test("두 인증센터의 가운데 점", () => {
  assert.deepStrictEqual(segMid({ lat: 33.5, lng: 126.5 }, { lat: 33.3, lng: 126.3 }), { lat: 33.4, lng: 126.4 });
});

test("출처 한 줄은 서버가 알려 준 source 에 맞춘다", () => {
  assert.match(sourceNote("open-meteo-kma"), /기상청 KMA 모델 예보\(Open-Meteo\)/);
  assert.match(sourceNote("open-meteo"), /Open-Meteo 예보/);
  assert.match(sourceNote("open-meteo"), /공식 발표값 아님 · 구간 방향은 출발→도착 직선 기준/);
});
