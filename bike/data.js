// 화면에 보여 줄 내용을 한 곳에 모았습니다.
// 화면 코드(app.js)를 건드리지 않고 이 파일만 고쳐서 내용을 바꿀 수 있게 하려는 것입니다.
//
// 자료 출처
// - 인증센터 위치: 카카오맵에서 "OO 인증센터" 로 검색한 위치 (2026-11-30 확인)
// - 구간 거리(km): 제주 환상자전거길 공식 코스 안내도
// - 시간·고도·칼로리·고도 그래프: 카카오맵 자전거 길찾기 "자전거 도로우선" 결과 (2026-11-30 확인)
//   고도 그래프(profile)는 카카오맵 그래프 그림을 40칸으로 나눠 읽은 값이라 ±5m 정도 차이가 있을 수 있습니다.

// ── 첫 화면 큰 슬라이드 4장 (2026-12-02 사용자와 함께 고름) ───────────
// art: 슬라이드를 채우는 그림. light: true 면 밝은 바탕 위에 지도 그림(코스 안내도·일정 예시)을 꽉 차게.
// 그 밖의 그림(바람·귤)은 SVG 안의 CSS 애니메이션으로 움직입니다. 그림은 모두 images/ 아래에 있습니다.
// credit: 그림 아래 출처 (직접 그린 그림은 비움)
const SLIDES = [
  { title: "바다를 끼고 달리는 234km", sub: "제주 환상자전거길 · 인증센터 10곳",
    art: "images/course-map.png", light: true, credit: "코스 안내도: 제주특별자치도",
    alt: "제주 환상자전거길 코스 안내도 — 인증센터 10곳과 구간별 거리",
    sky: ["#9fd8e8", "#4fa9c4", "#2d6e7e"], link: "#course" },
  { title: "3박 4일이면, AI가 이렇게 나눠요", sub: "며칠 갈지만 고르면 날마다 멈출 곳과 한마디까지 · AI로 일정 짜기 →",
    art: "images/slides/plan-example.svg", light: true, credit: "",
    alt: "AI 일정 예시 — 3박 4일을 날마다 다른 색으로 나눈 지도",
    sky: ["#9fd8e8", "#4fa9c4", "#2d6e7e"], link: "plan.html?days=4" },
  { title: "맞바람 구간은 대비하고 가요", sub: "날짜와 구간을 고르면 그날 바람을 알려 줘요 →",
    art: "images/slides/wind.svg", light: false, credit: "",
    alt: "맞바람을 뚫고 달리는 자전거와 펄럭이는 바람자루",
    sky: ["#9fd8e8", "#4fa9c4", "#2d6e7e"], link: "wind.html", newTab: true },
  { title: "귤 하나가 힘이 되는 순간", sub: "껍질만 까면 되는 천연 에너지젤 · 수분과 당을 한 번에, 길가 무인 판매대에서도 사요",
    art: "images/slides/tangerine.svg", light: false, credit: "",
    alt: "껍질을 깐 귤과 통귤 — 수분과 당을 채워 주는 천연 에너지젤",
    sky: ["#ffe08a", "#ffb33c", "#e56a1a"], link: "#packing" },
];

