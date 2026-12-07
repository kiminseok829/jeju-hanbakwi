// 관리자 화면(admin.html) 계산 — 화면을 만지지 않는 순수 함수만. admin.js 가 쓰고 node --test 로 확인합니다.
//
// 자료 4가지의 "칸 목록" 을 한 표(KINDS)에 적어 두고, 폼 그리기 · 서버 본문 만들기를 모두 이 표로 합니다.
// 그래서 칸이 하나 늘면 여기 한 줄만 더하면 됩니다. (칸 이름은 docs/api.md "관리자" 와 같음)

// type: text(글자) · int · float · bool · tags(쉼표로 나눈 글자 목록) · longtext(여러 줄)
// nullable: 비우면 null 로 보냄 / lockOnEdit: 고칠 때는 못 바꿈(번호) / required: 꼭 채움
const KINDS = {
  spots: {
    label: "쉼터",
    canCreate: true,
    fields: [
      { name: "id", label: "번호 (예: S021)", type: "text", required: true, lockOnEdit: true },
      { name: "segment_id", label: "구간(1~10)", type: "int", required: true },
      { name: "name", label: "이름", type: "text", required: true },
      { name: "kind", label: "분류 (해변 · 포구 …)", type: "text", required: true },
      { name: "detour", label: "들르는 길 (길가 · 조금 들어감)", type: "text", required: true },
      { name: "address", label: "주소", type: "text" },
      { name: "lat", label: "위도", type: "float", nullable: true },
      { name: "lng", label: "경도", type: "float", nullable: true },
      { name: "stay_min", label: "쉬는 시간(분)", type: "int" },
      { name: "ord", label: "길에서 만나는 순서", type: "int" },
      { name: "description", label: "설명", type: "longtext" },
      { name: "rider_tip", label: "라이더 한마디", type: "text" },
      { name: "image_url", label: "사진 주소", type: "text", nullable: true },
      { name: "image_credit", label: "사진 저작자 · 라이선스", type: "text", nullable: true },
      { name: "image_source_url", label: "사진 출처 주소", type: "text", nullable: true },
      { name: "featured", label: "구간 대표 쉼터", type: "bool" },
    ],
  },
  packing: {
    label: "준비물",
    canCreate: true,
    fields: [
      { name: "id", label: "번호 (보여 주는 순서)", type: "int", required: true, lockOnEdit: true },
      { name: "category", label: "묶음", type: "text", required: true },
      { name: "icon", label: "아이콘", type: "text" },
      { name: "name", label: "이름", type: "text", required: true },
      { name: "why", label: "왜 챙기나", type: "text" },
      { name: "surprise", label: "의외로 놓치기 쉬운 것", type: "bool" },
    ],
  },
  checkpoints: {
    label: "인증센터",
    canCreate: false, // 구간이 인증센터를 가리켜서 추가·삭제하면 코스가 끊김
    fields: [
      { name: "name", label: "이름", type: "text", required: true },
      { name: "area", label: "동네", type: "text", required: true },
      { name: "lat", label: "위도", type: "float", required: true },
      { name: "lng", label: "경도", type: "float", required: true },
      { name: "tags", label: "숙소 기호 (쉼표로 나눔)", type: "tags" },
      { name: "stay_note", label: "숙소 메모", type: "text" },
    ],
  },
  segments: {
    label: "구간",
    canCreate: false,
    fields: [
      { name: "km", label: "공식 거리(km)", type: "float", required: true },
      { name: "kakao_km", label: "카카오맵 거리(km)", type: "float", nullable: true },
      { name: "minutes", label: "예상 시간(분)", type: "int", nullable: true },
      { name: "kcal", label: "칼로리", type: "int", nullable: true },
      { name: "note", label: "메모", type: "text" },
    ],
  },
};

// 폼에서 읽은 글자(체크박스는 true/false) → 서버에 보낼 본문
function toBody(kind, values) {
  const body = {};
  for (const f of KINDS[kind].fields) {
    const raw = values[f.name];
    if (f.type === "bool") { body[f.name] = Boolean(raw); continue; }
    const text = String(raw ?? "").trim();
    if (f.type === "tags") { body[f.name] = text.split(",").map((t) => t.trim()).filter(Boolean); continue; }
    if (text === "") { body[f.name] = f.nullable ? null : (f.type === "int" || f.type === "float" ? 0 : ""); continue; }
    body[f.name] = f.type === "int" ? parseInt(text, 10) : f.type === "float" ? Number(text) : text;
  }
  return body;
}

// 서버 값 → 폼에 넣을 글자 (null 은 빈 칸)
function toForm(kind, row) {
  const form = {};
  for (const f of KINDS[kind].fields) {
    const v = row[f.name];
    form[f.name] = f.type === "bool" ? Boolean(v) : f.type === "tags" ? (v || []).join(", ") : v == null ? "" : String(v);
  }
  return form;
}

