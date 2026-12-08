// data.js 의 내용을 읽어 화면을 그리고, 버튼이 동작하게 합니다.
// (data.js 의 준비물·인증센터·구간은 이 파일이 읽히기 전에 live-data.js 가 서버(DB) 값으로 바꿔 둡니다)
// 내용은 data.js, 모양은 style.css, 동작은 여기 — 셋을 나눠 두면 고칠 곳을 찾기 쉽습니다.

const LEVEL_NAME = { 1: "평지", 2: "언덕", 3: "오르막" };
const LEVEL_COLOR = { 1: "#3bb273", 2: "#f2b01d", 3: "#e2483d" };
const $ = (id) => document.getElementById(id);
const enc = encodeURIComponent;

// ── 구간 계산 ─────────────────────────────────────────
// i번째 구간의 출발·도착 인증센터
const startOf = (i) => CHECKPOINTS[i];
const endOf = (i) => CHECKPOINTS[(i + 1) % CHECKPOINTS.length];
// 구간 이름: "1구간" 보다 "용두암 → 다락쉼터" 가 어디인지 바로 알 수 있어서 이 이름을 씁니다.
const segName = (i) => `${startOf(i).name} → ${endOf(i).name}`;

// 최고 고도로 난이도를 정합니다. (제주 일주는 대부분 해안 평지라, 높이가 가장 큰 차이를 만듭니다)
function levelOf(seg) {
  if (seg.maxH >= 80) return 3;
  if (seg.maxH >= 40) return 2;
  return 1;
}

// 고도 그래프(40칸)로 "오르는 높이 합"과 "가장 가파른 1km" 를 계산합니다.
function climbStats(seg) {
  const p = seg.profile;
  const step = seg.kakaoKm / p.length; // 한 칸의 거리(km)
  let climb = 0;
  for (let i = 1; i < p.length; i++) climb += Math.max(0, p[i] - p[i - 1]);

  const w = Math.max(1, Math.round(1 / step)); // 약 1km 에 해당하는 칸 수
  let best = { rise: 0, from: 0, to: 0 };
  for (let i = 0; i + w < p.length; i++) {
    const rise = p[i + w] - p[i];
    if (rise > best.rise) best = { rise, from: i * step, to: (i + w) * step };
  }
  const grade = best.rise / (w * step * 1000) * 100;
  return { climb: Math.round(climb), steep: { ...best, grade } };
}

function steepText(seg) {
  const { steep } = climbStats(seg);
  if (steep.rise < 10) return "뚜렷한 오르막 없음";
  return `${steep.from.toFixed(0)}~${steep.to.toFixed(0)}km 지점 +${steep.rise}m (평균 ${steep.grade.toFixed(1)}%)`;
}

// "1시간 20분" → 80
function minutesOf(text) {
  const h = text.match(/(\d+)시간/);
  const m = text.match(/(\d+)분/);
  return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0);
}

const TOTAL_KM = SEGMENTS.reduce((s, x) => s + x.km, 0);
// k번째 인증센터까지의 누적 거리(공식 코스 기준)
const cumKm = (k) => SEGMENTS.slice(0, k).reduce((s, x) => s + x.km, 0);

// ── 카카오맵 자전거 길찾기 ─────────────────────────────
// 휴대전화: 카카오맵 앱을 자전거 길찾기로 바로 엽니다 → "안내 시작" 만 누르면 됩니다.
//          앱이 없으면 잠시 뒤 카카오맵 웹으로 넘어갑니다.
// 컴퓨터: 카카오맵 웹을 자전거(target=bike) 길찾기로 엽니다.
const IS_PHONE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

function kakaoBikeWebUrl(a, b) {
  return `https://map.kakao.com/?map_type=TYPE_MAP&target=bike&rt=${a.x},${a.y},${b.x},${b.y}` +
         `&rt1=${enc(a.name + " 인증센터")}&rt2=${enc(b.name + " 인증센터")}`;
}
function kakaoBikeAppUrl(a, b) {
  return `kakaomap://route?sp=${a.lat},${a.lng}&ep=${b.lat},${b.lng}&by=BICYCLE`;
}
function openKakaoBike(i) {
  const a = startOf(i), b = endOf(i);
  const web = kakaoBikeWebUrl(a, b);
  if (!IS_PHONE) { window.open(web, "_blank", "noopener"); return; }
  location.href = kakaoBikeAppUrl(a, b);
  // 앱이 열리면 이 화면이 뒤로 숨습니다. 1.5초 뒤에도 화면이 보이면 앱이 없는 것으로 보고 웹으로 엽니다.
  setTimeout(() => { if (!document.hidden) location.href = web; }, 1500);
}

// ── Trip.com · 카카오맵 숙소 ───────────────────────────
// 인증센터의 위도·경도를 Trip.com 검색 주소에 넣어 두면,
// 검색창에 그 장소 이름이 들어가고 "가까운 순(listFilters 17~5)" 으로 숙소가 나옵니다. 날짜만 고르면 됩니다.
function tripUrl(cp) {
  const value = `13|0*13*${cp.lat}|${cp.lng}|${cp.name}|0|1*1`;
  return "https://kr.trip.com/hotels/list?cityId=737&countryId=42" +
         `&destName=${enc(cp.name)}&searchWord=${enc(cp.name)}&searchType=LM&searchValue=${enc(value)}` +
         "&listFilters=17~5*17*5&crn=1&adult=2&curr=KRW&locale=ko-KR";
}
function kakaoStayUrl(cp) {
  return `https://map.kakao.com/?q=${enc(cp.area + " 숙소")}`;
}

// ── 브라우저 저장소 ───────────────────────────────────
// 체크한 준비물을 새로고침해도 기억하려고 씁니다.
// 저장소가 막힌 환경(개인정보 보호 모드 등)에서도 화면은 그대로 동작하게 try 로 감쌉니다.
function loadChecked() {
  try { return JSON.parse(localStorage.getItem("bike-packing") || "[]"); }
  catch { return []; }
}
function saveChecked(list) {
  try { localStorage.setItem("bike-packing", JSON.stringify(list)); } catch { /* 저장 못 해도 괜찮음 */ }
}

