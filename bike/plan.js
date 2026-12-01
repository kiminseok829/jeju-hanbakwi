// AI 일주 일정 만들기 창 — 기본 조건(일정·출발·날짜) + AI 와 대화 + 하루 나누기 미리보기
//
// 흐름: 창이 열리면 거리로 먼저 나눠 보여 주고(splitFree) → AI 에게 일정을 받아(/api/plan) 미리보기를 바꿈
//       → 사용자가 대화로 "둘째 날 짧게" 처럼 말하면 AI 가 고친 일정으로 다시 바꿈.
// 하루는 인증센터만이 아니라 길 위의 이름 있는 곳(쉼터·포구 등, STOPS)에서 끝날 수 있습니다.
// AI 답은 그대로 쓰지 않고 plan-core.js 의 normalizeAiStops 로 검사합니다. (km 는 화면이 다시 셈)

const $ = (id) => document.getElementById(id);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const DAY_OPTIONS = [2, 3, 4, 5];   // 버튼으로 고르는 일정. 그 밖(당일, 5박 6일 이상)은 "기타" 에서 AI 에게 말로
// "기타" 는 날 수에 제한이 없습니다. 하루는 멈출 곳(약 90곳)에서 끝나므로, 날 수는 멈출 곳 수까지만 됩니다(maxDays()).
const MIN_DAYS = 1;
const URL_MAX_DAYS = 120; // 주소로 받을 수 있는 날 수 (멈출 곳 목록을 만든 뒤 maxDays() 로 다시 맞춤)
const SEG_KM = SEGMENTS.map((s) => s.km);
const PLACES = placesFrom(SPOTS, LANDMARKS); // 멈출 곳 후보: 쉼터 + 포구·항
const SUGGESTIONS = ["둘째 날 좀 짧게 해줘", "하루 더 늘려줘", "오르막 있는 날은 일찍 끝내고 싶어", "처음부터 다시 짜 줘"];
const OTHER_SUGGESTIONS = ["하루 만에 다 돌고 싶어", "열흘 동안 천천히 돌래", "보름 동안 하루 15km 씩만", "처음부터 다시 짜 줘"];
const AI_TIMEOUT = 45000; // 모델 두 개를 차례로 써 볼 수 있어 넉넉히

// 상태: 일정은 주소(?days=4)에서 받고, 바뀌면 주소도 바꿔 새로고침해도 남게 합니다.
const params = new URLSearchParams(location.search);
const state = {
  days: (() => { const d = Number(params.get("days")); return Number.isInteger(d) && d >= MIN_DAYS && d <= URL_MAX_DAYS ? d : 3; })(),
  start: 0,
  date: "",
  plan: [],        // [{day, from, to, fromKm, toKm, km, tip}]  (from·to 는 멈출 곳)
  fromAi: false,   // 지금 미리보기가 AI 가 짠 것인지 (아니면 거리로만 나눈 것)
  history: [],     // AI 에게 보낼 앞 대화 [{role, text}]
  busy: false,
};

const LEVEL_COLOR = { 평지: "#3bb273", 언덕: "#f2b01d", 오르막: "#e2483d" };
const levelOfH = (h) => (h >= 80 ? "오르막" : h >= 40 ? "언덕" : "평지");
const cpName = (i) => CHECKPOINTS[i].name;

// 출발 인증센터가 바뀌면 한 바퀴 선(km)과 멈출 수 있는 곳 목록을 다시 만듭니다.
let LOOP = null, STOPS = [];
function buildStops() {
  LOOP = buildLoop(ROUTE, SEG_KM, state.start);
  STOPS = makeStops(LOOP, SEG_KM, state.start, CHECKPOINTS, PLACES);
  state.days = Math.min(state.days, maxDays());
}
// 하루에 적어도 멈출 곳 한 곳씩은 지나야 하므로, 가장 긴 일정 = 멈출 곳 수
const maxDays = () => STOPS.length - 1;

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
  addBubble("ai", "원하는 일정을 말해 주세요. 예: \"하루 만에 다 돌고 싶어\", \"열흘 동안 천천히\", \"보름 동안 하루 15km 씩만\" (며칠이든 돼요)");
  $("chat-input").placeholder = "예: 하루 만에 다 돌고 싶어";
  $("chat-input").focus();
}

function renderSuggestions(list) {
  $("chat-suggest").innerHTML = list.map((t) => `<button type="button" class="chip">${t}</button>`).join("");
  $("chat-suggest").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => askAi(b.textContent)));
}

