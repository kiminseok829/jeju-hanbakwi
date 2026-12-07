// admin-core.js 계산 확인:  node --test bike/   (저장소 맨 위 폴더에서)
const test = require("node:test");
const assert = require("node:assert");
const { KINDS, toBody, toForm, listQuery, statusMessage, rowTitle, aiChangeTitle, aiChangeDiff, aiNextHistory } = require("./admin-core.js");

test("쉼터·준비물만 추가·지우기, 인증센터·구간은 고치기만", () => {
  assert.strictEqual(KINDS.spots.canCreate, true);
  assert.strictEqual(KINDS.packing.canCreate, true);
  assert.strictEqual(KINDS.checkpoints.canCreate, false);
  assert.strictEqual(KINDS.segments.canCreate, false);
});

test("폼 글자 → 서버 본문: 숫자·참거짓·빈 칸(null)·태그", () => {
  const spot = toBody("spots", {
    id: " S900 ", segment_id: "3", name: "새 쉼터", address: "", lat: "33.41", lng: "", kind: "포구", detour: "길가",
    stay_min: "15", description: "", rider_tip: "", image_url: "", image_credit: "", image_source_url: "", ord: "", featured: true,
  });
  assert.deepStrictEqual(
    [spot.id, spot.segment_id, spot.lat, spot.lng, spot.stay_min, spot.ord, spot.featured, spot.image_url],
    ["S900", 3, 33.41, null, 15, 0, true, null],
  );
  const cp = toBody("checkpoints", { name: "용두암", area: "용담", lat: "33.5", lng: "126.5", tags: "호텔, 게스트하우스 ,", stay_note: "" });
  assert.deepStrictEqual(cp.tags, ["호텔", "게스트하우스"]);
  const seg = toBody("segments", { km: "21.5", kakao_km: "", minutes: "60", kcal: "", note: "바람" });
  assert.deepStrictEqual(seg, { km: 21.5, kakao_km: null, minutes: 60, kcal: null, note: "바람" });
});

test("고칠 때는 id 칸을 막고, 서버 값 → 폼 글자", () => {
  const form = toForm("checkpoints", { id: 1, name: "용두암", area: "용담", lat: 33.5, lng: 126.5, tags: ["호텔", "카페"], stay_note: null });
  assert.strictEqual(form.tags, "호텔, 카페");
  assert.strictEqual(form.stay_note, "");
  assert.strictEqual(KINDS.spots.fields.find((f) => f.name === "id").lockOnEdit, true);
});

test("찾기 주소: 빈 칸은 빼고 한글은 인코딩", () => {
  assert.strictEqual(listQuery("spots", { q: "", segment: "" }), "/bike/admin/spots");
  assert.strictEqual(listQuery("spots", { q: "해변", segment: "2" }), "/bike/admin/spots?q=%ED%95%B4%EB%B3%80&segment=2");
  assert.strictEqual(listQuery("packing", { q: " 귤 ", segment: "2" }), "/bike/admin/packing?q=%EA%B7%A4"); // 구간은 쉼터만
});

test("더 보기 주소: 같은 찾기 조건에 커서만 더함", () => {
  assert.strictEqual(listQuery("spots", { q: "해변", segment: "", cursor: "WzMsIlMwMDciXQ" }),
    "/bike/admin/spots?q=%ED%95%B4%EB%B3%80&cursor=WzMsIlMwMDciXQ");
  assert.strictEqual(listQuery("segments", { q: "", cursor: null }), "/bike/admin/segments");
});

test("상태 코드 → 보여 줄 말", () => {
  assert.match(statusMessage(401), /로그인/);
  assert.match(statusMessage(403), /다시 로그인/);
  assert.match(statusMessage(409), /이미/);
  assert.match(statusMessage(0), /서버에 연결하지 못했어요/);
  assert.match(statusMessage(422, [{ loc: ["body", "name"], msg: "too short" }]), /name/);
});

test("목록 한 줄 제목", () => {
  assert.strictEqual(rowTitle("segments", { id: 1, from_name: "용두암", to_name: "다락쉼터" }), "1구간 용두암 → 다락쉼터");
  assert.strictEqual(rowTitle("packing", { id: 1, icon: "🍊", name: "귤" }), "🍊 귤");
});

test("AI 미리보기: 제목과 바뀌는 칸", () => {
  const add = { op: "add", table: "packing", id: 31, name: "우비", before: null,
    after: { id: 31, category: "작지만 꼭 필요한 것", icon: "🧥", name: "우비", why: "", surprise: false } };
  assert.strictEqual(aiChangeTitle(add), "➕ 추가 · 준비물 · 우비");
  const rows = aiChangeDiff(add);
  assert.deepStrictEqual(rows.map((r) => r.label), ["분류", "아이콘", "이름", "챙길 이유", "의외로 놓치기 쉬움"]); // id 는 안 보임
  assert.deepStrictEqual(rows.slice(3).map((r) => [r.before, r.after]), [[null, "(비어 있음)"], [null, "아니오"]]);

  const upd = { op: "update", table: "spots", id: "S002", name: "산방산", before: { rider_tip: "" }, after: { rider_tip: "그늘" } };
  assert.strictEqual(aiChangeTitle(upd), "✏️ 고치기 · 쉼터 · 산방산");
  assert.deepStrictEqual(aiChangeDiff(upd), [{ label: "라이더 한마디", before: "(비어 있음)", after: "그늘" }]);

  const del = { op: "delete", table: "packing", id: 3, name: "", before: { name: "지퍼백" }, after: null };
  assert.strictEqual(aiChangeTitle(del), "🗑️ 지우기 · 준비물 · 3");
  assert.deepStrictEqual(aiChangeDiff(del), [{ label: "이름", before: "지퍼백", after: null }]);
  assert.match(statusMessage(429, "오늘 AI 사용량을 다 썼어요."), /사용량/);
});

test("이어 말하기 기록: 관리자 말 + AI 답, 최근 20개만", () => {
  const h1 = aiNextHistory([], "우비 추가해 줘", "우비를 넣었어요.");
  assert.deepStrictEqual(h1, [{ role: "user", text: "우비 추가해 줘" }, { role: "ai", text: "우비를 넣었어요." }]);
  assert.strictEqual(aiNextHistory(h1, "이유 짧게", "").length, 3);          // AI 답이 비면 관리자 말만
  let h = [];
  for (let i = 0; i < 15; i++) h = aiNextHistory(h, `말${i}`, `답${i}`);
  assert.strictEqual(h.length, 20);
  assert.strictEqual(h[0].text, "말5");                                     // 오래된 것부터 빠짐
  assert.strictEqual(aiNextHistory([], "x".repeat(600), "").at(0).text.length, 500);
});