// ── 사진 대신 쓰는 풍경 그림 ───────────────────────────
function landscapeSvg(dark) {
  return `
  <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M0 330 Q 300 300 600 320 T 1200 310 L1200 500 L0 500 Z" fill="${dark}" opacity="0.35"/>
    <path d="M620 330 Q 760 150 900 330 Z" fill="${dark}" opacity="0.75"/>
    <path d="M820 335 Q 1000 210 1200 330 L1200 340 Z" fill="${dark}" opacity="0.6"/>
    <rect x="0" y="330" width="1200" height="170" fill="${dark}" opacity="0.55"/>
    <path d="M0 470 Q 600 380 1200 430" stroke="#fff" stroke-width="4" stroke-dasharray="26 18" fill="none" opacity="0.5"/>
    <g transform="translate(860 268)" fill="none" stroke="#1b1b1b" stroke-width="5" stroke-linecap="round">
      <circle cx="0" cy="40" r="22"/><circle cx="78" cy="40" r="22"/>
      <path d="M0 40 L30 5 L64 5 L78 40 M30 5 L42 40 L64 5"/>
      <path d="M38 -2 L50 -30 L68 -24" />
      <circle cx="52" cy="-44" r="9" fill="#1b1b1b"/>
    </g>
  </svg>`;
}

// ── ① 큰 슬라이드 ─────────────────────────────────────
let slideIndex = 0;
let slideTimer = null;
const SLIDE_MS = 5000;

function renderSlides() {
  $("slides").innerHTML = SLIDES.map((s, i) => {
    const sky = `linear-gradient(180deg, ${s.sky[0]}, ${s.sky[1]} 55%, ${s.sky[2]})`;
    // 그림이 있는 슬라이드는 그림이 위쪽을 꽉 채우고(아래는 글자 자리), 없으면 언덕 그림을 깝니다.
    const art = s.art
      ? `<figure class="slide-art ${s.light ? "light" : ""}"><img src="${s.art}" alt="${s.alt || ""}" />${s.credit ? `<figcaption>${s.credit}</figcaption>` : ""}</figure>`
      : landscapeSvg(s.sky[2]);
    // 밝은 지도 슬라이드는 바탕을 CSS(.slide.light)가 칠합니다: 지도 색 → 아래 제목 칸 색으로 천천히 물들게
    const bg = s.light ? `--sky-end:${s.sky[2]}` : `background:${sky}`;
    return `<div class="slide ${s.light ? "light" : ""}" data-i="${i}" style="${bg}">${art}</div>`;
  }).join("");
  showSlide(0);
}

function showSlide(i) {
  slideIndex = (i + SLIDES.length) % SLIDES.length;
  document.querySelectorAll(".slide").forEach((el) => el.classList.toggle("on", Number(el.dataset.i) === slideIndex));
  const s = SLIDES[slideIndex];
  $("topbar").classList.toggle("on-light", !!s.light);
  $("caption-title").textContent = s.title;
  $("caption-sub").textContent = s.sub;
  $("caption-link").href = s.link;
  // 바람 보기처럼 따로 쓰는 창은 새 탭으로 (첫 화면을 보던 자리를 잃지 않게)
  if (s.newTab) { $("caption-link").target = "_blank"; $("caption-link").rel = "noopener"; }
  else { $("caption-link").removeAttribute("target"); $("caption-link").removeAttribute("rel"); }
  $("slide-count").textContent = `${slideIndex + 1}/${SLIDES.length}`;

  // 진행 막대: 0 에서 100% 까지 SLIDE_MS 동안 늘어납니다.
  const bar = $("slide-bar");
  bar.style.transition = "none";
  bar.style.width = "0";
  if (slideTimer) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bar.style.transition = `width ${SLIDE_MS}ms linear`;
      bar.style.width = "100%";
    }));
  }
}

function startAuto() {
  clearInterval(slideTimer);
  slideTimer = setInterval(() => showSlide(slideIndex + 1), SLIDE_MS);
  showSlide(slideIndex);
  $("pause").textContent = "❚❚";
}
function stopAuto() {
  clearInterval(slideTimer);
  slideTimer = null;
  $("pause").textContent = "▶";
}
// 손으로 넘기면 자동 넘김 시계를 처음부터 다시 셉니다.
function goSlide(step) {
  slideIndex += step;
  if (slideTimer) startAuto();
  else showSlide(slideIndex);
}
$("prev").addEventListener("click", () => goSlide(-1));
$("next").addEventListener("click", () => goSlide(1));
$("pause").addEventListener("click", () => (slideTimer ? stopAuto() : startAuto()));

// ── 오늘 날씨 (Open-Meteo, 키 없이 쓰는 무료 날씨 서비스) ──
// 자전거는 바람이 중요해서 바람 세기도 함께 보여 줍니다.
function weatherLabel(code) {
  if (code === 0) return ["맑음", "☀️"];
  if (code <= 3) return ["구름 조금", "⛅"];
  if (code <= 48) return ["안개", "🌫️"];
  if (code <= 67 || (code >= 80 && code <= 82)) return ["비", "🌧️"];
  if (code <= 77 || code >= 85) return ["눈", "❄️"];
  return ["뇌우", "⛈️"];
}
async function loadWeather() {
  try {
    const url = "https://api.open-meteo.com/v1/forecast?latitude=33.4996&longitude=126.5312" +
                "&current=temperature_2m,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Asia%2FSeoul";
    const res = await fetch(url);
    if (!res.ok) throw new Error(res.status);
    const now = (await res.json()).current;
    const [label, icon] = weatherLabel(now.weather_code);
    $("weather-desc").textContent = `${label} ${Math.round(now.temperature_2m)}°C · 바람 ${Math.round(now.wind_speed_10m)}m/s`;
    $("weather-icon").textContent = icon;
  } catch {
    // 날씨를 못 불러와도 나머지 화면은 그대로 쓸 수 있어야 합니다.
    $("weather-desc").textContent = "날씨 정보 없음";
    $("weather-icon").textContent = "🌤️";
  }
}

// ── 머리글 · 떠 있는 바로가기 ─────────────────────────
function updateTopbar() { $("topbar").classList.toggle("solid", window.scrollY > 60); }
window.addEventListener("scroll", updateTopbar);