// ── 1. 준비물 ─────────────────────────────────────────
// surprise: true 는 "의외로 놓치기 쉬운 것" 표시입니다.
// art: 준비물 그림 images/packing/P01.svg … (직접 그린 그림이라 저작권 걱정 없음). 번호는 DB bike_packing 의 id 와 같습니다.
const PACKING = [
  {
    category: "달리면서 먹을 것",
    icon: "🍊",
    items: [
      { name: "귤 3~4개", why: "껍질만 까면 바로 먹고, 수분과 당을 같이 채워 줘요. 길가 무인 판매대에서 사도 돼요.", surprise: true, art: "P01" },
      { name: "초코바·양갱", why: "오르막 앞에서 하나씩. 주머니에 넣어도 잘 안 녹는 양갱이 특히 좋아요.", surprise: true, art: "P02" },
      { name: "물 2병 (물통 + 예비)", why: "해안도로는 편의점 사이가 10km 넘게 비는 곳이 있어요.", art: "P03" },
      { name: "이온 음료 가루", why: "땀을 많이 흘리면 물만으로는 쥐가 나기 쉬워요.", surprise: true, art: "P04" },
      { name: "소금 사탕", why: "여름에 다리 경련을 막아 줘요.", surprise: true, art: "P05" },
    ],
  },
  {
    category: "옷과 몸 보호",
    icon: "🧢",
    items: [
      { name: "팔토시·목토시(버프)", why: "해안도로는 그늘이 거의 없어요. 하루만 타도 팔이 새까매져요.", surprise: true, art: "P06" },
      { name: "얇은 바람막이", why: "제주 바닷바람은 한여름에도 저녁엔 차가워요.", art: "P07" },
      { name: "선크림 (작은 통)", why: "점심 먹고 한 번 더 발라야 해요.", art: "P08" },
      { name: "엉덩이 패드 바지", why: "둘째 날부터 차이가 커요.", art: "P09" },
      { name: "선글라스", why: "바다 반사광과 날벌레를 막아 줘요.", art: "P10" },
    ],
  },
  {
    category: "자전거와 고장 대비",
    icon: "🔧",
    items: [
      { name: "예비 튜브·펑크 패치", why: "해안도로엔 조개껍데기·유리 조각이 있어요.", art: "P11" },
      { name: "휴대용 펌프", why: "대여 자전거도 바람이 빠져 있는 경우가 많아요.", art: "P12" },
      { name: "자물쇠", why: "식당이나 카페에 들를 때 꼭 필요해요.", art: "P13" },
      { name: "후미등", why: "해 지는 시간에 차가 뒤에서 잘 못 봐요.", art: "P14" },
    ],
  },
  {
    category: "작지만 꼭 필요한 것",
    icon: "🎒",
    items: [
      { name: "보조배터리", why: "지도 앱을 계속 켜 두면 오후에 전화기가 꺼져요.", art: "P15" },
      { name: "지퍼백 2~3장", why: "갑자기 비가 오면 전화기·지갑을 넣어요.", surprise: true, art: "P16" },
      { name: "현금 조금", why: "길가 귤 판매대나 작은 가게는 현금만 받는 곳이 있어요.", surprise: true, art: "P17" },
      { name: "물티슈", why: "체인 기름, 귤 즙 닦기에 좋아요.", surprise: true, art: "P18" },
      { name: "밴드·파스", why: "넘어지거나 근육이 뭉쳤을 때.", art: "P19" },
      { name: "인증 수첩", why: "인증센터 도장을 모으려면 미리 준비하세요.", art: "P20" },
    ],
  },
];

