// AI 일주 일정 만들기 창 — 세부사항 고르기와 하루 나누기 미리보기
// 계산(하루 나누기)은 plan-core.js, 구간·인증센터 자료는 data.js 를 씁니다.

const $ = (id) => document.getElementById(id);

// 고를 수 있는 것들. (세부 항목은 앞으로 바뀔 수 있어 한곳에 모아 둠)
const OPTIONS = {
  days: [2, 3, 4, 5],
  pace: [
    { id: "easy", label: "🐢 여유롭게", note: "사진·카페 많이, 일찍 숙소로" },
    { id: "normal", label: "🚲 보통", note: "하루 5~6시간 달리기" },
    { id: "hard", label: "🔥 도전", note: "쉬는 곳 적게, 빠르게" },
  ],
  likes: ["카페", "해변", "오름·산", "포구", "바위·절벽", "폭포", "문화·역사", "해안도로"],
  stay: ["게스트하우스", "호텔", "펜션·민박", "상관없음"],
};

// 고른 상태. 일정은 주소(?days=4)에서 받고, 바뀌면 주소도 바꿔 새로고침해도 그대로 남게 합니다.
const params = new URLSearchParams(location.search);
const state = {
  days: OPTIONS.days.includes(Number(params.get("days"))) ? Number(params.get("days")) : 3,
  start: 0,
  date: "",
  pace: "normal",
  likes: new Set(),
  stay: "상관없음",
};

const LEVEL_COLOR = { 평지: "#3bb273", 언덕: "#f2b01d", 오르막: "#e2483d" };
const levelOfH = (h) => (h >= 80 ? "오르막" : h >= 40 ? "언덕" : "평지");

function chips(el, items, isOn, onPick) {
  $(el).innerHTML = items.map((it, k) => `<button type="button" class="chip ${isOn(it) ? "on" : ""}" data-k="${k}">${it.label || it}</button>`).join("");
  $(el).querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { onPick(items[Number(b.dataset.k)]); render(); }));
}

// 출발 날짜 + n일 → "12/5(금)"
function dayLabel(n) {
  if (!state.date) return `${n + 1}일차`;
  const d = new Date(`${state.date}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${n + 1}일차 · ${d.getMonth() + 1}/${d.getDate()}(${"일월화수목금토"[d.getDay()]})`;
}

function render() {
  chips("opt-days", OPTIONS.days.map((d) => ({ d, label: tripName(d) })), (o) => o.d === state.days, (o) => {
    state.days = o.d;
    history.replaceState(null, "", `?days=${o.d}`);
  });
  chips("opt-pace", OPTIONS.pace, (p) => p.id === state.pace, (p) => { state.pace = p.id; });
  chips("opt-likes", OPTIONS.likes, (l) => state.likes.has(l), (l) => { state.likes.has(l) ? state.likes.delete(l) : state.likes.add(l); });
  chips("opt-stay", OPTIONS.stay, (s) => s === state.stay, (s) => { state.stay = s; });
  $("plan-trip").textContent = tripName(state.days);

  const pace = OPTIONS.pace.find((p) => p.id === state.pace);
  $("plan-picked").innerHTML = [
    tripName(state.days),
    `${CHECKPOINTS[state.start].name} 출발`,
    state.date ? `${state.date} 출발` : "날짜 미정",
    `${pace.label} (${pace.note})`,
    state.likes.size ? `좋아하는 것: ${[...state.likes].join(", ")}` : "좋아하는 것: 아직 안 고름",
    `숙소: ${state.stay}`,
  ].map((t) => `<span>${t}</span>`).join("");

  // 하루 나누기: 인증센터에서만 끊고, 하루 거리가 고르게
  const plan = splitDays(SEGMENTS.map((s) => s.km), state.days, state.start);
  $("plan-days").innerHTML = plan.map((d, n) => {
    const maxH = Math.max(...d.segs.map((i) => SEGMENTS[i].maxH));
    const lv = levelOfH(maxH);
    return `
      <li>
        <span class="plan-day-name">${dayLabel(n)}</span>
        <b>${CHECKPOINTS[d.from].name} → ${CHECKPOINTS[d.to].name}</b>
        <span class="plan-day-meta">${d.km}km · 최고 ${maxH}m <i style="background:${LEVEL_COLOR[lv]}">${lv}</i></span>
        <span class="plan-day-bar">${d.segs.map((i) => `<span style="flex:${SEGMENTS[i].km};background:${LEVEL_COLOR[levelOfH(SEGMENTS[i].maxH)]}" title="${CHECKPOINTS[i].name} → ${CHECKPOINTS[(i + 1) % CHECKPOINTS.length].name} ${SEGMENTS[i].km}km"></span>`).join("")}</span>
      </li>`;
  }).join("");
  $("plan-note").textContent = "";
}

$("opt-start").innerHTML = CHECKPOINTS.map((c, i) => `<option value="${i}">${c.name}</option>`).join("");
$("opt-start").addEventListener("change", (e) => { state.start = Number(e.target.value); render(); });
// 날짜는 오늘부터 고를 수 있게
$("opt-date").min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
$("opt-date").addEventListener("change", (e) => { state.date = e.target.value; render(); });

// AI 일정 받기: 세부 규칙을 정한 뒤 서버(/api/plan)와 연결할 자리
$("plan-go").addEventListener("click", () => {
  $("plan-note").textContent = "AI 일정 연결은 다음 단계에서 붙여요. 지금은 위의 하루 나누기까지 계산해요.";
});

render();