$("quick-toggle").addEventListener("click", () => {
  const open = $("quick-menu").classList.toggle("open");
  $("quick-toggle").setAttribute("aria-expanded", open);
});
document.querySelectorAll(".quick-list a").forEach((a) =>
  a.addEventListener("click", () => $("quick-menu").classList.remove("open")));

// ── ② AI 검색은 ask.js 에 있습니다 ──────────────────────
$("open-search").addEventListener("click", () => {
  $("search").scrollIntoView({ block: "center" });
  $("search-input").focus();
});

// ── ③ 배너: 며칠에 나눠 달릴지 ──────────────────────────
let days = 3;
function renderDays() {
  $("day-chips").innerHTML = [2, 3, 4, 5]
    .map((d) => `<button class="${d === days ? "on" : ""}" data-d="${d}">${d - 1}박 ${d}일</button>`).join("");
  $("day-chips").querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => { days = Number(b.dataset.d); renderDays(); }));
  // 고른 일정을 주소에 실어 새 창으로 넘깁니다. 예: plan.html?days=4
  // 버튼은 처음부터 보입니다(기본 2박 3일). 눌러야 나타나면 이 기능이 있는 줄 모르고 지나치기 쉬워서 (2026-12-02 요청)
  $("ai-plan-btn").href = `plan.html?days=${days}`;
  $("ai-plan-days").textContent = `${days - 1}박 ${days}일 · 세부사항 고르기`;
  const perDay = Math.round(TOTAL_KM / days);
  const feel = perDay >= 100 ? "자전거에 익숙한 사람에게 맞아요." : perDay >= 70 ? "하루 5~6시간, 보통 속도예요." : "사진 찍고 쉬어 가며 여유 있게.";
  $("day-result").textContent = `하루 평균 약 ${perDay}km — ${feel}`;
}

// ── ④ 준비물 세로 체크리스트 ───────────────────────────
let onlySurprise = false;
let checked = loadChecked();

function renderPacking() {
  const list = $("packing-list");
  let html = "";
  PACKING.forEach((g, gi) => {
    const items = g.items.filter((it) => !onlySurprise || it.surprise);
    if (items.length === 0) return;
    html += `<li class="check-group">${g.icon} ${g.category}</li>`;
    items.forEach((it) => {
      const on = checked.includes(it.name);
      html += `
        <li id="pack-${gi}-${g.items.indexOf(it)}">
          <label class="check-row ${on ? "done" : ""}">
            <input type="checkbox" data-name="${it.name}" ${on ? "checked" : ""} />
            <span class="c-name">${it.name}</span>
            <span class="c-why">${it.why}</span>
            ${it.art ? `<img class="c-art" src="images/packing/${it.art}.svg" alt="" style="animation-delay:-${(gi * 5 + g.items.indexOf(it)) * 0.37}s" />` : ""}
          </label>
        </li>`;
    });
  });
  list.innerHTML = html || '<li class="empty">보여 줄 준비물이 없어요.</li>';

  list.querySelectorAll("input").forEach((box) =>
    box.addEventListener("change", () => {
      const name = box.dataset.name;
      checked = box.checked ? [...checked, name] : checked.filter((n) => n !== name);
      saveChecked(checked);
      box.closest(".check-row").classList.toggle("done", box.checked);
      updatePackingProgress();
    }));
  updatePackingProgress();
  updatePackNav();
  redrawHighlights();
}

// AI 답변의 파란 테두리(ask.js)는 목록을 다시 그리면 사라지므로 다시 붙입니다.
// ask.js 가 아직 안 읽혔을 때(첫 화면 그리기)는 건너뜁니다.
function redrawHighlights() {
  if (typeof applyHighlights === "function") applyHighlights();
}

function updatePackingProgress() {
  const all = PACKING.flatMap((g) => g.items.map((i) => i.name));
  const done = all.filter((n) => checked.includes(n)).length;
  $("packing-progress").textContent = `챙긴 것 ${done} / ${all.length}` + (done === all.length ? " · 출발 준비 끝! 🚲" : "");
}

// 위·아래 버튼: 상자 높이의 80% 만큼 움직이고, 끝에 닿으면 흐리게 합니다.
function updatePackNav() {
  const list = $("packing-list");
  $("pack-up").disabled = list.scrollTop <= 2;
  $("pack-down").disabled = list.scrollTop + list.clientHeight >= list.scrollHeight - 2;
}
$("pack-down").addEventListener("click", () => { $("packing-list").scrollTop += $("packing-list").clientHeight * 0.8; });
$("pack-up").addEventListener("click", () => { $("packing-list").scrollTop -= $("packing-list").clientHeight * 0.8; });
$("packing-list").addEventListener("scroll", updatePackNav);

$("packing-more").addEventListener("click", () => {
  onlySurprise = !onlySurprise;
  $("packing-more").classList.toggle("on", onlySurprise);
  $("packing-more").textContent = onlySurprise ? "전체 보기 ＋" : "의외로 필요한 것만 ＋";
  $("packing-list").scrollTop = 0;
  renderPacking();
});

// ── 한눈에 보는 오르막 ─────────────────────────────────
function renderProfileStats() {
  const climbs = SEGMENTS.map((s) => climbStats(s).climb);
  const totalClimb = climbs.reduce((a, b) => a + b, 0);
  const highest = SEGMENTS.reduce((b, s, i) => (s.maxH > SEGMENTS[b].maxH ? i : b), 0);
  const minutes = SEGMENTS.reduce((s, x) => s + minutesOf(x.time), 0);
  const flatKm = SEGMENTS.filter((s) => levelOf(s) === 1).reduce((a, s) => a + s.km, 0);
  $("profile-stats").innerHTML = `
    <div class="stat"><small>가장 높은 곳</small><b>${SEGMENTS[highest].maxH}m</b><span>${segName(highest)}</span></div>
    <div class="stat"><small>오르는 높이 합</small><b>약 ${totalClimb.toLocaleString()}m</b><span>일주 전체, 그래프 기준</span></div>
    <div class="stat"><small>평지 구간</small><b>${Math.round(flatKm / TOTAL_KM * 100)}%</b><span>최고 고도 40m 미만 ${flatKm}km</span></div>
    <div class="stat"><small>달리는 시간</small><b>약 ${Math.floor(minutes / 60)}시간 ${minutes % 60}분</b><span>평속 20km/h, 쉬는 시간 제외</span></div>`;
}

