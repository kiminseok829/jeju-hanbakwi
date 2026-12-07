# API 명세 — 제주 한 바퀴

웹(Next.js)과 앱(Flutter)이 함께 쓰는 약속입니다. 서버(FastAPI)는 이 문서대로 응답합니다.

- 로컬 주소: `http://localhost:8000` (안드로이드 에뮬레이터에서는 `http://10.0.2.2:8000`)
- 직접 눌러 보기: `http://localhost:8000/docs`
- 모든 응답은 JSON, 오류는 `{ "detail": "설명" }`
- 로그인이 필요한 주소는 `Authorization: Bearer <Supabase 액세스 토큰>` 헤더가 있어야 하고, 없거나 틀리면 `401`

## 자료 모양

### Spot (관광지)

```json
{
  "id": 1,
  "title": "성산일출봉",
  "category": "관광지",
  "area": "동부",
  "address": "제주특별자치도 서귀포시 성산읍 일출로 284-12",
  "lat": 33.4581,
  "lng": 126.9426,
  "image_url": null,
  "image_credit": null,
  "image_source_url": null,
  "overview": "긴 소개 글",
  "one_liner": "한 줄 소개",
  "theme_tags": ["오름", "바다", "사진"],
  "indoor": false
}
```

- `image_url` 은 `null` 일 수 있습니다(화면은 대체 그림을 보여 줍니다). 값이 있으면 항상 `http` 로 시작하는 완성된 주소입니다. 우리 서버에 있는 사진은 요청이 들어온 서버 주소가 앞에 붙어 옵니다(예: `http://localhost:8000/photos/S001.jpg`, 에뮬레이터에서는 `http://10.0.2.2:8000/photos/S001.jpg`).
- `image_credit` 은 사진의 저작자와 라이선스입니다(예: `"홍길동 · CC BY-SA 4.0"`). 값이 있으면 **상세 화면의 사진 아래에 반드시 보여 줍니다.** `image_source_url` 이 있으면 그 글자를 원본 쪽으로 가는 링크로 만듭니다. 둘 다 `null` 일 수 있습니다.
- `category`: 관광지 · 문화시설 · 축제 · 레포츠 · 쇼핑 · 음식점
- `area`: 제주시 · 서귀포시 · 동부 · 서부

### Itinerary (일정)

```json
[
  {
    "day": 1,
    "date": "2026-12-01",
    "weather": "비",
    "items": [
      { "time": "오전", "spot_id": 12, "title": "아쿠아플라넷 제주", "reason": "비가 와도 즐길 수 있는 실내 코스" }
    ]
  }
]
```

- `time`: 오전 · 점심 · 오후 · 저녁
- `date`, `weather` 는 `null` 일 수 있습니다.

## 주소 목록

| 방법 | 주소 | 로그인 | 설명 |
|---|---|---|---|
| GET | `/health` | - | `{ "status": "ok" }` |
| GET | `/status` | - | 무엇이 연결됐는지 (운영 확인용) |
| GET | `/meta` | - | 화면에서 쓰는 선택지 |
| GET | `/spots` | - | 관광지 목록 |
| GET | `/spots/{id}` | - | 관광지 한 곳 (없으면 404) |
| GET | `/weather` | - | 제주시·서귀포시 오늘부터 4일 날씨 |
| POST | `/agent/plan` | - | AI 일정 짜기 |
| GET | `/me` | 필요 | 로그인한 사용자 |
| GET | `/me/favorites` | 필요 | 찜한 관광지 목록 |
| POST | `/me/favorites` | 필요 | 찜 추가 |
| DELETE | `/me/favorites/{spot_id}` | 필요 | 찜 삭제 |
| GET | `/me/trips` | 필요 | 저장한 일정 목록 |
| POST | `/me/trips` | 필요 | 일정 저장 |
| DELETE | `/me/trips/{id}` | 필요 | 일정 삭제 |
| GET | `/bike/summary` | - | 자전거 일주 전체 요약 (아래 "자전거 일주") |
| GET | `/bike/checkpoints` | - | 환상자전거길 인증센터 10곳 |
| GET | `/bike/segments` | - | 구간 10개 (고도·난이도·가장 가파른 곳) |
| GET | `/bike/segments/{id}` | - | 구간 하나와 그 구간의 쉬어 가기 좋은 곳 (없으면 404) |
| GET | `/bike/segments/{id}/recommend` | - | 구간의 쉬어 갈 곳 추천: AI 가 고른 대표 4곳 + 나머지 둘러보기 순서 |
| GET | `/bike/spots` | - | 쉬어 가기 좋은 곳 목록 (구간·분류로 거르기) |
| GET | `/bike/spots/{id}` | - | 쉬어 가기 좋은 곳 한 곳 (없으면 404) |
| GET | `/bike/packing` | - | 준비물 목록 |
| GET | `/bike/stays` | - | 인증센터마다 근처 숙소(가까운 순)와 1km 안 숙소 수 |
| GET | `/bike/route` | - | 구간 10개의 실제 자전거길 좌표와 길가 랜드마크(포구·오름) |
| GET | `/bike/wind` | - | 고른 날·고른 구간의 낮 바람과 맞바람·옆바람·뒷바람 |
| POST | `/bike/ask` | - | 자전거 일주 AI 질문 (짧은 답 + 이어서 볼 항목) |
| POST | `/bike/plan` | - | 자전거 AI 일정 짜기·대화로 고치기 |
| POST | `/bike/admin/login` | - | 관리자 로그인 → 토큰 (아래 "관리자") |
| GET | `/bike/admin/me` | 관리자 | 토큰이 아직 쓸 수 있는지 |
| GET · POST | `/bike/admin/spots` | 관리자 | 쉼터 찾기(`q`, `segment`) · 추가 |
| PUT · DELETE | `/bike/admin/spots/{id}` | 관리자 | 쉼터 고치기 · 지우기 |
| GET · POST | `/bike/admin/packing` | 관리자 | 준비물 찾기(`q`) · 추가 |
| PUT · DELETE | `/bike/admin/packing/{id}` | 관리자 | 준비물 고치기 · 지우기 |
| GET | `/bike/admin/checkpoints` | 관리자 | 인증센터 찾기(`q`) |
| PUT | `/bike/admin/checkpoints/{id}` | 관리자 | 인증센터 고치기 |
| GET | `/bike/admin/segments` | 관리자 | 구간 찾기(`q`) |
| PUT | `/bike/admin/segments/{id}` | 관리자 | 구간 고치기 |
| POST | `/bike/admin/ai/plan` | 관리자 | AI 에게 시키기 → 바꿀 것 미리보기 (DB 는 그대로) |
| POST | `/bike/admin/ai/apply` | 관리자 | 미리보기에서 고른 것만 DB 에 반영 |

