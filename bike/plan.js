// AI 일주 일정 만들기 창 — 기본 조건(일정·출발·날짜) + AI 와 대화 + 하루 나누기 미리보기
//
// 흐름: 창이 열리면 거리로 먼저 나눠 보여 주고(splitDays) → AI 에게 일정을 받아(/api/plan) 미리보기를 바꿈
//       → 사용자가 대화로 "둘째 날 짧게" 처럼 말하면 AI 가 고친 일정으로 다시 바꿈.
// AI 답은 그대로 쓰지 않고 plan-core.js 의 normalizeAiPlan 으로 검사합니다. (km 는 공식 거리로 다시 셈)

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const DAY_OPTIONS = [2, 3, 4, 5];   // 버튼으로 고르는 일정. 그 밖(당일, 5박 6일 이상)은 "기타" 에서 AI 에게 말로
const MIN_DAYS = 1, MAX_DAYS = 7;   // "기타" 로 만들 수 있는 범위 (당일 ~ 6박 7일)
const SEG_KM = SEGMENTS.map((s) => s.km);
const SPOT_SEGS = SPOTS.map((s) => ({ id: s.id, seg: s.seg }));
const SUGGESTIONS = ["둘째 날 좀 짧게 해줘", "하루 더 늘려줘", "오르막 있는 날은 일찍 끝내고 싶어", "처음부터 다시 짜 줘"];
const OTHER_SUGGESTIONS = ["하루 만에 다 돌고 싶어", "6박 7일로 천천히 돌래", "처음부터 다시 짜 줘"];
const AI_TIMEOUT = 45000; // 모델 두 개를 차례로 써 볼 수 있어 넉넉히

// 상태: 일정은 주소(?days=4)에서 받고, 바뀌면 주소도 바꿔 새로고침해도 남게 합니다.
const params = new URLSearchParams(location.search);
const state = {
  days: (() => { const d = Number(params.get("days")); return Number.isInteger(d) && d >= MIN_DAYS && d <= MAX_DAYS ? d : 3; })(),
  start: 0,
  date: "",
  plan: [],        // [{day, from, to, segs, km, tip}]
  fromAi: false,   // 지금 미리보기가 AI 가 짠 것인지 (아니면 거리로만 나눈 것)
  history: [],     // AI 에게 보낼 앞 대화 [{role, text}]
  busy: false,
};

const LEVEL_COLOR = { 평지: "#3bb273", 언덕: "#f2b01d", 오르막: "#e2483d" };
const levelOfH = (h) => (h >= 80 ? "오르막" : h >= 40 ? "언덕" : "평지");
const cpName = (i) => CHECKPOINTS[i].name;

// ── 기본 조건 ─────────────────────────────────────────
function renderOptions() {
  const other = !DAY_OPTIONS.includes(state.days);
  $("opt-days").innerHTML = DAY_OPTIONS.map((d) =>
    `<button type="button" class="chip ${d === state.days ? "on" : ""}" data-d="${d}">${tripName(d)}</button>`).join("") +
    `<button type="button" class="chip ${other ? "on" : ""}" data-d="other">기타</button>`;
  $("opt-days").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    if (state.busy) return;
    if (b.dataset.d === "other") return pickOther();
    state.days = Number(b.dataset.d);
    renderSuggestions(SUGGESTIONS);
    conditionsChanged();
  }));
  $("plan-trip").textContent = tripName(state.days);
  history.replaceState(null, "", `?days=${state.days}`);
}

// 일정·출발이 바뀌면: 거리로 먼저 나눠 보여 주고 AI 에게 다시 짜 달라고 합니다.
function conditionsChanged() {
  resetToRule();
  render();
  askAi(`조건을 바꿨어요: ${tripName(state.days)}, ${cpName(state.start)} 출발. 이 조건으로 일정을 다시 짜 줘.`, { quiet: true });
}

// "기타": 당일 일주나 5박 6일 이상처럼 버튼에 없는 일정은 AI 에게 말로 정하게 합니다.
function pickOther() {
  renderSuggestions(OTHER_SUGGESTIONS);
  addBubble("ai", "원하는 일정을 말해 주세요. 예: \"하루 만에 다 돌고 싶어\", \"6박 7일로 천천히 돌래\" (당일 ~ 6박 7일까지 돼요)");
  $("chat-input").placeholder = "예: 하루 만에 다 돌고 싶어";
  $("chat-input").focus();
}

