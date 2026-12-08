// live-data-core.js 계산 확인:  node --test bike/   (저장소 맨 위 폴더에서)
const test = require("node:test");
const assert = require("node:assert");
const { formatMinutes, packingFromServer, checkpointsFromServer, segmentsFromServer, safeText, safeUrl, spotsForAi, localSpotPage, askFallbackNote } = require("./live-data-core.js");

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

// ── 서버 글 안전하게 (저장형 XSS 막기, 2026-12-07 보안 진단 1번) ──
test("safeText: HTML 이 될 수 있는 글자를 비슷한 모양의 안전한 글자로", () => {
  assert.strictEqual(safeText('<img src=x onerror="alert(1)">'), "＜img src=x onerror=＂alert(1)＂＞");
  assert.strictEqual(safeText("it's `ok` & 좋음"), "it＇s ｀ok｀ & 좋음");
  assert.strictEqual(safeText("용두암 · 해안도로"), "용두암 · 해안도로"); // 보통 글은 그대로
  assert.strictEqual(safeText(null), null); // 글이 아니면 손대지 않음 (빈 값 처리는 원래 함수가)
  assert.strictEqual(safeText(15), 15);
});

test("safeUrl: http(s) 주소와 사이트 안 경로만, 나머지(javascript: 등)는 빈 글자", () => {
  assert.strictEqual(safeUrl("https://example.com/a.jpg"), "https://example.com/a.jpg");
  assert.strictEqual(safeUrl("images/spots/a.jpg"), "images/spots/a.jpg");
  assert.strictEqual(safeUrl("#"), "#");
  assert.strictEqual(safeUrl("javascript:alert(1)"), "");
  assert.strictEqual(safeUrl(" JavaScript:alert(1)"), "");
  assert.strictEqual(safeUrl("data:text/html,<b>"), "");
  assert.strictEqual(safeUrl('https://a.com/" onerror="x'), ""); // 따옴표로 속성을 끊으려는 주소
  assert.strictEqual(safeUrl(null), "");
});

test("서버 자료 바꾸기: 준비물·인증센터·구간 글에 섞인 태그가 무력해짐", () => {
  const pack = packingFromServer([{ id: 1, name: "<b>물</b>", category: "먹을 것", why: '"x"', surprise: false }], PACKING);
  assert.strictEqual(pack[0].items[0].name, "＜b＞물＜/b＞");
  assert.strictEqual(pack[0].items[0].why, "＂x＂");
  const cps = checkpointsFromServer([{ id: 1, name: "<script>", area: "a'", tags: ["<i>"], stay_note: "<img>" }], CPS);
  assert.strictEqual(cps[0].name, "＜script＞");
  assert.strictEqual(cps[0].area, "a＇");
  assert.deepStrictEqual(cps[0].tags, ["＜i＞"]);
  assert.strictEqual(cps[0].stay, "＜img＞");
  assert.strictEqual(segmentsFromServer([{ id: 1, note: "<svg onload=x>" }], SEGS)[0].note, "＜svg onload=x＞");
});

// ── 쉼터: AI 질문 자료는 구간마다 대표 4곳만 ──
const sp = (id, seg, extra = {}) => ({ id, seg, name: `곳${id}`, kind: "해변", ...extra });

test("spotsForAi: 구간마다 4곳만 — 231곳을 다 보내지 않음", () => {
  const spots = [];
  for (let seg = 0; seg < 10; seg++) for (let i = 0; i < 23; i++) spots.push(sp(`S${seg}-${i}`, seg));
  const picked = spotsForAi(spots);
  assert.strictEqual(picked.length, 40);
  for (let seg = 0; seg < 10; seg++) assert.strictEqual(picked.filter((s) => s.seg === seg).length, 4);
});

test("spotsForAi: AI 가 고른 대표가 먼저, 그다음 featured, 가게는 맨 뒤", () => {
  const spots = [sp("cafe", 0, { kind: "카페" }), sp("a", 0), sp("b", 0), sp("f", 0, { featured: true }), sp("c", 0), sp("d", 0)];
  assert.deepStrictEqual(spotsForAi(spots).map((s) => s.id), ["f", "a", "b", "c"]);
  assert.deepStrictEqual(spotsForAi(spots, { 0: ["d", "없는곳"] }).map((s) => s.id), ["d", "f", "a", "b"]);
  assert.deepStrictEqual(spotsForAi(spots.slice(0, 2)).map((s) => s.id), ["a", "cafe"]); // 모자라면 가게도
});

test("localSpotPage: 서버 /bike/spots 와 같은 모양으로 쪽을 나눔", () => {
  const list = Array.from({ length: 10 }, (_, i) => i);
  const p1 = localSpotPage(list, null, 4);
  assert.deepStrictEqual(p1, { items: [0, 1, 2, 3], total: 10, next_cursor: "4" });
  const p3 = localSpotPage(list, "8", 4);
  assert.deepStrictEqual(p3, { items: [8, 9], total: 10, next_cursor: null });
  assert.deepStrictEqual(localSpotPage([], null, 4), { items: [], total: 0, next_cursor: null });
});

// ── AI 질문 자동 답변의 까닭: 키가 있는데 "AI 연결 전" 이라고 하지 않기 ──
test("askFallbackNote: 서버가 준 까닭마다 다른 안내", () => {
  assert.match(askFallbackNote(502, { error: "ai_failed", reason: "slow" }), /늦어/);
  assert.match(askFallbackNote(502, { error: "ai_failed", reason: "busy" }), /붐벼/);
  assert.match(askFallbackNote(502, { error: "ai_failed" }), /답하지 못해/);
  assert.match(askFallbackNote(503, { error: "no_key" }), /AI 연결 전/);
  assert.match(askFallbackNote(413, { error: "too_large" }), /너무 커서/);
  assert.match(askFallbackNote(429, { error: "limit", message: "AI 에게 너무 빨리 물어봤어요." }), /^AI 에게 너무 빨리 물어봤어요\. 그동안은/);
  assert.match(askFallbackNote(0), /닿지 못해/);
  for (const [st, b] of [[502, { error: "ai_failed", reason: "slow" }], [413, {}], [0, undefined], [500, {}]]) {
    assert.doesNotMatch(askFallbackNote(st, b), /연결 전/);
  }
});
