// 관리자 화면에서 고친 준비물 · 인증센터 · 구간이 바로 보이게, 화면 코드를 열기 전에 서버(DB)에서 먼저 받아
// data.js 의 PACKING · CHECKPOINTS · SEGMENTS 를 덮어씁니다. (모양 바꾸기는 live-data-core.js)
//
// 왜 화면 코드보다 먼저?
//   app.js · plan.js · trip.js · wind.js 는 읽히자마자 이 자료로 합계(TOTAL_KM 등)를 계산하고 화면을 그립니다.
//   그린 뒤에 자료를 바꾸면 이미 계산한 값과 그린 화면이 따라 바뀌지 않아요. 그래서 자료를 먼저 맞추고 화면 코드를 엽니다.
//
// 쓰는 법 (html):  <script src="live-data.js" data-then="app.js ask.js"></script>
//   data-then 에 적은 파일을 자료를 받은 뒤 적은 순서대로 엽니다.
//   remote.js(서버 주소 · apiGet) 와 live-data-core.js 를 이 파일보다 먼저 불러야 합니다.
//
// 서버가 꺼져 있거나 느리면(5초) data.js 의 내장 자료로 그대로 엽니다. 그래서 화면이 죽지 않습니다.

const LIVE_TIMEOUT_MS = 5000;
const LIVE_NEXT_SCRIPTS = (document.currentScript.dataset.then || "").split(/\s+/).filter(Boolean);

// /bike/packing 은 { items: [...] }, /bike/checkpoints · /bike/segments 는 [...] 로 옵니다.
async function fetchLive(path) {
  const res = await apiGet(path, LIVE_TIMEOUT_MS);
  if (!res.ok) throw new Error(`서버 응답 ${res.status}`);
  const data = await res.json();
  return Array.isArray(data) ? data : data.items;
}

// data.js 의 자료는 const 라 새로 넣지 못하므로, 안의 내용만 바꿉니다. (remote.js 의 SPOTS 와 같은 방법)
function replaceContents(list, next) {
  list.splice(0, list.length, ...next);
}

async function loadLiveData() {
  const jobs = [
    ["준비물", "/bike/packing", PACKING, packingFromServer],
    ["인증센터", "/bike/checkpoints", CHECKPOINTS, checkpointsFromServer],
    ["구간", "/bike/segments", SEGMENTS, segmentsFromServer],
  ];
  // 셋을 함께 묻고, 하나가 안 돼도 나머지는 씁니다.
  await Promise.all(jobs.map(async ([label, path, list, convert]) => {
    try {
      replaceContents(list, convert(await fetchLive(path), list));
    } catch (e) {
      console.warn(`${label}을(를) 서버에서 못 불러와 내장 자료를 씁니다:`, e.message);
    }
  }));
}

// 화면 코드를 적은 순서대로 엽니다. (async = false: 먼저 받은 파일이 아니라 적은 순서대로 실행)
function loadScriptsInOrder(names) {
  for (const name of names) {
    const s = document.createElement("script");
    s.src = name;
    s.async = false;
    document.body.appendChild(s);
  }
}

loadLiveData().finally(() => loadScriptsInOrder(LIVE_NEXT_SCRIPTS));