function renderSuggestions(list) {
  $("chat-suggest").innerHTML = list.map((t) => `<button type="button" class="chip">${t}</button>`).join("");
  $("chat-suggest").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => askAi(b.textContent)));
}

function resetToRule() {
  state.plan = splitDays(SEG_KM, state.days, state.start).map((d) => ({ ...d, tip: "" }));
  state.fromAi = false;
}

// ── 오른쪽: 요약 + 하루 나누기 미리보기 ─────────────────
function dayLabel(n) {
  if (!state.date) return `${n + 1}일차`;
  const d = new Date(`${state.date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${n + 1}일차 · ${d.getMonth() + 1}/${d.getDate()}(${"일월화수목금토"[d.getDay()]})`;
}

function render(changed = []) {
  renderOptions();
  $("plan-picked").innerHTML = [
    tripName(state.days),
    `${cpName(state.start)} 출발`,
    state.date ? `${state.date} 출발` : "날짜 미정",
    state.fromAi ? "✨ AI 가 짠 일정" : "거리로만 나눈 일정",
  ].map((t) => `<span>${t}</span>`).join("");

  $("plan-days").innerHTML = state.plan.map((d, n) => {
    const maxH = Math.max(...d.segs.map((i) => SEGMENTS[i].maxH));
    const lv = levelOfH(maxH);
    return `
      <li class="${changed.includes(n) ? "changed" : ""}">
        <span class="plan-day-name">${dayLabel(n)}</span>
        <b>${cpName(d.from)} → ${cpName(d.to)}</b>
        <span class="plan-day-meta">${d.km}km · 최고 ${maxH}m <i style="background:${LEVEL_COLOR[lv]}">${lv}</i></span>
        <span class="plan-day-bar">${d.segs.map((i) => `<span style="flex:${SEGMENTS[i].km};background:${LEVEL_COLOR[levelOfH(SEGMENTS[i].maxH)]}" title="${cpName(i)} → ${cpName((i + 1) % CHECKPOINTS.length)} ${SEGMENTS[i].km}km"></span>`).join("")}</span>
        ${d.tip ? `<span class="plan-day-line">💬 ${esc(d.tip)}</span>` : ""}
      </li>`;
  }).join("");
}

// ── 왼쪽 아래: AI 와 대화 ──────────────────────────────
function addBubble(who, text, extra = "") {
  const el = document.createElement("div");
  el.className = `bubble ${who} ${extra}`;
  el.textContent = text; // AI 답도 글자로만 넣습니다 (HTML 로 해석하지 않음)
  $("chat-log").appendChild(el);
  $("chat-log").scrollTop = $("chat-log").scrollHeight;
  return el;
}

function setBusy(on) {
  state.busy = on;
  $("chat-send").disabled = on;
  $("chat-input").disabled = on;
  $("plan-go").disabled = on;
  $("chat-suggest").querySelectorAll("button").forEach((b) => (b.disabled = on));
}

// AI 에게 보낼 자료: 인증센터·구간·쉼터와 지금 일정. (AI 는 이 안에서만 고르게 합니다)
function buildFacts() {
  const n = CHECKPOINTS.length;
  let cum = 0;
  const cps = [];
  for (let k = 0; k < n; k++) {
    const i = (state.start + k) % n;
    cps.push(`${i} ${cpName(i)} ${cum}km`);
    cum += SEGMENTS[i].km;
  }
  cps.push(`${state.start} ${cpName(state.start)} ${cum}km(한 바퀴 끝)`);
  return [
    `날 수: ${state.days} (${tripName(state.days)}), 출발 인증센터: ${state.start} ${cpName(state.start)}${state.date ? `, 출발 날짜: ${state.date}` : ""}`,
    `인증센터 (번호 이름 출발점에서 누적 km, 달리는 순서): ${cps.join(", ")}`,
    "구간 (번호: 출발→도착, km, 최고 고도): " + SEGMENTS.map((s, i) => `${i}: ${cpName(i)}→${cpName((i + 1) % n)} ${s.km}km 최고${s.maxH}m`).join("; "),
    "쉼터 (구간 번호: id 이름[분류, 길가/조금 들어감]): " + SEGMENTS.map((_, i) =>
      `${i}: ` + SPOTS.filter((s) => s.seg === i).map((s) => `${s.id} ${s.name}[${s.kind},${s.detour}]`).join(", ")).join("; "),
    "지금 일정: " + state.plan.map((d) => `${d.day}일차 to=${d.to} (${cpName(d.from)}→${cpName(d.to)}, ${d.km}km)`).join(" / "),
  ].join("\n");
}

async function askAi(message, { quiet = false } = {}) {
  if (state.busy) return;
  if (!quiet) addBubble("me", message);
  const waiting = addBubble("ai", "일정을 짜는 중이에요…", "waiting");
  setBusy(true);
  try {
    const res = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, facts: buildFacts(), history: state.history }),
      signal: AbortSignal.timeout(AI_TIMEOUT),
    });
    if (!res.ok) throw new Error(`서버 응답 ${res.status}`);
    const data = await res.json();
    const plan = normalizeAiPlan(data.days, SEG_KM, state.start, SPOT_SEGS);
    if (!plan) throw new Error("일정 형식이 맞지 않음");
    if (plan.length > MAX_DAYS) throw new Error("너무 긴 일정");

    // 무엇이 바뀌었는지 표시 (도착지나 쉼터가 달라진 날)
    const sig = (d) => d && `${d.from}-${d.to}-${d.tip}`;
    const changed = plan.map((d, k) => k).filter((k) => sig(plan[k]) !== sig(state.plan[k]));
    state.plan = plan;
    state.days = plan.length;
    state.fromAi = true;
    waiting.remove();
    addBubble("ai", data.reply || "일정을 짰어요. 오른쪽에서 확인해 보세요.");
    // km 는 AI 말 대신 공식 거리로 센 값을 따로 붙입니다. (AI 는 덧셈을 가끔 틀림)
    addBubble("ai", plan.map((d) => `${d.day}일차 ${d.km}km`).join(" · "), "summary");
    state.history.push({ role: "user", text: message }, { role: "ai", text: data.reply || "" });
    render(changed);
  } catch (e) {
    console.warn("AI 일정 실패:", e.message);
    waiting.remove();
    addBubble("ai", state.fromAi
      ? "지금은 AI 와 연결이 안 돼요. 일정은 바꾸지 않았어요. 잠시 뒤 다시 말해 주세요."
      : "지금은 AI 가 바빠 답을 못 받았어요. 오른쪽 일정은 거리로만 나눈 거예요. 잠시 뒤 아래 '처음부터 다시 짜 줘' 를 눌러 주세요.", "error");
  } finally {
    setBusy(false);
  }
}