function resetToRule() {
  state.plan = splitFree(STOPS, state.days);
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
    const maxH = maxHeightBetween(SEGMENTS, state.start, d.fromKm, d.toKm);
    const lv = levelOfH(maxH);
    const legs = legsBetween(SEG_KM, state.start, d.fromKm, d.toKm);
    return `
      <li class="${changed.includes(n) ? "changed" : ""}">
        <span class="plan-day-name">${dayLabel(n)}</span>
        <b>${esc(d.from.name)} → ${esc(d.to.name)}</b>
        <span class="plan-day-meta">${d.km}km · 최고 ${maxH}m <i style="background:${LEVEL_COLOR[lv]}">${lv}</i></span>
        <span class="plan-day-bar">${legs.map((l) => `<span style="flex:${l.km};background:${LEVEL_COLOR[levelOfH(SEGMENTS[l.seg].maxH)]}" title="${cpName(l.seg)} → ${cpName((l.seg + 1) % CHECKPOINTS.length)} 구간 ${l.km}km"></span>`).join("")}</span>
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

// AI 에게 보낼 자료: 멈출 수 있는 곳(km)·구간·지금 일정과, 화면이 미리 계산한 나누기 표. (AI 는 이 안에서만 고르게 합니다)
function buildFacts() {
  const n = CHECKPOINTS.length;
  const kindName = { cp: "인증센터", port: "포구·항" };
  return [
    `날 수: ${state.days} (${tripName(state.days)}), 출발 인증센터: ${cpName(state.start)}${state.date ? `, 출발 날짜: ${state.date}` : ""}`,
    "멈출 수 있는 곳 (id 이름[종류] 출발점에서 km, 달리는 순서. 인증센터 도장은 지나가며 찍으므로 하루를 어디서 마쳐도 됨): " +
      STOPS.map((st) => `${st.id} ${st.name}[${kindName[st.kind] || st.kind}] ${st.km.toFixed(1)}km${st.end ? "(한 바퀴 끝)" : ""}`).join(", "),
    "구간 (출발→도착, km, 최고 고도): " + SEGMENTS.map((sg, i) => `${cpName(i)}→${cpName((i + 1) % n)} ${sg.km}km 최고${sg.maxH}m`).join("; "),
    "지금 일정: " + state.plan.map((d) => `${d.day}일차 to=${d.to.id} (${d.from.name}→${d.to.name}, ${d.km}km)`).join(" / "),
    ...distanceTables(),
  ].join("\n");
}

// AI 가 거리를 직접 더하지 않게, 화면이 미리 계산한 표를 줍니다. (AI 는 덧셈·나누기를 자주 틀림)
function distanceTables() {
  const splits = [];
  // 날 수 표: 1~10일과 지금 날 수 근처 (날이 많으면 표가 너무 길어져서)
  const dayList = [...new Set([...Array(10).keys()].map((k) => k + 1).concat([state.days - 1, state.days, state.days + 1, 14, 15, 20, 30]))]
    .filter((d) => d >= MIN_DAYS && d <= maxDays()).sort((a, b) => a - b);
  for (const d of dayList) {
    const p = splitFree(STOPS, d);
    // 날이 많으면 도착 id 는 빼고 거리만 (AI 는 rebalance 로 날 수만 말하면 되므로)
    const name = `${d}일(${tripName(d)})`;
    splits.push(d <= 10 ? `${name} to=[${p.map((x) => x.to.id).join(",")}] ${p.map((x) => x.km).join("·")}km (가장 긴 날 ${Math.max(...p.map((x) => x.km))}km)`
      : `${name} 가장 긴 날 ${Math.max(...p.map((x) => x.km))}km`);
  }
  const limits = [10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 100, 120, 150].map((km) => {
    const need = minDaysFree(STOPS, km);
    return `${km}km 이하: ${need === Infinity ? "불가능(멈출 곳 사이가 더 멂)" : `${need}일`}`;
  });
  const gaps = STOPS.slice(1).map((st, k) => ({ from: STOPS[k], to: st, km: st.km - STOPS[k].km }));
  const widest = gaps.reduce((a, g) => (g.km > a.km ? g : a), gaps[0]);
  return [
    `멈출 곳 사이 가장 먼 간격: ${widest.from.name}→${widest.to.name} ${widest.km.toFixed(1)}km`,
    `날 수별 가장 고른 나누기 (가장 긴 날이 가장 짧게): ${splits.join(" / ")}`,
    `하루 최대 거리 조건 → 필요한 날 수: ${limits.join(", ")}`,
  ];
}

async function askAi(message, { quiet = false, fillingTips = false } = {}) {
  if (state.busy) return;
  if (!quiet) addBubble("me", message);
  const waiting = addBubble("ai", fillingTips ? "날마다 한마디를 붙이는 중이에요…" : "일정을 짜는 중이에요…", "waiting");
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

    // 하루 나누기는 화면이 정합니다. AI 는 말의 종류(action)와 한마디만:
    //   keep → 지금 나누기 그대로, rebalance → days_count 일로 가장 고르게(splitFree), custom → AI 가 정한 멈출 곳(검사 후)
    const aiPlan = normalizeAiStops(data.days, STOPS);
    let plan = aiPlan;
    if (data.action === "rebalance" && data.days_count >= MIN_DAYS) {
      data.days_count = Math.min(data.days_count, maxDays());
      plan = mergeTips(splitFree(STOPS, data.days_count), aiPlan);
    } else if (data.action === "keep") {
      plan = mergeTips(state.plan, aiPlan, true);
    }

    // AI 와는 연결됐지만 답을 쓸 수 없는 경우: 연결 오류와 다르게 알려 줍니다.
    if (!plan) {
      waiting.remove();
      addBubble("ai", "AI 답을 일정으로 바꾸지 못했어요. 다른 말로 다시 말해 주세요. 일정은 그대로 뒀어요.", "error");
      state.history.push({ role: "user", text: message }, { role: "ai", text: "(일정을 바꾸지 못함)" });
      return;
    }

    // 무엇이 바뀌었는지 표시 (도착지나 한마디가 달라진 날)
    const sig = (d) => d && `${d.fromKm}-${d.toKm}-${d.tip}`;
    const route = (p) => p.map((d) => d.to.id).join(",");
    const changed = plan.map((d, k) => k).filter((k) => sig(plan[k]) !== sig(state.plan[k]));
    const sameRoute = route(plan) === route(state.plan);
    state.plan = plan;
    state.days = plan.length;
    state.fromAi = true;
    waiting.remove();
    if (!fillingTips) { // 한마디만 채우는 뒤따름 요청은 말풍선 없이 카드만 바꿈
      addBubble("ai", data.reply || "일정을 짰어요. 오른쪽에서 확인해 보세요.");
      // km 는 AI 말 대신 공식 거리로 센 값을 따로 붙입니다. 도착지가 그대로면 그렇다고 분명히 적습니다. (AI 가 "바꿨다" 고만 말할 때가 있음)
      addBubble("ai", plan.map((d) => `${d.day}일차 ${d.km}km`).join(" · ") + (sameRoute && !quiet ? "  (하루 나누기는 그대로예요)" : ""), "summary");
      state.history.push({ role: "user", text: message }, { role: "ai", text: data.reply || "" });
    }
    render(changed);
    // 다시 나눈 날에 한마디가 비었으면(AI 가 다른 나누기를 생각하고 썼을 때) 한 번만 한마디를 다시 받아 옵니다.
    if (plan.some((d) => !d.tip) && !fillingTips) {
      setTimeout(() => askAi("하루 나누기는 그대로 두고, 날마다 한마디만 붙여 줘.", { quiet: true, fillingTips: true }), 0);
    }
  } catch (e) {
    // 여기는 서버·인터넷 문제만: 서버가 꺼졌거나, 시간이 넘었거나, AI 가 바쁨(502·503)
    console.warn("AI 일정 실패:", e.message);
    waiting.remove();
    addBubble("ai", state.fromAi
      ? "지금은 AI 와 연결이 안 돼요(서버가 바쁘거나 응답이 늦어요). 일정은 바꾸지 않았어요. 잠시 뒤 다시 말해 주세요."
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
  buildStops();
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
  const ids = state.plan.slice(0, -1).map((d) => d.to.id);
  try {
    sessionStorage.setItem("bike-trip-tips", JSON.stringify({ start: state.start, ids, tips: state.plan.map((d) => d.tip) }));
  } catch { /* 저장이 막힌 브라우저면 한마디 없이 넘어감 */ }
  location.href = tripUrl(state.start, state.plan, state.date);
});

addBubble("ai", `안녕하세요! ${tripName(state.days)} 일정을 짜 볼게요. 하루는 인증센터가 아니어도 쉬고 싶은 곳(쉼터·포구 등)에서 마칠 수 있어요. "둘째 날 짧게", "하루 30km 이하로" 처럼 말해서 고쳐 보세요.`);
buildStops();
resetToRule();
render();
askAi("이 조건으로 일정을 짜 줘.", { quiet: true });