## 자전거 일주 (my-jeju 주제)

제주 환상자전거길(234km, 인증센터 10곳)을 자전거로 도는 사람을 위한 자료입니다. 화면은 `bike/` 의 정적 페이지가 같은 내용을 가지고 있고, 이 주소들은 그 자료를 DB 에 넣어 서버에서 주는 것입니다.

- 자료 출처: 인증센터 위치는 카카오맵 검색, 구간 거리는 공식 코스 안내도, 시간·고도는 카카오맵 자전거 길찾기, 쉬어 가기 좋은 곳 20곳은 **샘플 데이터**(공공데이터에 알맞은 자료가 없어 만든 것 — `docs/CHECKLIST.md`)
- 테이블: `supabase/migrations/003_bike.sql`, 데이터: `supabase/seed_bike.sql`
- 구간 번호(`id`)는 1~10, 인증센터 번호(`id`)는 1~10 입니다. 구간 1 = 인증센터 1(용두암) → 2(다락쉼터), 구간 10 = 인증센터 10(함덕) → 1(용두암)

### Checkpoint (인증센터)

```json
{ "id": 1, "name": "용두암", "area": "용두암", "lat": 33.5152, "lng": 126.5111,
  "tags": ["호텔", "맛집", "저렴함"], "stay_note": "출발·도착점. 공항과 가깝고 ...",
  "image_url": "https://jeju-hanbakwi-bike.vercel.app/images/checkpoints/T228853.jpg",
  "image_credit": "한국관광공사 · 공공누리 제1유형",
  "image_source_url": "https://www.kogl.or.kr/info/licenseType1.do",
  "photo_note": "용두암" }
```

- `image_url`·`image_credit`·`image_source_url`·`photo_note`: 숙소 카드에 쓰는 인증센터 근처 관광지 사진. 웹(`bike/data.js`)과 같은 사진을
  웹 배포 주소에서 그대로 씁니다. 사진이 없는 곳은 `null`. 출처(`image_credit`)는 사진 아래에 반드시 보여 줍니다. (2026-12-07 앱 숙소 사진)

### Segment (구간)

```json
{
  "id": 4, "from_name": "송악산", "to_name": "법환바당",
  "km": 30, "kakao_km": 29.4, "minutes": 118, "min_height": 0, "max_height": 165, "kcal": 705,
  "note": "일주에서 가장 높은 곳(165m)을 지나요. ...",
  "profile": [30, 30, 17, 21, "... 40칸"],
  "level": "오르막", "climb": 219,
  "steepest": { "from_km": 4.4, "to_km": 5.1, "rise": 26, "grade": 3.5 }
}
```

- `km` 은 공식 코스 거리, `kakao_km`·`minutes`·`min_height`·`max_height`·`kcal` 은 카카오맵 자전거 길찾기 값입니다.
- `profile` 은 출발→도착 고도(m)를 40칸으로 나눈 값입니다. 카카오맵 그래프를 읽은 값이라 ±5m 쯤 차이가 납니다.
- `level`·`climb`·`steepest` 는 서버가 `profile` 로 계산합니다. `level`: 최고 고도 80m 이상 `오르막`, 40m 이상 `언덕`, 그 밖 `평지`. `steepest` 는 약 1km 안에서 가장 많이 오르는 곳이며, 뚜렷한 오르막이 없으면 `null` 입니다.