// ── 시작 ─────────────────────────────────────────────
$("opt-start").innerHTML = CHECKPOINTS.map((c, i) => `<option value="${i}">${c.name}</option>`).join("");
$("opt-start").addEventListener("change", (e) => {
  if (state.busy) { e.target.value = state.start; return; }
  state.start = Number(e.target.value);
  conditionsChanged();
});
$("opt-date").min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
$("opt-date").addEventListener("change", (e) => { state.date = e.target.value; render(); }); // 날짜는 표시만 바뀜

renderSuggestions(SUGGESTIONS);
$("chat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("chat-input").value.trim();
  if (!text) return;
  $("chat-input").value = "";
  askAi(text);
});
// 마무리: "이 일정으로 도전!" → 전체 루트 창(trip.html)으로 넘어갑니다.
// 출발·끊는 곳·날짜는 주소에 담아(공유해도 같은 루트가 보이게), 한마디는 길어서 이 브라우저 안(sessionStorage)에만 넘깁니다.
$("plan-go").addEventListener("click", () => {
  if (state.busy) return;
  const cuts = cutsOf(state.plan);
  try {
    sessionStorage.setItem("bike-trip-tips", JSON.stringify({ start: state.start, cuts, tips: state.plan.map((d) => d.tip) }));
  } catch { /* 저장이 막힌 브라우저면 한마디 없이 넘어감 */ }
  location.href = tripUrl(state.start, cuts, state.date);
});

addBubble("ai", `안녕하세요! ${tripName(state.days)} 일정을 짜 볼게요. 다 짜면 "둘째 날 짧게", "하루 더" 처럼 말해서 고칠 수 있어요.`);
resetToRule();
render();
askAi("이 조건으로 일정을 짜 줘.", { quiet: true });