function renderProfile() {
  const W = 1000, H = 240, TOP = 180, BASE = 222; // TOP 미터가 그래프 맨 위, BASE 는 0m 선
  const y = (m) => BASE - (m / TOP) * (BASE - 12);
  let html = "";

  // 50m 마다 가로 눈금
  [50, 100, 150].forEach((m) => {
    html += `<line x1="0" x2="${W}" y1="${y(m)}" y2="${y(m)}" stroke="#e6e9ec" stroke-dasharray="4 4"/>
             <text x="4" y="${y(m) - 4}" font-size="12" fill="#8d959c">${m}m</text>`;
  });

  let startKm = 0;
  SEGMENTS.forEach((seg, i) => {
    const x0 = (startKm / TOTAL_KM) * W;
    const x1 = ((startKm + seg.km) / TOTAL_KM) * W;
    const n = seg.profile.length;
    let d = `M ${x0} ${BASE}`;
    seg.profile.forEach((h, k) => { d += ` L ${x0 + (x1 - x0) * (k / (n - 1))} ${y(h)}`; });
    d += ` L ${x1} ${BASE} Z`;
    const lv = levelOf(seg);
    html += `<path class="seg" data-i="${i}" d="${d}" fill="${LEVEL_COLOR[lv]}">
               <title>${segName(i)} · ${seg.km}km · 최고 ${seg.maxH}m</title></path>`;
    // 인증센터 위치 세로선
    html += `<line x1="${x0}" x2="${x0}" y1="12" y2="${BASE}" stroke="#c9ced3" stroke-width="1"/>`;
    if (seg.maxH >= 40) {
      const k = seg.profile.indexOf(Math.max(...seg.profile));
      const px = x0 + (x1 - x0) * (k / (n - 1));
      html += `<text x="${px}" y="${y(seg.maxH) - 6}" text-anchor="middle" font-size="13" font-weight="700" fill="${LEVEL_COLOR[lv]}">${seg.maxH}m</text>`;
    }
    startKm += seg.km;
  });
  html += `<line x1="0" x2="${W}" y1="${BASE}" y2="${BASE}" stroke="#9aa3ab"/>`;

  $("profile").innerHTML = html;
  $("profile").querySelectorAll(".seg").forEach((p) =>
    p.addEventListener("click", () => selectSegment(Number(p.dataset.i), "table")));
  $("profile-axis").innerHTML = SEGMENTS.map((s, i) => `<span style="flex:${s.km}">${startOf(i).name}</span>`).join("");
}

function renderClimbTable() {
  $("climb-table").querySelector("tbody").innerHTML = SEGMENTS.map((seg, i) => {
    const lv = levelOf(seg);
    const { climb } = climbStats(seg);
    return `
      <tr id="row-${i}" data-i="${i}">
        <td>${segName(i)}</td>
        <td>${seg.km}km</td>
        <td>${seg.time}</td>
        <td><b>${seg.maxH}m</b></td>
        <td>약 ${climb}m</td>
        <td>${steepText(seg)}</td>
        <td><span class="lv" style="background:${LEVEL_COLOR[lv]}">${LEVEL_NAME[lv]}</span></td>
      </tr>`;
  }).join("");
  $("climb-table").querySelectorAll("tbody tr").forEach((tr) =>
    tr.addEventListener("click", () => {
      $("course").scrollIntoView();
      selectSegment(Number(tr.dataset.i), "card");
    }));
}

// ── ⑤ 구간 카드: 확대 지도 + 위치 표시 + 고도선 ─────────────
// 길 모양은 route.js(실제 자전거길, OpenStreetMap), 계산(확대·경사·이름 고르기)은 map.js, 여기서는 그리기만 합니다.
// 색: 오르막 빨강 · 내리막 하늘 · 평지 파랑 (style.css 의 --route-*)
const MAP_BOX = { x: 0, y: 64, w: 600, h: 356 };  // 길을 그리는 칸. 카드 그림판(600×420) 맨 위는 난이도·km 표시 자리라 비움
const ELEV_MIN_TOP = 80;  // 고도선 맨 위는 "가장 높은 곳 × 1.2" 와 80m 중 큰 값 (평지가 산처럼 보이지 않게)
const SLOPE_COLOR = { up: "var(--route-up)", down: "var(--route-down)", flat: "var(--route-flat)" };

// 위경도 → 섬 전체 그림 좌표(너비 600). 섬 모양은 바닷가를 도는 자전거길로 대신합니다.
const ROUTE_PROJ = makeProjection(ROUTE.flat());
const ROUTE_XY = ROUTE.map((seg) => seg.map(ROUTE_PROJ.toXY));
const ISLAND_XY = ROUTE_XY.flatMap((seg) => seg.slice(0, -1));

const ptsAttr = (list) => list.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");

// 경사가 같은 곳끼리 한 줄로 이어 그립니다. (조각조각 그리면 이음새가 보여서)
function slopeLines(pts, i, width) {
  const kinds = slopeKinds(SEGMENTS[i].profile, SEGMENTS[i].km);
  const kindAt = (j) => kinds[Math.min(kinds.length - 1, Math.floor(((j + 0.5) / (pts.length - 1)) * kinds.length))];
  let out = "", run = [pts[0]], cur = kindAt(0);
  const flush = () => { out += `<polyline points="${ptsAttr(run)}" fill="none" style="stroke:${SLOPE_COLOR[cur]}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`; };
  for (let j = 0; j < pts.length - 1; j++) {
    const k = kindAt(j);
    if (k !== cur) { flush(); run = [pts[j]]; cur = k; }
    run.push(pts[j + 1]);
  }
  flush();
  return out;
}