### BikeSpot (쉬어 가기 좋은 곳)

```json
{
  "id": "S004", "segment_id": 2, "name": "협재해수욕장", "address": "제주특별자치도 제주시 한림읍",
  "lat": 33.394, "lng": 126.2397, "kind": "해변", "detour": "길가", "stay_min": 30,
  "description": "에메랄드빛 얕은 바다와 ...", "rider_tip": "에메랄드빛 바다 앞에서 점심 ...",
  "image_url": "https://jeju-hanbakwi-bike.vercel.app/images/spots/S004.jpg",
  "image_credit": "Lcarrion88 · CC BY-SA 4.0", "image_source_url": "https://commons.wikimedia.org/wiki/File:...",
  "featured": true
}
```

- `kind`: 해변 · 바위·절벽 · 오름·산 · 폭포 · 포구 · 마을길 / `detour`: 길가 · 조금 들어감
- `featured`: 예전 구간 대표 쉼터 표시. 2026-12-02 부터 화면은 쓰지 않고 `/bike/segments/{id}/recommend` 의 대표 곳(`picks`)을 씁니다(늘 같은 곳, 특히 가게를 내세우면 광고처럼 보여서).
- `image_credit` 은 사진 아래에 반드시 보여 줍니다(위키미디어 공용 공개 라이선스 · 한국관광공사 공공누리). `공공누리 제3유형` 사진은 변경 금지라 자르지 않고 원본 비율로 보여 줍니다.
- `image_url` 은 이 사이트 주소(`https://jeju-hanbakwi-bike.vercel.app/images/...`)이거나 TourAPI 사진 주소(`https://tong.visitkorea.or.kr/...`)입니다.

### PackingItem (준비물)

```json
{ "id": 1, "category": "달리면서 먹을 것", "icon": "🍊", "name": "귤 3~4개", "why": "껍질만 까면 ...", "surprise": true }
```

### GET /bike/summary

```json
{ "total_km": 234, "checkpoints": 10, "segments": 10,
  "highest": { "segment_id": 4, "max_height": 165 }, "total_climb": 963,
  "flat_km": 137, "flat_percent": 59, "riding_minutes": 801 }
```

### GET /bike/segments/{id}

`Segment` 에 `"spots": [BikeSpot, ...]` 가 더 붙습니다. 없는 번호면 `404`.

### GET /bike/segments/{id}/recommend

구간의 쉬어 갈 곳을 추천합니다. 부를 때마다 결과가 달라집니다. (2026-12-07 부터 대표 1곳 → 4곳)

| 인자 | 기본값 | 설명 |
|---|---|---|
| `exclude` | 없음 | 방금 본 대표 곳 id 들(쉼표로 구분, 200자까지). "다른 곳 추천받기" 때 보내면 (다른 후보가 넉넉하면) 그곳들은 빼고 고름 |

```json
{ "segment_id": 8,
  "picks": [ { ...BikeSpot, "reason": "6월에는 수국이 길을 덮고 우도와 성산일출봉이 번갈아 보여요." }, ... 4곳 ],
  "landmark": { ...picks[0] },
  "more": [ { ...BikeSpot, "reason": "철새가 머무는 습지를 가볍게 둘러볼 수 있어요." }, ... ],
  "source": "ai", "model": "gemini-3.5-flash-lite" }
```

- `picks`: 대표 4곳(곳이 4개보다 적으면 있는 만큼). 가게가 아닌 곳(분류가 `카페` 가 아니고 이름에 카페·커피·식당·맛집·베이커리가 없는 곳) 가운데 AI 가 경치·쉬기 좋은 곳으로 고릅니다. AI 를 못 쓰면 무작위.
  - AI 에게는 그 구간의 곳 전부가 아니라 무작위로 섞은 후보 12곳만 보냅니다 (토큰을 아끼려고. 부를 때마다 후보가 바뀌어 고루 뽑힘).
  - 화면은 쉼터 칸이 실제로 화면에 보일 때만 이 주소를 부릅니다 (보지 않을 칸에 AI 를 쓰지 않으려고).
- `landmark`: `picks` 의 첫 곳 (예전 화면·앱이 쓰던 칸이라 남겨 둠). 쉼터가 없는 구간이면 `null`.
- `more`: `landmark` 를 뺀 나머지 전부 — 앞쪽에 `picks` 의 나머지 3곳, 그 뒤로 AI 가 둘러보기 좋은 순서. 가게는 언제나 맨 뒤입니다. 화면은 `picks` 를 먼저 보여 주고 "더보기" 로 `more` 에서 `picks` 를 뺀 곳을 보여 줍니다.
- `reason`: 들를 이유 한 줄. `source` 가 `local`(키가 없거나 AI 실패)이면 라이더 한마디(`rider_tip`), 없으면 설명(`description`)을 씁니다.
- 없는 구간이면 `404`.

