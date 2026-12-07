// live-data-core.js 계산 확인:  node --test bike/   (저장소 맨 위 폴더에서)
const test = require("node:test");
const assert = require("node:assert");
const { formatMinutes, packingFromServer, checkpointsFromServer, segmentsFromServer } = require("./live-data-core.js");

const PACKING = [
  { category: "달리면서 먹을 것", icon: "🍊", items: [
    { name: "귤 3~4개", why: "당", surprise: true, art: "P01" },
    { name: "소금 사탕", why: "경련", surprise: true, art: "P05" },
  ] },
  { category: "옷과 몸 보호", icon: "🧢", items: [{ name: "선글라스", why: "반사광", surprise: false, art: "P10" }] },
];

test("분 → app.js 가 읽는 시간 글자", () => {
  assert.strictEqual(formatMinutes(80), "1시간 20분");
  assert.strictEqual(formatMinutes(58), "58분");
  assert.strictEqual(formatMinutes(120), "2시간");
});

test("준비물: 지운 것은 빠지고, 묶음·순서·그림 번호는 id 로", () => {
  const rows = [
    { id: 10, category: "옷과 몸 보호", icon: "🧢", name: "선글라스", why: "반사광", surprise: false },
    { id: 1, category: "달리면서 먹을 것", icon: "🍊", name: "귤 3~4개", why: "당", surprise: true },
  ]; // id 5 소금 사탕은 관리자가 지움
  const out = packingFromServer(rows, PACKING);
  assert.deepStrictEqual(out.map((g) => g.category), ["달리면서 먹을 것", "옷과 몸 보호"]);
  assert.deepStrictEqual(out[0].items.map((i) => i.name), ["귤 3~4개"]);
  assert.strictEqual(out[0].items[0].art, "P01");
  assert.strictEqual(out[1].items[0].art, "P10");
});

test("준비물: 새로 더한 물건은 그림 없음(null), 새 묶음도 만들어짐, 아이콘이 비면 내장 아이콘", () => {
  const rows = [
    { id: 1, category: "달리면서 먹을 것", icon: "", name: "귤 3~4개", why: "", surprise: true },
    { id: 31, category: "비 올 때", icon: "☔", name: "우비", why: "갑자기 비", surprise: true },
  ];
  const out = packingFromServer(rows, PACKING);
  assert.strictEqual(out[0].icon, "🍊");
  assert.deepStrictEqual(out[1], { category: "비 올 때", icon: "☔", items: [{ name: "우비", why: "갑자기 비", surprise: true, art: null }] });
});

test("준비물: 서버가 빈 목록이면 오류(→ 화면은 내장 자료)", () => {
  assert.throws(() => packingFromServer([], PACKING));
  assert.throws(() => packingFromServer(undefined, PACKING));
});

const CPS = [
  { name: "용두암", area: "용두암", lat: 33.5, lng: 126.5, x: 1, y: 2, tags: ["호텔"], stay: "출발점", photo: "a.jpg" },
  { name: "다락쉼터", area: "애월", lat: 33.4, lng: 126.3, x: 3, y: 4, tags: ["카페"], stay: "노을", photo: "b.jpg" },
];

test("인증센터: 고친 칸만 바뀌고 사진·카카오 좌표는 그대로", () => {
  const rows = [{ id: 2, name: "다락쉼터", area: "애월읍", lat: 33.41, lng: 126.31, tags: ["게스트하우스"], stay_note: "바뀐 메모" }];
  const out = checkpointsFromServer(rows, CPS);
  assert.strictEqual(out[0], CPS[0]); // 서버에 없는 id 는 그대로
  assert.deepStrictEqual(out[1], { ...CPS[1], area: "애월읍", lat: 33.41, lng: 126.31, tags: ["게스트하우스"], stay: "바뀐 메모" });
});

test("인증센터: 빈 값·이상한 값은 내장 값", () => {
  const out = checkpointsFromServer([{ id: 1, name: " ", area: null, lat: "x", lng: null, tags: null, stay_note: null }], CPS);
  assert.deepStrictEqual(out[0], CPS[0]);
});

const SEGS = [
  { km: 21, kakaoKm: 20.8, time: "1시간 20분", minH: 0, maxH: 24, kcal: 481, note: "첫 구간", profile: [1, 2, 3] },
  { km: 21, kakaoKm: 19.1, time: "1시간 8분", minH: 0, maxH: 36, kcal: 407, note: "둘째", profile: [4, 5, 6] },
];

test("구간: km·시간·칼로리·메모가 서버 값으로, 시간은 글자로", () => {
  const rows = [{ id: 1, km: 22.5, kakao_km: 21, minutes: 95, kcal: 500, note: "고친 메모", min_height: 0, max_height: 24, profile: [1, 2, 3] }];
  const out = segmentsFromServer(rows, SEGS);
  assert.deepStrictEqual(out[0], { ...SEGS[0], km: 22.5, kakaoKm: 21, time: "1시간 35분", kcal: 500, note: "고친 메모" });
  assert.strictEqual(out[1], SEGS[1]);
});

test("구간: 비운 칸(null)은 내장 값 — 계산(minutesOf·climbStats)이 깨지지 않게", () => {
  const rows = [{ id: 2, km: 0, kakao_km: null, minutes: null, kcal: null, note: "", profile: [] }];
  assert.deepStrictEqual(segmentsFromServer(rows, SEGS)[1], SEGS[1]);
});
