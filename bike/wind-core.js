// 구간 바람 창(wind.html) 계산 — 화면을 만지지 않는 순수 함수만. wind.js 가 쓰고 node --test 로 확인합니다.
//
// 바람 값은 서버(/bike/wind)가 알려 주고, 여기서는 "날짜 고르기 목록" 과 "말풍선 글" 만 만듭니다.
// 말은 "일정을 바꾸라" 가 아니라 "대비하라" 로 씁니다 (바람 때문에 체크포인트를 바꾸기는 어려워서).

const KST_MS = 9 * 3600 * 1000;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];
const DAYS = 7; // 오늘 ~ 6일 뒤 (서버와 같은 범위)

// 오늘(한국 시각)부터 7일: [{ value: "2026-12-03", label: "12/3(목)" }, …]
// PC 시계가 다른 나라 시간이어도 한국 날짜로 맞춥니다 (서버가 한국 날짜로 범위를 확인해서).
function dateChoices(now) {
  const out = [];
  for (let k = 0; k < DAYS; k++) {
    const d = new Date(now.getTime() + KST_MS + k * 86400000); // UTC 함수로 읽으면 한국 날짜가 됨
    const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
    out.push({
      value: `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
      label: `${m}/${day}(${WEEKDAYS[d.getUTCDay()]})`,
    });
  }
  return out;
}

const ADVICE = {
  맞바람: "이 구간은 맞바람이에요 — 기어를 미리 낮추고 쉬는 시간을 넉넉히",
  옆바람: "이 구간은 옆바람이에요 — 다리·해안도로에서 핸들을 단단히",
  뒷바람: "이 구간은 뒷바람이에요 — 편하지만 내리막 속도 조심",
};

// 서버 응답 → 말풍선 네 줄. 돌풍 자료가 없으면 gust 는 "" (화면이 그 줄을 뺌)
function bubbleText(w) {
  return {
    head: `💨 ${w.direction_name} ${w.speed_ms}m/s`,
    gust: w.gust_ms == null ? "" : `순간 최대 ${w.gust_ms}m/s`,
    rel: ADVICE[w.relative] || "",
    sub: `${w.hours} 평균 · ${w.strength}`,
  };
}

// 두 인증센터의 가운데 점 (서버가 바람을 묻는 자리와 같음) — 말풍선을 여기에 띄웁니다
function segMid(c1, c2) {
  const r = (v) => Math.round(v * 1e6) / 1e6;
  return { lat: r((c1.lat + c2.lat) / 2), lng: r((c1.lng + c2.lng) / 2) };
}

// 출처 한 줄. 서버가 KMA 값이 비어 기본 모델로 받으면 source 가 "open-meteo" 로 옵니다 (docs/api.md)
function sourceNote(source) {
  const from = source === "open-meteo-kma" ? "기상청 KMA 모델 예보(Open-Meteo)" : "Open-Meteo 예보";
  return `${from} · 공식 발표값 아님 · 구간 방향은 출발→도착 직선 기준`;
}

if (typeof module !== "undefined") {
  module.exports = { dateChoices, bubbleText, segMid, sourceNote };
}