### GET /bike/spots

| 인자 | 기본값 | 설명 |
|---|---|---|
| `segment` | 없음 | 구간 번호(1~10)로 거르기 |
| `kind` | 없음 | 분류로 거르기 (예: `해변`) |
| `limit` | 없음 | 한 번에 받을 개수(1~50). 주면 커서로 나눠 받습니다. 안 주면 예전처럼 전부 |
| `cursor` | 없음 | 앞 응답의 `next_cursor`. "더보기" 때 그대로 보냄 |

응답: `{ "items": [BikeSpot, ...], "total": 20, "next_cursor": "WzgsICJTMTIzIl0" }`

#### 커서 방식으로 나눠 받기 (2026-12-07)

- 쪽 번호(page) 대신 "마지막으로 받은 곳 다음부터" 를 받습니다. 순서는 길에서 만나는 순서(`ord`, 같으면 `id`).
  그래서 중간에 곳이 더해지거나 지워져도 같은 곳이 두 번 나오거나 빠지지 않습니다.
- `next_cursor` 가 `null` 이면 마지막 쪽입니다. `total` 은 거르기 조건에 맞는 전체 수.
- 커서는 화면이 읽지 않고 그대로 돌려보내는 글자입니다. 모양이 틀리면 `400`.
- `limit` 을 주지 않으면 `next_cursor` 는 늘 `null` 이고 전부 줍니다 (앱·첫 화면 지도처럼 전부 필요한 곳을 위해).

### GET /bike/packing

| 인자 | 기본값 | 설명 |
|---|---|---|
| `surprise` | 없음 | `true` 면 "의외로 놓치기 쉬운 것" 만 |

응답: `{ "items": [PackingItem, ...], "total": 20 }`

### GET /bike/stays

인증센터마다 근처 숙소를 한국관광공사 TourAPI(숙박, 위치 기반 목록)에서 거리순으로 받습니다. 하루를 마친 뒤 숙소까지 더 달리지 않게 "인증센터에서 몇 m" 인지 보여 주려는 것입니다.

```json
{ "source": "tourapi", "radius_m": 3000, "near_m": 1000,
  "items": [ { "checkpoint_id": 2, "near_count": 6, "nearest_m": 191, "scarce": false,
               "items": [ { "name": "애월해안누리", "address": "제주특별자치도 제주시 애월읍 ...", "dist_m": 191,
                            "lat": 33.46, "lng": 126.33, "image_url": "http://..." } ] } ] }
```

- `items[].items`: 반경 3km 안 숙소 가까운 순 5곳. `dist_m` 은 인증센터에서 곧은 거리(m).
- `near_count`: 1km 안 숙소 수. `scarce`: 가장 가까운 숙소가 1.5km 넘게 떨어졌거나 없음 → 화면은 "근처 숙소 드묾" 으로 알립니다.
- TourAPI 에 등록된 숙소만 나와 실제보다 적을 수 있습니다. 서버는 6시간 동안 결과를 기억합니다.
- `source` 가 `none` 이면(키가 없거나 TourAPI 실패) `items` 는 빈 목록입니다. 키는 `api/.env` 의 `TOUR_API_KEY`.

### GET /bike/route

지도에 그릴 자전거길. 웹은 `bike/route.js` 를, 앱은 이 주소를 씁니다. 두 자료는 `bike/tools/make_route.py` 가 함께 만듭니다(`api/data/bike_route.json`).

```json
{ "source": "길: © OpenStreetMap 기여자 (ODbL) · 랜드마크: 한국관광공사 TourAPI",
  "segments": [ { "id": 1, "points": [[33.51521, 126.51102], [33.51622, 126.50834]] } ],
  "landmarks": [ { "name": "구엄포구", "kind": "port", "segment_id": 1, "lat": 33.4843, "lng": 126.3764 } ] }
```

- `points`: [위도, 경도], 약 300m 간격. `segments[].id` 는 구간 번호(1~10)와 같습니다.
- `kind`: `port`(포구·항) · `peak`(오름·산)

### GET /bike/wind

고른 날 고른 구간의 낮(09~18시) 바람을 요약합니다. 일정을 바꾸라는 것이 아니라 "맞바람에 대비하라" 를 미리 알려 주려는 것입니다.

| 인자 | 기본값 | 설명 |
|---|---|---|
| `segment_id` | (필수) | 구간 번호 |
| `date` | (필수) | `YYYY-MM-DD`. 오늘(한국 시각) ~ 6일 뒤 |

```json
{ "segment_id": 1, "from_name": "용두암", "to_name": "다락쉼터", "date": "2026-12-03", "hours": "09~18시",
  "speed_ms": 6.2, "gust_ms": 9.1, "direction_deg": 45, "direction_name": "북동풍", "heading_deg": 250,
  "relative": "뒷바람", "strength": "꽤 센 바람", "sky": "맑음", "rain_mm": 0.0, "temp_c": 13.4, "source": "open-meteo-kma" }
```

