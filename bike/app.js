// data.js 의 내용을 읽어 화면을 그리고, 버튼이 동작하게 합니다.
// 내용은 data.js, 모양은 style.css, 동작은 여기 — 셋을 나눠 두면 고칠 곳을 찾기 쉽습니다.

const LEVEL_NAME = { 1: "평지", 2: "언덕", 3: "오르막" };
const LEVEL_COLOR = { 1: "#3bb273", 2: "#f2b01d", 3: "#e2483d" };
const $ = (id) => document.getElementById(id);
const enc = encodeURIComponent;

// ── 구간 계산 ─────────────────────────────────────────
// i번째 구간의 출발·도착 인증센터
const startOf = (i) => CHECKPOINTS[i];
const endOf = (i) => CHECKPOINTS[(i + 1) % CHECKPOINTS.length];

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
    const bg = s.image ? `url("${s.image}") center / cover, ${sky}` : sky;
    return `<div class="slide" data-i="${i}" style="background:${bg}">${s.image ? "" : landscapeSvg(s.sky[2])}</div>`;
  }).join("");
  showSlide(0);
}

function showSlide(i) {
  slideIndex = (i + SLIDES.length) % SLIDES.length;
  document.querySelectorAll(".slide").forEach((el) => el.classList.toggle("on", Number(el.dataset.i) === slideIndex));
  const s = SLIDES[slideIndex];
  $("caption-title").textContent = s.title;
  $("caption-sub").textContent = s.sub;
  $("caption-link").href = s.link;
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

// ── ② 검색: 준비물·구간·숙소에서 찾아 줍니다 ────────────
function searchAll(word) {
  const w = word.trim();
  if (!w) return [];
  const hits = [];
  PACKING.forEach((g) => g.items.forEach((it) => {
    if ((it.name + it.why + g.category).includes(w)) hits.push({ kind: "준비물", text: it.name, href: "#packing" });
  }));
  SEGMENTS.forEach((s, i) => {
    const title = `${startOf(i).name} → ${endOf(i).name}`;
    if ((title + s.note).includes(w)) hits.push({ kind: "코스", text: `${i + 1}구간 ${title}`, href: "#course", seg: i });
  });
  CHECKPOINTS.forEach((c) => {
    if ((c.name + c.area + c.stay + c.tags.join(" ")).includes(w)) hits.push({ kind: "숙소", text: `${c.name} 근처`, href: "#stay" });
  });
  return hits;
}

$("search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const word = $("search-input").value;
  const hits = searchAll(word);
  const box = $("search-result");
  box.hidden = false;
  if (!word.trim()) { box.innerHTML = '<p class="empty">찾을 낱말을 넣어 주세요.</p>'; return; }
  if (hits.length === 0) { box.innerHTML = `<p class="empty">'${word}' 에 맞는 내용이 없어요.</p>`; return; }
  box.innerHTML = hits.slice(0, 8).map((h) =>
    `<a href="${h.href}" ${h.seg !== undefined ? `data-seg="${h.seg}"` : ""}><small>${h.kind}</small>${h.text}</a>`).join("");
  box.querySelectorAll("[data-seg]").forEach((a) =>
    a.addEventListener("click", () => setTimeout(() => selectSegment(Number(a.dataset.seg)), 400)));
});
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
  PACKING.forEach((g) => {
    const items = g.items.filter((it) => !onlySurprise || it.surprise);
    if (items.length === 0) return;
    html += `<li class="check-group">${g.icon} ${g.category}</li>`;
    items.forEach((it) => {
      const on = checked.includes(it.name);
      html += `
        <li>
          <label class="check-row ${on ? "done" : ""}">
            <input type="checkbox" data-name="${it.name}" ${on ? "checked" : ""} />
            <span class="c-name">${it.name}</span>
            <span class="c-why">${it.why}</span>
            <span class="tag-sm ${it.surprise ? "surprise" : "basic"}">${it.surprise ? "의외로" : "기본"}</span>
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
    <div class="stat"><small>가장 높은 곳</small><b>${SEGMENTS[highest].maxH}m</b><span>${highest + 1}구간 ${startOf(highest).name} → ${endOf(highest).name}</span></div>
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
               <title>${i + 1}구간 ${startOf(i).name} → ${endOf(i).name} · ${seg.km}km · 최고 ${seg.maxH}m</title></path>`;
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
        <td><b>${i + 1}</b> ${startOf(i).name} → ${endOf(i).name}</td>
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

// ── ⑤ 구간 카드 ───────────────────────────────────────
function renderCourse() {
  $("course-track").innerHTML = SEGMENTS.map((seg, i) => {
    const lv = levelOf(seg);
    const yy = (m) => 150 - (m / 180) * 135;
    const n = seg.profile.length;
    let d = "M 0 150";
    seg.profile.forEach((h, k) => { d += ` L ${300 * (k / (n - 1))} ${yy(h)}`; });
    d += " L 300 150 Z";
    return `
      <div class="course-card" id="seg-${i}">
        <div class="course-img">
          <span class="tag" style="background:${LEVEL_COLOR[lv]}">${i + 1}구간 · ${LEVEL_NAME[lv]}</span>
          <span class="course-km">${seg.km}km</span>
          <svg viewBox="0 0 300 150" preserveAspectRatio="none" aria-hidden="true">
            <path d="${d}" fill="${LEVEL_COLOR[lv]}" opacity="0.85"/>
          </svg>
        </div>
        <h3>${startOf(i).name} → ${endOf(i).name}</h3>
        <p>누적 ${cumKm(i + 1)}km · 약 ${seg.time} · 최고 ${seg.maxH}m</p>
        <p>${seg.note}</p>
        ${lv >= 2 ? `<p class="hard">⚠️ 가장 가파른 곳: ${steepText(seg)}</p>` : ""}
        <button class="btn btn-kakao" data-i="${i}">카카오맵 자전거 길찾기</button>
      </div>`;
  }).join("");
  $("course-track").querySelectorAll(".btn-kakao").forEach((b) =>
    b.addEventListener("click", () => openKakaoBike(Number(b.dataset.i))));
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

// ── ⑥ 인증센터 근처 숙소 ───────────────────────────────
let stayTag = "전체";

function renderStays() {
  const tags = ["전체", ...new Set(CHECKPOINTS.flatMap((c) => c.tags))];
  $("stay-filter").innerHTML = tags.map((t) => `<button class="${t === stayTag ? "on" : ""}">#${t}</button>`).join("");
  $("stay-filter").querySelectorAll("button").forEach((b) =>
    b.addEventListener("click", () => { stayTag = b.textContent.slice(1); renderStays(); }));
  $("stay-current").textContent = stayTag === "전체" ? "인증센터 10곳" : `#${stayTag}`;

  const list = CHECKPOINTS.map((c, k) => ({ ...c, k })).filter((c) => stayTag === "전체" || c.tags.includes(stayTag));
  $("stay-list").innerHTML = list.length ? list.map((c) => `
    <div class="stay-card">
      <div class="stay-photo">${c.name}</div>
      <div class="stay-body">
        <span class="stay-day">${c.k === 0 ? "출발·도착 · 0 / 234km" : `${c.k}구간 도착 · 누적 ${cumKm(c.k)}km`}</span>
        <div class="tags">${c.tags.map((t) => `<span>${t}</span>`).join("")}</div>
        <p>${c.stay}</p>
        <div class="stay-actions">
          <a class="btn btn-trip" target="_blank" rel="noopener" href="${tripUrl(c)}">Trip.com</a>
          <a class="btn btn-line" target="_blank" rel="noopener" href="${kakaoStayUrl(c)}">지도</a>
        </div>
      </div>
    </div>`).join("") : '<p class="empty">조건에 맞는 곳이 없어요. 다른 것을 골라 보세요.</p>';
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
renderStays();