// 찾기 주소. 구간 거르기는 쉼터에만 있음
// cursor: 앞 응답의 next_cursor ("더 보기" 때만). 쪽 크기는 서버 기본(20)을 씁니다.
function listQuery(kind, { q, segment, cursor }) {
  const params = new URLSearchParams();
  if ((q || "").trim()) params.set("q", q.trim());
  if (kind === "spots" && segment) params.set("segment", segment);
  if (cursor) params.set("cursor", cursor);
  const qs = params.toString();
  return `/bike/admin/${kind}${qs ? `?${qs}` : ""}`;
}

// 서버 답(상태 코드) → 사람이 읽을 말. 0 은 서버에 닿지 못함
function statusMessage(status, detail) {
  if (status === 0) return "서버에 연결하지 못했어요. 서버가 켜져 있는지 확인해 주세요.";
  if (status === 401) return "로그인이 필요해요.";
  if (status === 403) return "관리자 확인 기한이 지났어요. 다시 로그인해 주세요.";
  if (status === 404) return "이미 지워졌거나 없는 자료예요.";
  if (status === 409) return "같은 번호가 이미 있어요. 다른 번호를 써 주세요.";
  if (status === 422) {
    const first = Array.isArray(detail) && detail[0];
    const where = first ? ` (${(first.loc || []).slice(1).join(".")})` : "";
    return `값이 알맞지 않아요${where}. 칸을 다시 확인해 주세요.`;
  }
  if (status === 429) return typeof detail === "string" ? detail : "AI 사용량 한도에 걸렸어요. 잠시 뒤 다시 해 주세요.";
  if (status === 503) return typeof detail === "string" ? detail : "서버가 지금 답할 수 없어요.";
  return `서버 오류(${status})가 났어요.`;
}

// 목록 한 줄의 제목
function rowTitle(kind, row) {
  if (kind === "spots") return `${row.segment_id}구간 · ${row.name}`;
  if (kind === "packing") return `${row.icon ? `${row.icon} ` : ""}${row.name}`;
  if (kind === "checkpoints") return `${row.id}. ${row.name}`;
  return `${row.id}구간 ${row.from_name} → ${row.to_name}`;
}

// 목록 한 줄의 작은 설명
function rowSub(kind, row) {
  if (kind === "spots") return [row.id, row.kind, row.detour, row.address].filter(Boolean).join(" · ");
  if (kind === "packing") return [row.category, row.why].filter(Boolean).join(" · ");
  if (kind === "checkpoints") return [row.area, (row.tags || []).join(", ")].filter(Boolean).join(" · ");
  return [`${row.km}km`, row.minutes != null ? `${row.minutes}분` : "", row.note].filter(Boolean).join(" · ");
}

// ---------------------------------------------------------------- AI 에게 시키기 (미리보기 그리기)

const AI_FIELD_LABELS = {
  category: "분류", icon: "아이콘", name: "이름", why: "챙길 이유", surprise: "의외로 놓치기 쉬움",
  kind: "분류", detour: "길에서", stay_min: "쉬는 시간(분)", description: "설명", rider_tip: "라이더 한마디",
};
const AI_OPS = { add: "➕ 추가", update: "✏️ 고치기", delete: "🗑️ 지우기" };

// 미리보기 한 줄의 제목: "➕ 추가 · 준비물 · 우비"
function aiChangeTitle(ch) {
  return `${AI_OPS[ch.op] || ch.op} · ${ch.table === "spots" ? "쉼터" : "준비물"} · ${ch.name || ch.id}`;
}

const showValue = (v) => (v === true ? "예" : v === false ? "아니오" : v == null || v === "" ? "(비어 있음)" : String(v));

// 바뀌는 칸들: [{ label, before, after }]. 추가는 after 만, 지우기는 before 만.
function aiChangeDiff(ch) {
  const keys = Object.keys(ch.after || ch.before || {}).filter((k) => k in AI_FIELD_LABELS);
  return keys.map((k) => ({
    label: AI_FIELD_LABELS[k],
    before: ch.before ? showValue(ch.before[k]) : null,
    after: ch.after ? showValue(ch.after[k]) : null,
  }));
}

// 이어 말하기: 대화 기록에 관리자 말과 AI 답을 더함. 서버가 20개까지 받으므로 최근 20개만 남김.
const AI_HISTORY_MAX = 20;
function aiNextHistory(history, userText, aiText) {
  const next = [...history, { role: "user", text: String(userText).slice(0, 500) }];
  if (aiText) next.push({ role: "ai", text: String(aiText).slice(0, 500) });
  return next.slice(-AI_HISTORY_MAX);
}

if (typeof module !== "undefined") {
  module.exports = { KINDS, toBody, toForm, listQuery, statusMessage, rowTitle, rowSub, aiChangeTitle, aiChangeDiff, aiNextHistory };
}