- 자료: Open-Meteo 의 기상청 KMA 모델 예보(`models=kma_seamless`, 키 없음). 기상청 공식 발표값은 아닙니다.
  KMA 값이 비어 있으면 Open-Meteo 기본 모델(`best_match`)로 받고 `source` 를 `open-meteo` 로 돌려줍니다. 화면은 `source` 에 맞춰 출처를 적습니다.
- 바람 위치는 두 인증센터의 가운데 점, `heading_deg` 는 출발 → 도착 직선 방위(해안선 굽이는 무시한 대략값).
- `speed_ms`: 09~18시 평균 풍속, `gust_ms`: 최대 돌풍(자료가 없으면 `null`), `direction_deg`: 바람이 불어오는 방향의 벡터 평균.
- `relative`: 바람이 불어오는 방향과 달리는 방향의 차이가 45° 이하 `맞바람`, 135° 이상 `뒷바람`, 그 사이 `옆바람`.
- `strength`: 4m/s 미만 `약한 바람`, 8m/s 미만 `꽤 센 바람`, 그 이상 `강한 바람`.
- `sky`: 그날 09~18시 하늘 — `맑음` · `구름` · `흐림` · `비` · `눈`. 날씨 코드(WMO)로 비·눈이 2시간 이상이면 `비`/`눈`, 아니면 가장 많은 하늘.
  날씨 코드가 없으면 `null`. 화면은 이것으로 지도 배경(해·구름·비·눈)을 바꿉니다.
- `rain_mm`: 09~18시 강수량 합(mm). 자료가 없으면 `null`.
- `temp_c`: 09~18시 평균 기온(°C). 자료가 없으면 `null`. 앱 첫 화면 "오늘 날씨" 카드가 씁니다.
- 오류: 없는 구간 404, 날짜 형식이 틀리거나 범위 밖 400, 그날 예보가 아직 없음 404, 날씨 서비스 실패 503. 같은 (구간, 날짜) 는 1시간 기억합니다.

### POST /bike/ask

웹(`bike/ask.js`)의 AI 검색창과 같은 일을 합니다. 사실 목록은 서버가 DB 에서 모으므로 화면은 질문만 보냅니다.

요청: `{ "question": "얼마나 힘들어?" }` (1~200자)

```json
{ "answer": "가장 힘든 곳은 송악산 → 법환바당 구간이에요 ...",
  "refs": [ { "id": "section-profile", "kind": "통계", "title": "한눈에 보는 오르막", "sub": "...", "segment_id": null },
            { "id": "spot-S004", "kind": "쉼터", "title": "협재해수욕장", "sub": "...", "segment_id": 2 } ],
  "source": "ai", "model": "gemini-3.5-flash-lite" }
```

- `refs[].id`: `section-profile` · `section-days` · `section-packing` · `section-stay` · `seg-{구간 id}` · `cp-{인증센터 id}` · `spot-{쉼터 id}` · `pack-{준비물 id}`. 화면은 이 id 로 그 자리로 데려갑니다. AI 가 지어낸 id 는 서버가 버립니다.
- `source`: `ai`(Gemini 답) 또는 `local`(키가 없거나 AI 가 실패해 자료로 계산한 자동 답변). 화면은 `local` 이면 "자동 답변" 이라고 알려 줍니다.

### POST /bike/plan

웹(`bike/plan.html`)의 "AI와 일정 다듬기" 와 같은 일을 합니다. AI 는 말의 종류와 날마다 한마디만 정하고, 하루 나누기는 서버가 계산합니다.
하루는 **인증센터에서** 끝내는 것이 기본입니다. 아래일 때는 "세밀한 조절" 로 쉼터·포구에서도 하루를 끝냅니다(웹과 같음):
사용자가 "세밀하게", "쉼터에서", "하루 50km" 처럼 말했을 때 · `current` 에 인증센터가 아닌 곳이 있을 때 · 인증센터 수보다 많은 날로 나눠야 할 때.
(쉼터·포구는 `/bike/route` 의 길에서 2km 안에 있는 것만 씀)

| 필드 | 기본값 | 설명 |
|---|---|---|
| `message` | (필수) | 사용자의 말 (1~300자). 예: "하루 더 늘려줘", "하루 60km 이하로" |
| `days` | 3 | 지금 날 수 (1~30, 멈출 수 있는 곳 수까지만 나눔) |
| `start` | 1 | 출발 인증센터 id (1~10) |
| `current` | `[]` | 지금 일정 `[{ "to_id": "C4", "tip": "..." }]` (날마다 끝나는 곳). 비우면 `days` 로 고르게 나눈 것 |
| `history` | `[]` | 앞 대화 `[{ "role": "user"\|"ai", "text": "..." }]` (최근 8개만 씀) |
| `auto` | false | 화면이 저절로 보낸 말이면 true (처음 열 때·조건을 바꿀 때). 이때는 말에서 날 수·거리를 읽지 않음 |