function courseMapSvg(i) {
  const fit = fitBox(ROUTE_XY[i], MAP_BOX, 50);
  const seg = ROUTE_XY[i].map(fit);
  const start = seg[0], end = seg[seg.length - 1];

  // 랜드마크: 그 구간의 포구·항(⚓)과 오름·산(▲). 이름은 겹치지 않게 5개까지만
  const marks = LANDMARKS.filter((m) => m.seg === i).map((m) => ({ ...m, xy: fit(ROUTE_PROJ.toXY([m.lat, m.lng])) }))
    .filter(({ xy: [x, y] }) => x > 20 && x < 580 && y > 20 && y < 400);
  // 이름 붙일 순서: 오름 → "…항" → 포구 (겹치면 앞의 것만)
  const rank = (m) => (m.kind === "peak" ? 0 : m.name.endsWith("항") ? 1 : 2);
  const named = pickSpaced([...marks].sort((a, b) => rank(a) - rank(b)), 70, 5, [start, end], 36);
  const icon = (m) => m.kind === "port"
    ? `<circle cx="${m.xy[0]}" cy="${m.xy[1]}" r="8" fill="#1f4e79" stroke="#fff" stroke-width="3"/>`
    : `<polygon points="${m.xy[0]},${m.xy[1] - 11} ${m.xy[0] - 10},${m.xy[1] + 7} ${m.xy[0] + 10},${m.xy[1] + 7}" fill="#8a6d3b" stroke="#fff" stroke-width="3"/>`;
  const label = (m) => {
    const below = m.xy[1] < 90; // 위쪽 끝이면 글자를 아래에 (난이도·km 표시와 안 겹치게)
    return `<text x="${m.xy[0]}" y="${m.xy[1] + (below ? 34 : -16)}" text-anchor="middle" font-size="22" font-weight="700" fill="#333" stroke="#fff" stroke-width="6" paint-order="stroke">${m.kind === "port" ? "⚓ " : ""}${m.name}</text>`;
  };

  // 작은 섬 그림: 전체 중 어디쯤인지
  const loc = fitBox(ISLAND_XY, { x: 462, y: 330, w: 126, h: 78 }, 6);
  return `
    <svg class="course-map" viewBox="0 0 600 420" aria-hidden="true">
      <rect width="600" height="420" fill="#cfe5f5"/>
      <polygon points="${ptsAttr(ISLAND_XY.map(fit))}" fill="#f3f1ea" stroke="#d8d3c4" stroke-width="3"/>
      <polyline points="${ptsAttr(ROUTE_XY.flat().map(fit))}" fill="none" stroke="#9fb3c8" stroke-width="4" stroke-dasharray="8 10"/>
      <polyline points="${ptsAttr(seg)}" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
      ${slopeLines(seg, i, 12)}
      ${marks.map(icon).join("")}${named.map(label).join("")}
      <circle cx="${start[0]}" cy="${start[1]}" r="12" fill="#1d9e75" stroke="#fff" stroke-width="5"/>
      <circle cx="${end[0]}" cy="${end[1]}" r="12" fill="#222" stroke="#fff" stroke-width="5"/>
      <rect x="456" y="324" width="138" height="90" rx="10" fill="#fff" opacity="0.92"/>
      <polygon points="${ptsAttr(ISLAND_XY.map(loc))}" fill="#e6e2d6" stroke="#b4b2a9" stroke-width="1.5"/>
      <polyline points="${ptsAttr(ROUTE_XY[i].map(loc))}" fill="none" stroke="var(--orange)" stroke-width="6" stroke-linecap="round"/>
    </svg>`;
}

// 카드 아래 고도선: 경사 색으로 칠하고, 가장 높은 곳에 숫자
function courseElevSvg(i) {
  const { profile, km } = SEGMENTS[i];
  const kinds = slopeKinds(profile, km);
  const n = profile.length, W = 600, H = 110, base = 96, top = Math.max(ELEV_MIN_TOP, Math.max(...profile) * 1.2);
  const x = (k) => (k / (n - 1)) * W, y = (h) => base - (h / top) * (base - 14);
  let area = "";
  kinds.forEach((kind, k) => {
    area += `<polygon points="${x(k)},${base} ${x(k)},${y(profile[k])} ${x(k + 1)},${y(profile[k + 1])} ${x(k + 1)},${base}" style="fill:${SLOPE_COLOR[kind]}" opacity="0.7"/>`;
  });
  const hi = profile.indexOf(Math.max(...profile));
  const hx = Math.min(560, Math.max(40, x(hi)));
  return `
    <svg class="course-elev" viewBox="0 0 ${W} ${H}" aria-hidden="true">
      ${area}
      <polyline points="${profile.map((h, k) => `${x(k)},${y(h)}`).join(" ")}" fill="none" stroke="#333" stroke-width="2.5"/>
      <line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="#b4b2a9" stroke-width="2"/>
      <text x="${hx}" y="${y(profile[hi]) - 8}" text-anchor="middle" font-size="22" font-weight="700" fill="#333" stroke="#fff" stroke-width="5" paint-order="stroke">${profile[hi]}m</text>
      <text x="4" y="${H - 1}" font-size="18" fill="#888">0</text><text x="${W - 4}" y="${H - 1}" text-anchor="end" font-size="18" fill="#888">${km}km</text>
    </svg>`;
}

function renderCourse() {
  $("course-track").innerHTML = SEGMENTS.map((seg, i) => {
    const lv = levelOf(seg);
    return `
      <div class="course-card" id="seg-${i}">
        <div class="course-img">
          <span class="tag" style="background:${LEVEL_COLOR[lv]}">${LEVEL_NAME[lv]}</span>
          <span class="course-km">${seg.km}km</span>
          ${courseMapSvg(i)}
        </div>
        ${courseElevSvg(i)}
        <h3>${segName(i)}</h3>
        <p>누적 ${cumKm(i + 1)}km · 약 ${seg.time} · 최고 ${seg.maxH}m</p>
        <p>${seg.note}</p>
        ${lv >= 2 ? `<p class="hard">⚠️ 가장 가파른 곳: ${steepText(seg)}</p>` : ""}
        ${spotsOfSeg(i).length ? `<button class="spot-link" data-i="${i}">📸 쉬어 갈 곳 ${spotsOfSeg(i).length}곳 보기 ›</button><br>` : ""}
        <button class="btn btn-kakao" data-i="${i}">카카오맵 자전거 길찾기</button>
      </div>`;
  }).join("");
  $("course-track").querySelectorAll(".btn-kakao").forEach((b) =>
    b.addEventListener("click", () => openKakaoBike(Number(b.dataset.i))));
  $("course-track").querySelectorAll(".spot-link").forEach((b) =>
    b.addEventListener("click", () => showSpotsOf(Number(b.dataset.i))));
  $("course-dots").innerHTML = SEGMENTS.map(() => "<i></i>").join("");
  updateDots();
}