// ── 2. 인증센터 10곳 (체크포인트) ───────────────────────
// lat/lng: 위도·경도 (카카오맵 앱, Trip.com 에 씀)
// x/y: 카카오맵 웹 주소에 쓰는 좌표 (같은 위치를 카카오맵 방식으로 적은 값)
// area: Trip.com·카카오맵에서 숙소를 찾을 때 쓰는 이름
// tags: 숙소 "기호 고르기" 버튼과 맞춰 둡니다.
// photo·credit: 인증센터 근처 관광지 사진. photoNote 는 사진 속 장소 이름입니다.
//   한국관광공사 TourAPI(공공데이터포털)의 공공누리 제1유형 사진(출처만 밝히면 자유롭게 씀).
//   표선·함덕은 1유형 사진이 없어 위키미디어 공용의 공개 라이선스 사진(쉼터와 같은 사진)을 씁니다.
const CHECKPOINTS = [
  { name: "용두암", area: "용두암", lat: 33.51524163, lng: 126.51107939, x: 386440, y: 6255,
    tags: ["호텔", "맛집", "저렴함"], stay: "출발·도착점. 공항과 가깝고 시내라 숙소와 식당이 가장 많아요.",
    photo: "images/checkpoints/T228853.jpg", photoNote: "용두암",
    credit: { author: "한국관광공사", license: "공공누리 제1유형", url: "https://www.kogl.or.kr/info/licenseType1.do" } },
  { name: "다락쉼터", area: "애월", lat: 33.46942267, lng: 126.34005667, x: 346636, y: -6230,
    tags: ["게스트하우스", "카페 많음", "바다 앞"], stay: "애월 해안도로. 첫날 가볍게 달리고 노을을 보기 좋아요.",
    photo: "images/checkpoints/T2791501.jpg", photoNote: "애월해안도로",
    credit: { author: "한국관광공사", license: "공공누리 제1유형", url: "https://www.kogl.or.kr/info/licenseType1.do" } },
  { name: "해거름마을공원", area: "판포", lat: 33.36981161, lng: 126.20646091, x: 315378, y: -33634,
    tags: ["게스트하우스", "조용함", "바다 앞"], stay: "협재·판포 근처. 조용한 바닷가 마을 숙소가 많아요.",
    photo: "images/checkpoints/T127490.jpg", photoNote: "협재해수욕장",
    credit: { author: "한국관광공사", license: "공공누리 제1유형", url: "https://www.kogl.or.kr/info/licenseType1.do" } },
  { name: "송악산", area: "송악산", lat: 33.2066773, lng: 126.28947806, x: 334385, y: -79008,
    tags: ["저렴함", "맛집"], stay: "가장 힘든 송악산 → 법환바당 구간 전날 묵기 좋아요. 모슬포항 식당가가 가까워요.",
    photo: "images/checkpoints/T3013283.jpg", photoNote: "송악산둘레길",
    credit: { author: "한국관광공사", license: "공공누리 제1유형", url: "https://www.kogl.or.kr/info/licenseType1.do" } },
  { name: "법환바당", area: "법환", lat: 33.2358809, lng: 126.51506047, x: 387004, y: -71211,
    tags: ["호텔", "바다 앞"], stay: "오르막을 넘은 뒤 쉬는 곳. 중문·서귀포 호텔이 가까워요.",
    photo: "images/checkpoints/T127048.jpg", photoNote: "법환 앞바다 범섬·문섬",
    credit: { author: "한국관광공사", license: "공공누리 제1유형", url: "https://www.kogl.or.kr/info/licenseType1.do" } },
  { name: "쇠소깍", area: "쇠소깍", lat: 33.25227975, lng: 126.62334506, x: 412252, y: -66768,
    tags: ["맛집", "호텔"], stay: "서귀포 시내와 가까워 시장·식당이 많아요.",
    photo: "images/checkpoints/T129617.jpg", photoNote: "쇠소깍",
    credit: { author: "한국관광공사", license: "공공누리 제1유형", url: "https://www.kogl.or.kr/info/licenseType1.do" } },
  { name: "표선해변", area: "표선", lat: 33.32547038, lng: 126.84077954, x: 462938, y: -46604,
    tags: ["바다 앞", "조용함"], stay: "넓은 백사장 앞 조용한 마을.",
    photo: "images/spots/S048.jpg", photoNote: "표선해수욕장",
    credit: { author: "Jocelyndurrey This photo was taken with LG G3", license: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:%ED%91%9C%EC%84%A0%ED%95%B4%EB%B9%84%EC%B9%98%ED%95%B4%EB%B3%80_(1).jpg" } },
  { name: "성산일출봉", area: "성산일출봉", lat: 33.46864347, lng: 126.92423946, x: 482394, y: -6927,
    tags: ["게스트하우스", "바다 앞"], stay: "다음 날 아침 일출을 보고 출발할 수 있어요.",
    photo: "images/checkpoints/T126435.jpg", photoNote: "성산일출봉",
    credit: { author: "한국관광공사", license: "공공누리 제1유형", url: "https://www.kogl.or.kr/info/licenseType1.do" } },
  { name: "김녕성세기해변", area: "김녕", lat: 33.55685761, lng: 126.75992188, x: 444265, y: 17592,
    tags: ["조용함", "게스트하우스"], stay: "에메랄드빛 바다 앞 작은 마을.",
    photo: "images/checkpoints/T129400.jpg", photoNote: "김녕해수욕장",
    credit: { author: "한국관광공사", license: "공공누리 제1유형", url: "https://www.kogl.or.kr/info/licenseType1.do" } },
  { name: "함덕서우봉해변", area: "함덕", lat: 33.54415564, lng: 126.67245627, x: 423948, y: 14125,
    tags: ["카페 많음", "바다 앞", "호텔"], stay: "마지막 밤을 바다 앞에서. 다음 날 22km만 달리면 완주.",
    photo: "images/spots/S021.jpg", photoNote: "함덕해수욕장",
    credit: { author: "Hong Da Hyeon", license: "CC0", url: "https://commons.wikimedia.org/wiki/File:Hamdeok_Beach.jpg" } },
];

// ── 3. 구간 10개 ─────────────────────────────────────
// i번째 구간 = CHECKPOINTS[i] → CHECKPOINTS[i+1] (마지막은 용두암으로 돌아옴)
// km: 공식 코스 거리 / kakaoKm·time·minH·maxH·kcal: 카카오맵 자전거 길찾기 값
// profile: 출발→도착까지 고도(m)를 40칸으로 나눈 값
const SEGMENTS = [
  { km: 21, kakaoKm: 20.8, time: "1시간 20분", minH: 0, maxH: 24, kcal: 481,
    note: "제주시를 빠져나가 이호테우·애월 해안도로로. 고도 24m 이하의 평지라 몸 풀기 좋은 첫 구간이에요.",
    profile: [20,20,6,4,15,24,14,6,6,9,17,7,4,5,4,1,7,6,6,8,9,7,12,13,12,16,15,13,12,9,6,12,10,11,4,4,6,15,15,15] },
  { km: 21, kakaoKm: 19.1, time: "1시간 8분", minH: 0, maxH: 36, kcal: 407,
    note: "곽지·협재 해변을 지나는 해안길. 후반에 30m대 완만한 둔덕이 몇 번 나와요.",
    profile: [16,16,10,6,6,0,7,18,22,20,15,16,10,8,7,13,13,12,18,27,30,23,28,36,33,28,28,30,33,32,30,29,27,23,18,13,13,13,13,13] },
  { km: 35, kakaoKm: 26.9, time: "1시간 31분", minH: 0, maxH: 35, kcal: 545,
    note: "서쪽 끝 해안을 돌아 대정으로. 높이는 35m 이하지만 서쪽 끝은 바람이 세서 체감은 더 힘들어요.",
    profile: [7,7,4,9,6,14,15,12,18,20,18,20,24,26,20,20,24,30,33,35,32,19,21,18,13,11,6,7,3,0,5,4,6,6,10,6,18,28,28,28] },
  { km: 30, kakaoKm: 29.4, time: "1시간 58분", minH: 0, maxH: 165, kcal: 705,
    note: "일주에서 가장 높은 곳(165m)을 지나요. 초반부터 중간까지 거의 쉬지 않고 올라가니, 오르막 전에 꼭 먹고 마시세요. 내려서 끌어도 괜찮아요.",
    profile: [30,30,17,21,21,21,25,51,68,76,72,72,76,93,114,140,142,143,144,165,135,110,106,80,38,51,34,30,51,59,59,55,42,30,34,25,0,21,21,21] },
  { km: 14, kakaoKm: 13.5, time: "58분", minH: 0, maxH: 89, kcal: 347,
    note: "짧지만 서귀포 시내를 지나며 89m까지 올라가요. 신호와 차가 많으니 천천히.",
    profile: [9,9,18,30,48,57,57,59,64,70,76,89,73,52,52,59,37,23,37,39,41,48,48,30,25,30,21,14,11,18,14,11,0,9,16,16,18,9,9,9] },
  { km: 28, kakaoKm: 28.3, time: "1시간 39분", minH: 0, maxH: 47, kcal: 591,
    note: "앞쪽 절반에 40m대 언덕이 서너 번, 뒤쪽 절반은 해안 평지예요.",
    profile: [5,5,22,33,32,11,15,29,34,36,40,43,47,43,38,10,6,6,9,0,6,5,8,5,6,6,9,19,30,23,6,5,6,9,8,6,8,8,8,8] },
  { km: 22, kakaoKm: 21.8, time: "1시간 13분", minH: 0, maxH: 22, kcal: 439,
    note: "넓은 해안길. 성산일출봉이 점점 가까워지는 걸 보며 달려요.",
    profile: [5,5,6,12,18,17,19,21,22,19,20,13,10,10,5,5,5,6,6,7,6,4,3,4,3,3,7,9,6,7,11,11,8,4,0,3,6,2,2,2] },
  { km: 29, kakaoKm: 28.2, time: "1시간 32분", minH: 0, maxH: 12, kcal: 554,
    note: "고도 12m 이하, 일주에서 가장 평평한 구간. 다만 북동쪽 맞바람이 강한 날이 많아요.",
    profile: [1,1,1,2,1,1,1,1,3,6,8,4,2,3,6,5,7,5,5,7,3,4,7,7,3,6,5,5,3,6,3,7,3,5,6,5,5,12,9,9] },
  { km: 9, kakaoKm: 10.6, time: "38분", minH: 2, maxH: 21, kcal: 228,
    note: "가장 짧은 구간. 에메랄드빛 바다를 보며 쉬엄쉬엄.",
    profile: [6,6,5,9,8,13,20,21,20,19,15,13,15,17,9,7,11,15,15,15,10,12,14,4,4,2,9,15,14,12,13,15,12,15,17,19,16,11,11,11] },
  { km: 25, kakaoKm: 22.4, time: "1시간 24분", minH: 0, maxH: 75, kcal: 504,
    note: "조천·삼양을 지나 제주시로. 완주 직전에 75m까지 오르는 짧은 언덕이 있어요.",
    profile: [15,15,15,12,23,25,25,27,23,33,37,33,27,31,38,44,31,27,10,0,10,15,8,12,12,25,40,62,75,45,20,10,10,10,8,10,25,15,15,15] },
];