```json
{ "reply": "2박 3일로 가장 고르게 나눴어요 ...", "summary": "1일차 77km · 2일차 72km · 3일차 85km",
  "notes": [], "source": "ai", "model": "gemini-3.5-flash-lite", "start": 1, "trip_name": "2박 3일", "fine": false,
  "days": [ { "day": 1, "from_id": "C1", "from_name": "용두암", "to_id": "C4", "to_name": "송악산",
              "km": 77.0, "max_height": 24, "level": "평지", "tip": "...",
              "points": [[33.516, 126.512], [33.51, 126.49], "..."] } ] }
```

- `to_id` 는 `C{인증센터 id}`, 세밀한 조절이면 쉼터 id(`S033`)나 포구 `L{번호}`(`/bike/route` 의 `landmarks` 순서)도 옵니다. 마지막 날은 출발 인증센터로 돌아옵니다.
- `fine` 은 세밀한 목록으로 나눴는지. `points` 는 그날 달리는 길 `[[위도, 경도], …]` — 앱 전체 루트 지도가 구간 중간에서 끝나는 날도 그리게.
  (`max_height` 는 구간 단위라 쉼터에서 끝나는 날은 어림값)
- 사용자가 날 수를 말하지 않았는데 AI 가 날을 바꾸면 서버가 원래 날 수로 되돌리고 `reply` 도 결과에 맞게 고쳐 씁니다.
- `source` 가 `local` 이면 AI 없이 말에서 날 수("2박 3일", "하루 더")·최대 거리("하루 60km 이하")만 읽어 나눈 것입니다.

### 관리자 (`/bike/admin/...`)

화면은 `bike/admin.html`. 관리자 계정은 하나이고 아이디·비밀번호는 `api/.env` 의 `ADMIN_USERNAME` · `ADMIN_PASSWORD` 에만 둡니다(코드·화면에 적지 않음).

- `POST /bike/admin/login` 요청 `{ "username": "...", "password": "..." }` → `{ "token": "...", "expires_in": 43200 }` (12시간)
  - 틀리면 `401`, `.env` 에 관리자 계정이 비어 있으면 `503`.
- 나머지 주소는 머리글 `Authorization: Bearer <token>` 이 필요합니다. **메뉴를 숨기는 것이 아니라 서버가 막습니다.**
  - 머리글이 없으면 `401`, 토큰이 틀렸거나 기한이 지났으면 `403`.
  - 비밀번호를 바꾸면 그전에 받은 토큰은 모두 `403` 이 됩니다.
- 찾기 `q`: 글자가 들어 있으면 나옴(대소문자 무시). 쉼터는 이름·주소·분류·설명, 준비물은 이름·분류·이유, 인증센터는 이름·동네, 구간은 출발·도착 이름·메모에서 찾습니다.
- 목록 4가지 모두 커서로 나눠 받습니다: `limit`(1~50, 기본 20) · `cursor`(앞 응답의 `next_cursor`). 응답은 `{ "items": [...], "total": n, "next_cursor": "..." | null }`. 화면은 "더 보기" 로 다음 쪽을 이어 붙입니다.
  순서: 쉼터는 `ord`·`id`, 나머지는 `id`. 커서 모양이 틀리면 `400`.
- 쉼터·준비물: `POST` → `201` 만든 것 (같은 `id` 가 있으면 `409`), `PUT` → 고친 것 (없으면 `404`), `DELETE` → `204` (없으면 `404`). 본문은 위 `BikeSpot`(`ord` 길에서 만나는 순서 포함) · `PackingItem` 과 같은 필드.
- 인증센터·구간은 서로 이어져 있어(구간이 인증센터를 가리킴) **고치기만** 합니다. 추가·삭제는 코스가 끊기므로 만들지 않았습니다.
  - 인증센터 `PUT` 본문: `name`, `area`, `lat`, `lng`, `tags`, `stay_note`
  - 구간 `PUT` 본문: `km`, `kakao_km`, `minutes`, `kcal`, `note` (출발·도착·고도 자료는 고치지 않음)

#### 관리자 AI 에게 시키기 (2026-12-07)

사람이 칸을 하나씩 고치는 대신 "우비랑 보조배터리 준비물에 추가해 줘", "준비물 분류 정리해 줘", "용두암 설명 다듬어 줘" 처럼 말로 시킵니다.
**AI 는 바꿀 것을 제안만 하고, 관리자가 미리보기에서 고른 것만 반영합니다.** (AI 가 잘못 알아듣고 지우거나 덮어쓰는 것을 막으려고)

- 맡기는 것: 준비물은 추가·고치기·지우기 모두. 쉼터는 **글만 고치기**(`kind`·`detour`·`stay_min`·`description`·`rider_tip`).
  쉼터 추가·지우기, 이름·좌표·사진은 AI 에게 맡기지 않습니다 (좌표·사진 출처를 지어낼 수 있어서).