// 그래프·표·카드 중 한 곳에서 구간을 고르면 나머지도 같이 표시합니다.
function selectSegment(i, scrollTo) {
  document.querySelectorAll(".course-card").forEach((c) => c.classList.toggle("active", c.id === `seg-${i}`));
  document.querySelectorAll(".climb-table tbody tr").forEach((r) => r.classList.toggle("active", r.id === `row-${i}`));
  if (scrollTo === "table") $(`row-${i}`).scrollIntoView({ block: "nearest" });
  const card = $(`seg-${i}`);
  $("course-track").scrollLeft = card.offsetLeft - $("course-track").offsetLeft;
}

// 지금 보이는 첫 카드에 맞춰 아래 점을 칠합니다.
function updateDots() {
  const track = $("course-track");
  const cards = [...track.children];
  const first = cards.findIndex((c) => c.offsetLeft - track.offsetLeft >= track.scrollLeft - 10);
  document.querySelectorAll("#course-dots i").forEach((d, i) => d.classList.toggle("on", i === Math.max(first, 0)));
}
$("course-track").addEventListener("scroll", updateDots);

// 카드 줄의 좌우 화살표: 보이는 폭의 80% 만큼 넘깁니다.
document.querySelectorAll(".c-arrow").forEach((btn) =>
  btn.addEventListener("click", () => {
    const track = $(btn.dataset.target);
    track.scrollLeft += (btn.classList.contains("left") ? -1 : 1) * track.clientWidth * 0.8;
  }));

// ── 쉬어 가기 좋은 곳: 구간을 고르면 대표 4곳을 먼저, "더보기" 로 나머지 ──
// 구간마다 12~30곳이라(2026-12-07 늘림) 한꺼번에 늘어놓지 않고 대표 4곳만 먼저 보여 줍니다.
// 대표는 고정하지 않고 매번 AI 가 고릅니다. 늘 같은 곳, 특히 카페 한 곳을 내세우면
// "광고 받았나?" 하고 오히려 믿지 않게 되기 때문입니다(2026-12-02). 가게는 대표로 뽑지 않고 목록 맨 뒤에 둡니다.
// 추천은 서버(remote.js 의 fetchRecommend → AI)에게 받고, 서버가 안 되면 여기서 직접 무작위로 고릅니다(localPick).
const PICK_COUNT = 4;
let spotSeg = 0;       // 고른 구간 (0~9)
let spotMore = false;  // "더보기" 를 펼쳤는지
let spotPick = null;   // { seg, picks: [대표 4곳], rest: [나머지], reasons: {id: 이유}, source: "ai"|"local"|"loading" }
// "더보기" 는 누를 때마다 서버(/bike/spots)에서 한 쪽씩 커서로 받습니다. 구간 쉼터를 한꺼번에 받지 않으려고 (2026-12-08)
const PAGE_SIZE = 8;
let spotPage = null;   // { seg, items: [받은 곳], next: next_cursor, loading, source: "server"|"local" }
const pickedBySeg = {}; // { 구간: [AI 가 고른 대표 id] } — ask.js 가 AI 질문 자료에 대표만 넣을 때 씀
let spotsSeen = !("IntersectionObserver" in window);  // 쉼터 칸이 한 번이라도 보였는지 (못 살피는 브라우저는 처음부터 true)

// 쉼터 칸이 화면 가까이(300px 앞) 오면 그때 한 번만 추천을 받습니다.
if (!spotsSeen) {
  const watch = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    watch.disconnect();
    spotsSeen = true;
    renderSpots();
  }, { rootMargin: "300px 0px" });
  watch.observe($("spots"));
}

function kakaoPlaceUrl(s) {
  return `https://map.kakao.com/link/map/${enc(s.name)},${s.lat},${s.lng}`;
}
const spotsOfSeg = (i) => SPOTS.filter((s) => s.seg === i);

// 가게: 분류가 카페이거나 이름에 가게 낱말이 든 곳 (서버 services/bike_spots_ai.py 의 is_shop 과 같게)
const isShop = (s) => s.kind === "카페" || /카페|커피|식당|맛집|베이커리/.test(s.name);
const shuffled = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
const shopsLast = (list) => [...list.filter((s) => !isShop(s)), ...list.filter(isShop)];

// 서버 없이 고르기: 가게가 아닌 곳에서 무작위 4곳(방금 본 곳은 뒤로 미룸), 나머지는 섞되 가게는 맨 뒤.
function localPick(seg, exclude = []) {
  const list = spotsOfSeg(seg);
  let cands = list.filter((s) => !isShop(s));
  if (!cands.length) cands = list;
  const fresh = shuffled(cands.filter((s) => !exclude.includes(s.id)));
  const picks = [...fresh, ...shuffled(cands.filter((s) => exclude.includes(s.id)))].slice(0, PICK_COUNT);
  return { seg, picks, rest: shopsLast(shuffled(list.filter((s) => !picks.includes(s)))), reasons: {}, source: "local" };
}

