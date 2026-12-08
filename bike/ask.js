// AI 검색: 질문을 받으면 짧은 답과 "사이트 안에서 찾은 관련 목록"을 보여 줍니다.
//
// 흐름
//   1) 사이트 자료(구간·고도·숙소·준비물)를 글로 정리해(buildFacts) 질문과 함께 서버(/api/ask)로 보냅니다.
//   2) 서버(server.py)가 키를 들고 Gemini 에 묻고, {answer, refs} 를 돌려줍니다.
//   3) refs 는 아래 REFS 목록에 있는 것만 씁니다. AI 가 지어낸 항목은 버립니다.
//   4) 서버나 키가 없으면 localAnswer() 가 사이트 자료로 직접 계산해 답합니다. (화면이 멈추지 않게)
//
// app.js 의 함수와 값(startOf, climbStats, selectSegment, renderStays 등)을 그대로 씁니다.

const EXAMPLES = [
  "얼마나 힘들어?",
  "쉬어 가기 좋은 해변 추천해줘",
  "가장 힘든 구간은 어디야?",
  "귤 말고 뭘 챙겨야 해?",
  "3일이면 하루에 몇 km 달려?",
  "성산 근처에서 자고 싶어",
  "함덕에서 용두암까지 어때?",
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ── 사이트 안의 항목들 (관련 목록으로 보여 줄 수 있는 것) ──────────
// id 마다 [종류, 제목, 한 줄 설명, 누르면 할 일, AI 에게 줄 자료] 를 둡니다.
function flash(el) {
  if (!el) return;
  el.classList.remove("hl-pulse");
  void el.offsetWidth; // 애니메이션을 다시 시작하려고 한 번 읽습니다.
  el.classList.add("hl-pulse");
}

// ── 파란 테두리 강조 ─────────────────────────────────────
// AI 답변의 관련 항목이 화면 어디에 있는지 파란 테두리와 "여기에요!" 로 알려 줍니다.
// 다음 질문을 하거나 "강조 지우기"를 누를 때까지 남겨 둡니다.
let highlighted = [];

// 항목 id → 화면에서 테두리를 칠 곳들. [요소, 표시 방식]
//   "abs": 상자 오른쪽 위에 표시 / "inline": 줄 끝에 표시 / "cell": 표 줄의 첫 칸에 표시
function targetsOf(id) {
  const q = (sel) => document.querySelector(sel);
  let m;
  if ((m = id.match(/^seg-(\d+)$/))) return [[$(`seg-${m[1]}`), "abs"], [$(`row-${m[1]}`), "cell"]];
  if ((m = id.match(/^cp-(\d+)$/))) return [[$(`stay-${m[1]}`), "abs"]];
  if (id.startsWith("spot-")) return [[$(id), "abs"]];
  if (id === "section-spots") return [[q("#spots h2"), "inline"]];
  if (id.startsWith("pack-")) return [[$(id)?.querySelector(".check-row"), "inline"]];
  // 섹션 전체는 상자 대신 섹션 제목에 표시합니다. (상자 모서리에 붙이면 그 안의 카드 하나를 가리키는 것처럼 보여서)
  if (id === "section-profile") return [[q("#profile-section h2"), "inline"]];
  if (id === "section-days") return [[q(".banner h2"), "inline"]];
  if (id === "section-packing") return [[q("#packing h2"), "inline"]];
  if (id === "section-stay") return [[q("#stay .center-title"), "inline"]];
  return [];
}

function clearHighlights() {
  document.querySelectorAll(".hl-target").forEach((el) => el.classList.remove("hl-target"));
  document.querySelectorAll(".hl-badge").forEach((b) => b.remove());
}

// 목록을 다시 그리면(준비물 보기 바꾸기, 숙소 고르기) 테두리가 사라지므로, app.js 가 그린 뒤 이 함수를 다시 부릅니다.
function applyHighlights() {
  clearHighlights();
  highlighted.forEach((id) => targetsOf(id).forEach(([el, mode]) => {
    if (!el) return; // 지금 숨겨져 있는 항목(예: '의외로만' 보기에서 빠진 준비물)은 건너뜀
    el.classList.add("hl-target");
    const badge = document.createElement("span");
    badge.className = "hl-badge" + (mode === "abs" ? " abs" : "");
    badge.textContent = "여기에요!";
    (mode === "cell" ? el.cells[0] : el).appendChild(badge);
  }));
}

// 상자 안에서만 스크롤되는 곳(준비물 목록, 구간 카드 줄)은 첫 강조 항목이 보이게 미리 맞춰 둡니다.
// 화면 전체는 움직이지 않으니, 사용자가 그곳까지 내려가면 바로 보입니다.
function revealInsideBoxes() {
  // 쉼터는 한 구간씩 보여 주므로, 강조할 쉼터가 지금 안 보이면 그 구간으로 바꿔 둡니다.
  const spot = highlighted.find((id) => id.startsWith("spot-") && SPOTS.some((s) => `spot-${s.id}` === id));
  if (spot && !$(spot)) openSpot(spot.slice(5));
  const pack = highlighted.find((id) => id.startsWith("pack-") && $(id));
  // 화면 밖에 있는 상자는 부드러운 스크롤이 멈출 수 있어, 바로 이동(instant)합니다.
  if (pack) {
    const list = $("packing-list");
    list.scrollTo({ top: $(pack).offsetTop - list.offsetTop - 40, behavior: "instant" });
  }
  const seg = highlighted.find((id) => id.startsWith("seg-"));
  if (seg) {
    const track = $("course-track");
    track.scrollTo({ left: $(seg).offsetLeft - track.offsetLeft, behavior: "instant" }); // 카드 id 가 곧 항목 id
  }
}

function buildRefs() {
  const refs = {};
  const climbs = SEGMENTS.map((s) => climbStats(s).climb);
  const highest = SEGMENTS.reduce((b, s, i) => (s.maxH > SEGMENTS[b].maxH ? i : b), 0);
  const flatKm = SEGMENTS.filter((s) => levelOf(s) === 1).reduce((a, s) => a + s.km, 0);
  const minutes = SEGMENTS.reduce((a, s) => a + minutesOf(s.time), 0);

  refs["section-profile"] = {
    kind: "통계", cls: "k-section", title: "한눈에 보는 오르막",
    sub: `가장 높은 곳 ${SEGMENTS[highest].maxH}m · 오르는 높이 합 약 ${climbs.reduce((a, b) => a + b, 0)}m · 평지 ${Math.round(flatKm / TOTAL_KM * 100)}%`,
    go: () => { $("profile-section").scrollIntoView(); flash(document.querySelector(".profile-card")); },
    fact: `일주 전체 ${TOTAL_KM}km, 인증센터 10곳. 가장 높은 곳 ${SEGMENTS[highest].maxH}m(${segName(highest)} 구간). 오르는 높이 합 약 ${climbs.reduce((a, b) => a + b, 0)}m. 최고 고도 40m 미만 평지 구간이 ${flatKm}km(${Math.round(flatKm / TOTAL_KM * 100)}%). 달리는 시간 합 약 ${Math.floor(minutes / 60)}시간 ${minutes % 60}분(평속 20km/h, 쉬는 시간 제외).`,
  };
  refs["section-days"] = {
    kind: "통계", cls: "k-section", title: "며칠 동안 달려 볼까요? (일정 나누기)",
    sub: `1박 2일 ${Math.round(TOTAL_KM / 2)}km · 2박 3일 ${Math.round(TOTAL_KM / 3)}km · 3박 4일 ${Math.round(TOTAL_KM / 4)}km (하루 평균)`,
    go: () => { document.querySelector(".banner").scrollIntoView({ block: "center" }); flash(document.querySelector(".banner")); },
    fact: `하루 평균 거리: 2일 ${Math.round(TOTAL_KM / 2)}km, 3일 ${Math.round(TOTAL_KM / 3)}km, 4일 ${Math.round(TOTAL_KM / 4)}km, 5일 ${Math.round(TOTAL_KM / 5)}km.`,
  };
  refs["section-packing"] = {
    kind: "목록", cls: "k-section", title: "준비물 체크리스트",
    sub: `${PACKING.reduce((a, g) => a + g.items.length, 0)}가지 · 의외로 놓치기 쉬운 것 ${PACKING.flatMap((g) => g.items).filter((i) => i.surprise).length}가지`,
    go: () => { $("packing").scrollIntoView(); flash(document.querySelector(".checklist")); },
    fact: "준비물 체크리스트가 있음.",
  };
  refs["section-stay"] = {
    kind: "목록", cls: "k-section", title: "인증센터 근처에서 묵기",
    sub: "인증센터 10곳 기준 · Trip.com 가까운 순 검색",
    go: () => { $("stay").scrollIntoView(); },
    fact: "숙소는 인증센터 10곳 기준으로 찾고, Trip.com 에서 가까운 순으로 검색됨. 자전거 보관 가능 여부는 숙소에 직접 물어봐야 함.",
  };

  SEGMENTS.forEach((s, i) => {
    const lv = levelOf(s);
    refs[`seg-${i}`] = {
      kind: "구간", cls: "k-seg", title: segName(i),
      sub: `${s.km}km · 약 ${s.time} · 최고 ${s.maxH}m · ${LEVEL_NAME[lv]}`,
      go: () => { $("course").scrollIntoView(); selectSegment(i); flash($(`seg-${i}`)); },
      fact: `${segName(i)} 구간: 공식 ${s.km}km, 약 ${s.time}, 고도 ${s.minH}~${s.maxH}m, ` +
            `오르는 높이 합 약 ${climbs[i]}m, 가장 가파른 곳 ${steepText(s)}, 난이도 ${LEVEL_NAME[lv]}, 누적 ${cumKm(i + 1)}km. ${s.note}`,
    };
  });

  CHECKPOINTS.forEach((c, k) => {
    refs[`cp-${k}`] = {
      kind: "숙소", cls: "k-stay", title: `${c.name} 근처`,
      sub: `${k === 0 ? "출발·도착" : `${segName(k - 1)} 도착 · 누적 ${cumKm(k)}km`} · ${c.tags.join(", ")}`,
      go: () => {
        renderStays();
        $(`stay-${k}`).scrollIntoView({ block: "center" });
        flash($(`stay-${k}`));
      },
      fact: `${c.name} 인증센터(${c.area}) 근처 숙소: ${c.tags.join(", ")}. ${c.stay}`,
    };
  });

  SPOTS.forEach((s) => {
    refs[`spot-${s.id}`] = {
      kind: "쉼터", cls: "k-spot", title: s.name,
      sub: `${segName(s.seg)} · ${s.kind} · 쉬어 가기 약 ${s.stayMin}분`,
      go: () => {
        openSpot(s.id);
        $(`spot-${s.id}`).scrollIntoView({ block: "center" });
        flash($(`spot-${s.id}`));
      },
      fact: `쉬어 가기 좋은 곳 "${s.name}"(${segName(s.seg)} 구간, ${s.kind}, ${s.detour}, 쉬어 가기 약 ${s.stayMin}분): ${s.desc} 라이더 한마디: ${s.tip}`,
    };
  });

  PACKING.forEach((g, gi) => g.items.forEach((it, ii) => {
    refs[`pack-${gi}-${ii}`] = {
      kind: "준비물", cls: "k-pack", title: it.name,
      sub: `${g.category}${it.surprise ? " · 의외로 놓치기 쉬움" : ""}`,
      go: () => {
        if (onlySurprise && !it.surprise) $("packing-more").click(); // 숨겨져 있으면 전체 보기로
        $("packing").scrollIntoView();
        const li = $(`pack-${gi}-${ii}`);
        const list = $("packing-list");
        list.scrollTop = li.offsetTop - list.offsetTop - 40;
        flash(li.querySelector(".check-row"));
      },
      fact: `준비물 "${it.name}"(${g.category}${it.surprise ? ", 의외로 놓치기 쉬움" : ""}): ${it.why}`,
    };
  }));
  return refs;
}

const REFS = buildRefs();

// 쉼터는 구간마다 대표 4곳만 보냅니다 (AI 가 고른 대표가 있으면 그곳). 231곳을 다 보내면 44KB 라
// 서버 한도(30KB)에 걸려 늘 자동 답변이 떴습니다 (2026-12-08). 다른 항목(구간·숙소·준비물)은 그대로.
function buildFacts() {
  const spotIds = new Set(spotsForAi(SPOTS, typeof pickedBySeg === "object" ? pickedBySeg : {}).map((s) => `spot-${s.id}`));
  return Object.entries(REFS)
    .filter(([id]) => !id.startsWith("spot-") || spotIds.has(id))
    .map(([id, r]) => `[${id}] ${r.fact}`).join("\n");
}

// ── AI 없이 답하기 (키가 없거나 AI 가 실패했을 때) ──────────────
// 질문 속 낱말로 무엇을 묻는지 짐작하고, 사이트 자료로 직접 답을 만듭니다.
function findCheckpoint(q) {
  const k = CHECKPOINTS.findIndex((c) => q.includes(c.area) || q.includes(c.name) || q.includes(c.name.slice(0, 2)));
  return k;
}

function localAnswer(question) {
  const q = question.replace(/\s+/g, " ");
  const k = findCheckpoint(q);
  const byHeight = SEGMENTS.map((s, i) => i).sort((a, b) => SEGMENTS[b].maxH - SEGMENTS[a].maxH);
  const isHard = /힘들|힘든|경사|오르막|언덕|난이도|가파|높|어때|빡세/.test(q);
  const isStay = /숙소|묵|잘 곳|자고|자면|잠|호텔|게스트|예약/.test(q);
  const isPack = /준비|챙|가져|간식|먹을|옷|짐/.test(q);
  const isDays = /며칠|몇 일|일정|하루|박|\d+\s*일/.test(q);
  const isTime = /시간|거리|km|킬로|걸려|걸리/.test(q);

  // "함덕에서 용두암까지"처럼 두 곳을 말하면 그 사이 구간
  const two = CHECKPOINTS.map((c, i) => ({ i, at: Math.max(q.indexOf(c.area), q.indexOf(c.name)) }))
    .filter((x) => x.at >= 0).sort((a, b) => a.at - b.at);
  if (two.length >= 2) {
    const a = two[0].i, b = two[1].i;
    const segs = [];
    for (let i = a; i !== b; i = (i + 1) % SEGMENTS.length) segs.push(i);
    const km = segs.reduce((s, i) => s + SEGMENTS[i].km, 0);
    const top = segs.reduce((m, i) => (SEGMENTS[i].maxH > SEGMENTS[m].maxH ? i : m), segs[0]);
    return {
      answer: `${CHECKPOINTS[a].name}에서 ${CHECKPOINTS[b].name}까지는 ${segs.length}개 구간, 약 ${km}km예요. ` +
              `가장 높은 곳은 ${segName(top)} 구간의 ${SEGMENTS[top].maxH}m이고, ${levelOf(SEGMENTS[top]) === 1 ? "전체적으로 평지라 부담이 적어요." : `가장 가파른 곳은 ${steepText(SEGMENTS[top])}이에요.`}`,
      refs: [...segs.slice(0, 4).map((i) => `seg-${i}`), "section-profile"],
    };
  }

  if (k >= 0 && isStay) {
    const c = CHECKPOINTS[k];
    return {
      answer: `${c.name} 인증센터 근처는 ${c.tags.join(", ")} 숙소가 많아요. ${c.stay} 아래 카드에서 Trip.com 을 누르면 가까운 순으로 나와요.`,
      refs: [`cp-${k}`, k > 0 ? `seg-${k - 1}` : "seg-9", "section-stay"],
    };
  }
  if (k >= 0) {
    const arrive = (k + SEGMENTS.length - 1) % SEGMENTS.length, leave = k;
    const s = SEGMENTS[leave];
    return {
      answer: `${CHECKPOINTS[k].name}에서 출발하는 ${segName(leave)} 구간은 ${s.km}km, 약 ${s.time}, 최고 ${s.maxH}m로 '${LEVEL_NAME[levelOf(s)]}'이에요. ${s.note}`,
      refs: [`seg-${leave}`, `seg-${arrive}`, `cp-${k}`, "section-profile"],
    };
  }
  if (isHard) {
    const [h1, h2, h3] = byHeight;
    const flatKm = SEGMENTS.filter((s) => levelOf(s) === 1).reduce((a, s) => a + s.km, 0);
    return {
      answer: `가장 힘든 곳은 ${segName(h1)} 구간이에요. 최고 ${SEGMENTS[h1].maxH}m까지 올라가고, 가장 가파른 곳은 ${steepText(SEGMENTS[h1])}이에요. ` +
              `그다음은 ${segName(h2)} 구간(최고 ${SEGMENTS[h2].maxH}m)과 ${segName(h3)} 구간(최고 ${SEGMENTS[h3].maxH}m)이고, ` +
              `나머지 ${flatKm}km(${Math.round(flatKm / TOTAL_KM * 100)}%)는 최고 40m도 안 되는 평지라 전체적으로는 무리 없는 코스예요.`,
      refs: ["section-profile", `seg-${h1}`, `seg-${h2}`, `seg-${h3}`],
    };
  }
  if (isDays) {
    const n = Number((q.match(/(\d+)\s*일/) || [])[1]) || 3;
    const d = Math.min(Math.max(n, 1), 10);
    return {
      answer: `${d}일에 나누면 하루 평균 약 ${Math.round(TOTAL_KM / d)}km예요. 평속 20km/h 로 하루 ${(TOTAL_KM / d / 20).toFixed(1)}시간쯤 달리는 셈이고, 가장 힘든 송악산 → 법환바당 구간이 있는 날은 거리를 조금 줄이면 좋아요.`,
      refs: ["section-days", "section-profile", "seg-3"],
    };
  }
  if (isPack) {
    const named = PACKING.flatMap((g, gi) => g.items.map((it, ii) => ({ it, id: `pack-${gi}-${ii}` })));
    const hit = named.filter(({ it }) => q.includes(it.name.slice(0, 1)) && q.includes(it.name.split(/[ ·(]/)[0]));
    const surprise = named.filter(({ it }) => it.surprise && !hit.some((h) => h.it === it));
    return {
      answer: `옷 말고도 ${surprise.slice(0, 4).map(({ it }) => it.name).join(", ")} 같은 것을 많이 놓쳐요. 해안도로는 그늘과 편의점이 드물어서 먹을 것과 햇빛 가리개가 특히 중요해요.`,
      refs: [...hit.map((h) => h.id), ...surprise.slice(0, 4).map((s) => s.id), "section-packing"].slice(0, 5),
    };
  }
  if (/쉬어|쉼터|해변|폭포|명소|볼거리|구경|사진|카페/.test(q)) {
    // "해변", "폭포" 처럼 분류를 말했으면 그 분류만, 아니면 길가에 있는 곳 위주로
    const kinds = ["해변", "폭포", "오름", "포구", "절벽", "마을", "카페", "해안도로", "역사"];
    const kind = kinds.find((k) => q.includes(k));
    const pick = SPOTS.filter((s) => (kind ? s.kind.includes(kind) : s.detour === "길가")).slice(0, 4);
    return {
      answer: `코스를 따라 쉬어 가기 좋은 곳을 골라 봤어요. ${pick.map((s) => `${s.name}(${segName(s.seg)})`).join(", ")}처럼 ` +
              "길가에서 바로 들를 수 있는 곳은 짧게 쉬기 좋고, 계단이 있는 곳은 자전거를 잠가 두고 다녀오세요.",
      refs: [...pick.map((s) => `spot-${s.id}`)].slice(0, 4),
    };
  }
  if (isStay) {
    return {
      answer: "인증센터 10곳 근처로 찾으면 편해요. 가장 힘든 송악산 → 법환바당 구간 전날엔 송악산, 마지막 밤은 함덕이 좋고, 첫날은 애월(다락쉼터)이 노을 보기 좋아요.",
      refs: ["cp-3", "cp-9", "cp-1", "section-stay"],
    };
  }
  if (isTime) {
    const minutes = SEGMENTS.reduce((a, s) => a + minutesOf(s.time), 0);
    return {
      answer: `일주는 ${TOTAL_KM}km이고, 평속 20km/h 로 쉬지 않고 달리면 약 ${Math.floor(minutes / 60)}시간 ${minutes % 60}분이에요. 쉬는 시간을 넣으면 보통 3~4일에 나눠 달려요.`,
      refs: ["section-days", "section-profile"],
    };
  }

  // 그 밖: 질문 낱말이 들어간 항목 찾기
  const words = q.split(/[\s,.?!]+/).filter((w) => w.length >= 2);
  const found = Object.entries(REFS).filter(([, r]) => words.some((w) => (r.title + r.fact).includes(w))).map(([id]) => id);
  return found.length
    ? { answer: "사이트 자료에서 관련 내용을 찾았어요. 아래 목록을 눌러 보세요.", refs: found.slice(0, 5) }
    : { answer: "사이트 자료에서 찾지 못했어요. 위의 예시 질문처럼 물어봐 주세요.", refs: [] };
}

// ── 화면 그리기 ─────────────────────────────────────────
function renderAnswer({ answer, refs, source, model, note }) {
  const box = $("search-result");
  // AI 가 준 id 중 사이트에 실제로 있는 것만 씁니다.
  const valid = [...new Set(refs)].filter((id) => REFS[id]).slice(0, 5);
  const head = source === "ai"
    ? `<span class="ai-badge">AI</span><b>AI 답변</b><span>· ${esc(model || "Gemini")} · 틀릴 수 있으니 중요한 건 출발 전 확인하세요</span>`
    : `<span class="ai-badge" style="background:#8d959c">자동</span><b>자동 답변</b><span>· ${note ? `${esc(note)} 그동안은 사이트 자료로 답해요` : "AI 연결 전이라 사이트 자료로 계산했어요"}</span>`;
  box.innerHTML = `
    <div class="answer-head">${head}</div>
    <p class="answer-text"></p>
    ${valid.length ? `<p class="ref-title">이 사이트에서 이어서 보기</p>
    <div class="ref-list">${valid.map((id) => `
      <button class="ref" data-id="${id}">
        <span class="ref-kind ${REFS[id].cls}">${esc(REFS[id].kind)}</span>
        <span class="ref-main"><b>${esc(REFS[id].title)}</b><span>${esc(REFS[id].sub)}</span></span>
        <span class="ref-go">보기 ›</span>
      </button>`).join("")}</div>` : ""}`;
  box.querySelector(".answer-text").textContent = answer; // AI 글은 글자로만 넣습니다(코드로 실행되지 않게).
  box.querySelectorAll(".ref").forEach((b) => b.addEventListener("click", () => REFS[b.dataset.id].go()));

  // 관련 항목을 화면에서 파란 테두리로 표시
  highlighted = valid;
  applyHighlights();
  revealInsideBoxes();
  if (valid.length) {
    const clear = document.createElement("button");
    clear.className = "hl-clear";
    clear.textContent = "강조 지우기";
    clear.addEventListener("click", () => { highlighted = []; applyHighlights(); clear.remove(); });
    box.querySelector(".answer-head").appendChild(clear);
  }
}

async function ask(question) {
  const q = question.trim();
  const box = $("search-result");
  box.hidden = false;
  if (!q) {
    box.innerHTML = '<p class="empty">궁금한 것을 적어 주세요. 예: 얼마나 힘들어?</p>';
    return;
  }
  box.innerHTML = '<p class="answer-loading">답을 찾는 중</p>';
  highlighted = []; // 새 질문을 하면 이전 강조는 지웁니다.
  applyHighlights();
  try {
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: q, facts: buildFacts() }),
    });
    if (!res.ok) {
      // 사용량 한도에 걸리면 서버가 까닭을 적어 보냅니다. 자동 답변을 주면서 그 까닭도 알려 줍니다.
      const err = await res.json().catch(() => ({}));
      throw Object.assign(new Error(res.status), { note: err.error === "limit" ? err.message : "" });
    }
    const data = await res.json();
    // AI 가 관련 항목을 못 고르면 사이트 자료로 고른 목록을 대신 붙입니다.
    if (!data.refs || data.refs.filter((id) => REFS[id]).length === 0) data.refs = localAnswer(q).refs;
    renderAnswer(data);
  } catch (e) {
    // 서버가 없거나(파일로 직접 연 경우), 키가 없거나, AI 가 실패하거나, 사용량 한도면 자동 답변
    renderAnswer({ ...localAnswer(q), source: "local", note: e.note });
  }
}

$("search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  ask($("search-input").value);
});

$("ask-examples").innerHTML = EXAMPLES.map((q) => `<button type="button">${esc(q)}</button>`).join("");
$("ask-examples").querySelectorAll("button").forEach((b) =>
  b.addEventListener("click", () => {
    $("search-input").value = b.textContent;
    ask(b.textContent);
  }));