- `POST /bike/admin/ai/plan` 요청 `{ "message": "..." }` (1~500자) → 
  ```json
  { "reply": "우비를 넣었어요. 보조배터리는 이미 있어요.", "summary": "우비와 보조배터리를 추가하고 ...",
    "changes": [ { "op": "add" | "update" | "delete", "table": "packing" | "spots", "id": 31,
                   "before": { ... } | null, "after": { ... } | null, "reason": "..." } ],
    "skipped": ["없는 쉼터 S999 는 뺐어요"], "model": "gemini-..." }
  ```
  - **이어 말하기** (일정 짜기 대화와 같은 방식): 미리보기를 본 뒤 "우비 이유는 더 짧게", "보조배터리도 넣어 줘" 처럼 더 말하면 AI 가 초안을 고쳐 다시 줍니다.
    요청에 `history`(앞 대화 `[{ "role": "user" | "ai", "text": "..." }]`, 최근 8개까지 씀, 최대 20개)와
    `draft`(지금 미리보기의 `changes` 그대로, 최대 50개)를 함께 보냅니다. 처음 물을 때는 둘 다 비움.
    응답은 **새 초안 전체**입니다. 서버가 초안을 지키고 AI 에게는 고칠 것·뺄 것(초안 번호)만 받아 합친 뒤, 처음과 똑같이 다시 검사합니다.
    (AI 에게 초안 전체를 다시 쓰게 했더니 말하지 않은 항목을 빠뜨려서) 확정(적용) 전까지 DB 는 그대로.
  - 응답에 `reply`(AI 가 관리자에게 하는 한두 문장 답)가 붙습니다. 화면은 대화 기록에 이 말을 쌓습니다.
  - AI 에게는 준비물 전부와, 대화·초안에 나온 쉼터만(최대 15곳) 보냅니다 (쉼터 231곳을 다 보내면 토큰이 많이 들어서).
  - 서버가 AI 답을 하나씩 검사합니다: 없는 id·맡기지 않은 칸·틀린 값(길이·범위)·쉼터 추가/지우기는 빼고 `skipped` 에 까닭을 적습니다.
  - 새 준비물의 `id` 는 서버가 정합니다(지금 가장 큰 번호 다음부터).
  - AI 키가 없거나 AI 가 답하지 못하면 `503`, 사용량 한도면 `429` (`detail` 에 까닭).
- `POST /bike/admin/ai/apply` 요청 `{ "changes": [ { "op", "table", "id", "after" } ] }` (최대 50개) → `{ "applied": 3, "skipped": ["..."] }`
  - 화면이 보낸 값을 믿지 않고 **다시 같은 검사**를 한 뒤 반영합니다 (미리보기 사이에 지워졌거나 번호가 겹치면 건너뜀).
- AI 사용량은 방문자와 **따로** 셉니다: IP 가 아니라 "관리자" 칸 하나로 1분 10번 · 하루 100번 (`plan` 만. `apply` 는 AI 를 부르지 않음).
  사이트 전체 하루 3000번에는 함께 들어갑니다. (2026-12-07: 관리자가 사이트를 둘러보며 AI 를 쓰면 같은 IP 한도에 걸려 관리까지 막혀서)

### AI 사용량 제한 (`/bike/ask` · `/bike/plan` · `/bike/segments/{id}/recommend`)

AI 를 부르기 직전에 DB(`supabase/migrations/005_ai_usage.sql` 의 `ai_take`)에서 횟수를 셉니다. 웹의 `bike/api/_limit.py` 와 같은 한도·같은 DB 칸이라 두 서버를 합쳐 셉니다.

| 한도 | 값 |
|---|---|
| 한 사람(IP)당 1분 | 10번 |
| 한 사람(IP)당 하루(한국 시각) | 300번 |
| 사이트 전체 하루 | 3000번 |

(2026-12-07 사용자: 같은 IP 하루 30번에 걸려 "자동 답변" 이 자주 떠서 올림. 실제 상한은 Gemini 무료 할당량)

- 한도에 걸려도 **상태 코드는 200** 이고 자동 답변(`source: "local"`)을 줍니다. 대신 `notice` 에 까닭이 옵니다(예: `"오늘 AI 를 쓸 수 있는 횟수를 다 썼어요. 내일 다시 이용해 주세요."`). 화면은 `notice` 가 있으면 그 글을 보여 줍니다.
- `notice` 는 세 주소의 응답 모두에 있고, 한도에 걸리지 않았으면 `null` 입니다.
- DB 가 답하지 않으면 AI 를 막고 `notice` 로 알립니다. AI 키가 없거나 요청이 잘못됐으면(422) 세지 않습니다.
- IP 는 그대로 저장하지 않고 비밀 키를 섞은 해시로만 저장합니다.

### GET /status

배포한 뒤 문제가 생기면 가장 먼저 여는 주소입니다. 키 값은 나오지 않고 "있다/없다"만 나옵니다.

```json
{ "database": "ok", "spots": 68, "ai": "ai", "login": "on", "photos": 55 }
```