// 서버에게 추천 받기. 늦게 온 앞 구간의 답이 지금 구간을 덮지 않게 순번을 확인합니다.
let pickTurn = 0;
async function requestPick(seg, exclude) {
  const turn = ++pickTurn;
  spotPick = { seg, picks: [], rest: [], reasons: {}, source: "loading" };
  renderSpots();
  let pick, fromServer = true;
  try {
    // 첫 화면을 그릴 때는 서버 연결 코드(remote.js)가 아직 읽히기 전이라, 페이지의 스크립트가 다 읽힐 때까지 기다립니다.
    if (document.readyState === "loading") await new Promise((r) => document.addEventListener("DOMContentLoaded", r, { once: true }));
    if (typeof fetchRecommend !== "function") throw new Error("서버 연결 코드(remote.js)가 없음");
    pick = { seg, ...(await fetchRecommend(seg, exclude)) };
    if (!pick.picks.length) throw new Error("추천 없음");
  } catch (e) {
    console.warn("추천을 서버에서 못 받아 직접 고릅니다:", e.message);
    pick = localPick(seg, exclude);
    fromServer = false;
  }
  if (turn !== pickTurn) return;
  spotPick = pick;
  pickedBySeg[seg] = pick.picks.map((s) => s.id);
  if (typeof showSpotsSource === "function") {
    showSpotsSource(!fromServer ? "내장 자료로 보는 중 (서버 연결 안 됨)" : `서버(DB)에서 불러옴 · 더보기는 ${PAGE_SIZE}곳씩${usingDeployedFallback() ? " (내 PC 서버 대신 배포 서버)" : ""}`, fromServer);
  }
  renderSpots();
}

// 더보기 한 쪽 받기. 서버가 안 되면 추천 때 받은 나머지(p.rest)에서 아직 안 보인 곳을 8곳씩 보여 줍니다.
async function loadMoreSpots() {
  const seg = spotSeg;
  const p = spotPick;
  const cur = spotPage && spotPage.seg === seg ? spotPage : { seg, items: [], next: null, source: "server" };
  spotPage = { ...cur, loading: true };
  renderSpots();
  const hide = new Set([...p.picks, ...cur.items].map((s) => s.id)); // 대표·이미 보인 곳은 다시 넣지 않음
  let page, source = cur.source;
  try {
    if (source !== "server" || typeof fetchSpotPage !== "function") throw new Error("서버 쪽 받기를 쓰지 않음");
    page = await fetchSpotPage(seg, cur.next, PAGE_SIZE);
  } catch (e) {
    if (source === "server") console.warn("더보기를 서버에서 못 받아 화면 자료로 보여 줍니다:", e.message);
    source = "local";
    page = localSpotPage(p.rest.filter((s) => !hide.has(s.id)), null, PAGE_SIZE);
  }
  if (!spotPage || spotPage.seg !== seg || spotPick !== p) return; // 기다리는 동안 구간·대표가 바뀜
  spotPage = { seg, items: [...cur.items, ...page.items.filter((s) => !hide.has(s.id))], next: page.next_cursor, loading: false, fetched: true, source };
  renderSpots();
}

// AI 가 쓴 이유는 글자로만 넣습니다 (HTML 로 해석되지 않게).
const escText = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// 공공누리 제3유형 사진은 "변경 금지" 라 자르지 않고 원본 비율 그대로 보여 줍니다 (.keep).
const keepWhole = (s) => /제3유형/.test(s.credit.license || "");

function spotCard(s, picked, reason) {
  return `
    <article class="spot-card ${picked ? "picked" : ""}" id="spot-${s.id}">
      <div class="spot-photo ${keepWhole(s) ? "keep" : ""}">
        <img src="${s.photo}" alt="${s.name}" loading="lazy" />
        <span class="tag">${s.kind}</span>
        ${picked ? '<span class="spot-pick">⭐ 대표</span>' : ""}
        <a class="spot-credit" href="${s.credit.url}" target="_blank" rel="noopener">사진: ${s.credit.author}${s.credit.license ? ` · ${s.credit.license}` : ""}</a>
      </div>
      <div class="spot-body">
        <span class="spot-seg">${segName(s.seg)}</span>
        <h3>${s.name}</h3>
        ${reason ? `<p class="spot-reason"><span class="ai-badge">AI</span> ${escText(reason)}</p>` : ""}
        <p>${s.desc}</p>
        ${s.tip ? `<p class="spot-tip">💬 ${s.tip}</p>` : ""}
        <div class="spot-meta"><span>⏱ 쉬어 가기 약 ${s.stayMin}분</span><span>📍 ${s.detour}</span></div>
        <div class="spot-actions">
          <a class="btn btn-line" target="_blank" rel="noopener" href="${kakaoPlaceUrl(s)}">지도에서 보기</a>
        </div>
      </div>
    </article>`;
}