- `database`: `ok` 또는 `error`(DB 주소·키가 틀렸거나 테이블이 없음). `error` 면 `spots` 는 `null`.
- `spots`: 관광지 수. `0` 이면 데이터를 아직 넣지 않은 것.
- `ai`: `ai`(AI 키가 있어 AI 로 일정을 짬) 또는 `rule`(키가 없어 규칙으로만 짬).
- `login`: `on` 또는 `off`(Supabase 설정이 비어 있음).
- `photos`: 서버에 들어 있는 사진 수.

### GET /meta

```json
{
  "themes": ["바다", "오름", "숲", "폭포", "박물관", "체험", "카페", "시장", "역사", "아이와", "사진", "드라이브"],
  "areas": ["제주시", "서귀포시", "동부", "서부"],
  "categories": ["관광지", "문화시설", "축제", "레포츠", "쇼핑", "음식점"]
}
```

### GET /spots

쿼리(모두 선택):

| 이름 | 예 | 뜻 |
|---|---|---|
| `q` | `폭포` | 이름·한 줄 소개에서 찾기 |
| `theme` | `바다` | 테마 태그 하나 |
| `area` | `동부` | 지역 |
| `category` | `관광지` | 분류 |
| `indoor` | `true` / `false` | 실내 / 실외 |
| `limit` | `20` | 한 번에 받을 개수(1~50, 기본 20) |
| `cursor` | | 앞 응답의 `next_cursor` ("더 보기" 때 그대로 보냄) |

응답:

```json
{ "items": [ Spot, ... ], "total": 42, "next_cursor": "WzIwXQ" }
```

- 2026-12-07: 쪽 번호(`page`·`size`) → 커서 방식으로 바꿨습니다 (위 "커서 방식으로 나눠 받기" 와 같은 약속, 순서는 `id`).
  이때까지 이 주소를 부르는 화면은 없었습니다 (web 은 sample-spots.json, 앱은 `/bike/...` 만 씀).
- 찾기 조건과 커서를 함께 씁니다. "더 보기" 때는 처음과 같은 조건에 `cursor` 만 더합니다. `total` 은 조건에 맞는 전체 수.
- `theme`·`area`·`category` 는 `GET /meta` 의 선택지 가운데 하나여야 합니다 (아니면 `422`). `q` 는 1~30자.
- `next_cursor` 가 `null` 이면 마지막 쪽. 커서 모양이 틀리면 `400`.

### GET /weather

```json
{
  "rainy_today": true,
  "message": "오늘 제주는 비 소식이 있어요. 실내 코스를 추천해요.",
  "areas": [
    {
      "area": "제주시",
      "days": [
        { "date": "2026-12-01", "label": "비", "icon": "rain", "temp_min": 8.1, "temp_max": 12.4, "rain_prob": 80 }
      ]
    },
    { "area": "서귀포시", "days": [ ... ] }
  ]
}
```

- `icon`: `sun` · `cloud` · `rain` · `snow` · `fog`
- `days` 는 오늘부터 4일. 날씨 서비스가 응답하지 않으면 `503`.

### POST /agent/plan

요청:

```json
{ "message": "부모님과 2박 3일, 많이 걷지 않는 코스", "days": 2, "companions": "부모님", "start_date": "2026-12-01" }
```

- `message` 필수(1~500자). `days` 1~3(기본 2). `companions`, `start_date` 는 선택.

응답:

```json
{
  "mode": "ai",
  "answer": "짧은 설명 글",
  "itinerary": [ ... Itinerary ... ],
  "sources": [ Spot, ... ]
}
```

- `mode`: `ai`(AI 가 짠 일정) 또는 `rule`(AI 를 쓸 수 없을 때 규칙으로 짠 일정). 화면은 `rule` 일 때 "간단 추천" 표시를 붙입니다.
- `sources` 는 일정에 나온 관광지입니다. 일정의 `spot_id` 는 항상 `sources` 안에 있습니다.
- 하루 안의 항목은 오전 → 점심 → 오후 → 저녁 순으로 옵니다.
- 글에서 말한 관광지는 먼저 넣습니다(규칙 방식은 하루 3곳까지). 다 넣지 못하면 `answer` 에 넣지 못한 곳을 적어 줍니다.

### GET /me

```json
{ "id": "사용자 UUID", "email": "user@example.com" }
```

### 찜

- `GET /me/favorites` → `[ Spot, ... ]` (최근에 찜한 순)
- `POST /me/favorites` 요청 `{ "spot_id": 12 }` → `201` `{ "spot_id": 12 }` (이미 찜했어도 201, 없는 관광지면 404)
- `DELETE /me/favorites/12` → `204` (본문 없음)

### 저장한 일정

- `GET /me/trips` → `[ { "id": 3, "title": "부모님과 제주", "itinerary": [ ... ], "created_at": "2026-12-01T03:00:00+00:00" } ]`
- `POST /me/trips` 요청 `{ "title": "부모님과 제주", "itinerary": [ ... ] }` → `201` 저장된 일정
- `DELETE /me/trips/3` → `204` (내 일정이 아니면 404)