function renderSpots() {
  // 구간 고르기: 한 줄로 두고 넘치면 옆으로 밉니다.
  $("spots-filter").innerHTML = SEGMENTS.map((_, i) => {
    const n = spotsOfSeg(i).length;
    return `<button class="seg-chip ${spotSeg === i ? "on" : ""}" data-seg="${i}" ${n ? "" : "disabled"}>${segName(i)}<small>${n}</small></button>`;
  }).join("");
  $("spots-filter").querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => { spotSeg = Number(b.dataset.seg); spotMore = false; spotPage = null; renderSpots(); }));
  const on = $("spots-filter").querySelector(".on");
  if (on) $("spots-filter").scrollLeft = on.offsetLeft - $("spots-filter").offsetLeft - 40;

  const list = spotsOfSeg(spotSeg);
  $("spots-count").textContent = `${segName(spotSeg)} · ${list.length}곳`;
  if (!list.length) {
    $("spot-feature").innerHTML = '<p class="empty">이 구간에는 아직 등록된 곳이 없어요.</p>';
    $("spot-more").hidden = true;
    $("spot-list").hidden = true;
    return;
  }
  // 쉼터 칸이 아직 화면에 안 보였으면 AI 를 부르지 않고 기다립니다 (보지도 않을 칸에 AI 토큰을 쓰지 않으려고)
  if (!spotsSeen) {
    $("spot-feature").innerHTML = '<p class="pick-loading">이 칸이 보이면 AI 가 대표 4곳을 골라 드려요</p>';
    $("spot-more").hidden = true;
    $("spot-list").hidden = true;
    return;
  }
  // 이 구간의 추천이 아직 없으면 받아 옵니다 (받는 동안 "고르는 중")
  if (!spotPick || spotPick.seg !== spotSeg) return void requestPick(spotSeg);

  const p = spotPick;
  const loading = p.source === "loading";
  const badge = loading ? "" : p.source === "ai"
    ? '<span class="pick-badge ai">AI 추천</span>' : '<span class="pick-badge">자동 추천</span>';
  $("spot-feature").innerHTML = `
    <div class="pick-head">
      <b>⭐ 이 구간 대표 ${loading ? "" : `${p.picks.length}곳`}</b> ${badge}
      <button class="pick-reroll" id="pick-reroll" ${loading ? "disabled" : ""}>↻ 다른 곳 추천받기</button>
    </div>
    ${loading ? '<p class="pick-loading">AI 가 이 구간에서 들를 곳을 고르는 중</p>'
      : `<div class="spot-grid picks">${p.picks.map((s) => spotCard(s, true, p.reasons[s.id])).join("")}</div>`}`;
  // 다른 곳 추천받기: 방금 본 4곳을 빼고 다시 고름
  if (!loading) $("pick-reroll").addEventListener("click", () => { spotMore = false; spotPage = null; requestPick(spotSeg, p.picks.map((s) => s.id)); });

  // 더보기: 받은 쪽들을 이어 붙이고, 다음 쪽이 있으면 "더 보기", 다 봤으면 "접기" 만
  const pg = spotPage && spotPage.seg === spotSeg ? spotPage : { items: [], next: null, loading: false };
  const left = Math.max(0, p.rest.length - pg.items.length);
  const hasNext = !pg.fetched || pg.next !== null; // 아직 서버에 안 물어봤거나, 다음 쪽이 있음
  const open = spotMore && !loading;
  $("spot-more").hidden = loading || !p.rest.length || (open && !hasNext);
  $("spot-more").disabled = !!pg.loading;
  $("spot-more").textContent = pg.loading ? "불러오는 중…"
    : !open ? `이 구간 ${p.rest.length}곳 더보기 ▾` : `${Math.min(PAGE_SIZE, left) || PAGE_SIZE}곳 더 보기 ▾ (남은 ${left}곳)`;
  $("spot-fold").hidden = !open;
  $("spot-list").hidden = !open || !pg.items.length;
  $("spot-list").innerHTML = open ? pg.items.map((s) => spotCard(s, false, p.reasons[s.id])).join("") : "";
  redrawHighlights();
}
// 처음 누르면 펼치고 첫 쪽을 받습니다. 이미 받은 쪽이 있으면 펼치기만 (다시 받지 않음).
$("spot-more").addEventListener("click", () => {
  const had = spotPage && spotPage.seg === spotSeg && spotPage.items.length;
  if (!spotMore && had) { spotMore = true; return void renderSpots(); }
  spotMore = true;
  loadMoreSpots();
});
$("spot-fold").addEventListener("click", () => { spotMore = false; renderSpots(); });

// 다른 곳(AI 답변 등)에서 어떤 쉼터를 보여 달라고 하면: 그 구간을 고르고, 이번 대표 4곳이 아니면 펼칩니다.
function openSpot(id) {
  const s = SPOTS.find((x) => x.id === id);
  if (!s) return;
  if (spotSeg !== s.seg) spotPage = null;
  spotSeg = s.seg;
  spotMore = !(spotPick && spotPick.seg === s.seg && spotPick.picks.some((x) => x.id === id));
  // 더보기 쪽을 아직 안 받았어도 그 곳은 바로 보이게 목록 맨 앞에 넣어 둡니다 (나머지는 "더 보기" 로 이어 받음)
  if (spotMore) {
    const pg = spotPage || { seg: s.seg, items: [], next: null, source: "server" };
    if (!pg.items.some((x) => x.id === id)) spotPage = { ...pg, items: [s, ...pg.items] };
  }
  renderSpots();
}

// 구간 카드의 "쉬어 갈 곳 N곳" 을 누르면 그 구간을 골라 보여 줍니다.
function showSpotsOf(i) {
  spotSeg = i;
  spotMore = false;
  spotPage = null;
  renderSpots();
  $("spots").scrollIntoView();
}

// ── ⑥ 인증센터 근처 숙소 ───────────────────────────────
// 숙소 거리 글씨(1km 안 숙소 N곳 · 가장 가까운 숙소)는 뺐어요: 사진과 Trip.com 가까운 순으로 충분해서 (2026-12-03)
function renderStays() {
  $("stay-list").innerHTML = CHECKPOINTS.map((c, k) => `
    <div class="stay-card" id="stay-${k}">
      <div class="stay-photo">
        ${c.photo ? `<img src="${c.photo}" alt="${c.photoNote || c.name}" loading="lazy" />` : ""}
        <span class="stay-name">${c.name}</span>
        ${c.credit ? `<a class="spot-credit" href="${c.credit.url}" target="_blank" rel="noopener"
          title="${c.photoNote || "근처 관광지 사진"}">${c.photoNote ? `${c.photoNote} · ` : ""}사진: ${c.credit.author} · ${c.credit.license}</a>` : ""}
      </div>
      <div class="stay-body">
        <span class="stay-day">${k === 0 ? "출발·도착 · 0 / 234km" : `${segName(k - 1)} · ${SEGMENTS[k - 1].km}km`}</span>
        <!-- 숙소 이름 목록은 뺐어요: 숙소는 Trip.com·지도에서 직접 고르시니까 (2026-12-03) -->
        <p>${c.stay}</p>
        <div class="stay-actions">
          <a class="btn btn-trip" target="_blank" rel="noopener" href="${tripUrl(c)}">Trip.com 가까운 순</a>
          <a class="btn btn-line" target="_blank" rel="noopener" href="${kakaoStayUrl(c)}">지도</a>
        </div>
      </div>
    </div>`).join("");
  redrawHighlights();
}

// ── 처음 그리기 ───────────────────────────────────────
renderSlides();
startAuto();
loadWeather();
updateTopbar();
renderDays();
renderPacking();
renderProfileStats();
renderProfile();
renderClimbTable();
renderCourse();
renderSpots();
renderStays();
// 쉼터 231곳을 처음에 서버에서 한꺼번에 받던 것(loadSpotsFromServer)은 뺐습니다 (2026-12-08).
// 대표 4곳은 구간 추천(fetchRecommend)으로, 나머지는 "더보기" 때 쪽마다(fetchSpotPage) 받습니다.
