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
| GET | `/bike/spots` | - | 쉬어 가기 좋은 곳 목록 (구간·분류로 거르기) |
| GET | `/bike/spots/{id}` | - | 쉬어 가기 좋은 곳 한 곳 (없으면 404) |
| GET | `/bike/packing` | - | 준비물 목록 |

## 자전거 일주 (my-jeju 주제)

제주 환상자전거길(234km, 인증센터 10곳)을 자전거로 도는 사람을 위한 자료입니다. 화면은 `bike/` 의 정적 페이지가 같은 내용을 가지고 있고, 이 주소들은 그 자료를 DB 에 넣어 서버에서 주는 것입니다.

- 자료 출처: 인증센터 위치는 카카오맵 검색, 구간 거리는 공식 코스 안내도, 시간·고도는 카카오맵 자전거 길찾기, 쉬어 가기 좋은 곳 20곳은 **샘플 데이터**(공공데이터에 알맞은 자료가 없어 만든 것 — `docs/CHECKLIST.md`)
- 테이블: `supabase/migrations/003_bike.sql`, 데이터: `supabase/seed_bike.sql`
- 구간 번호(`id`)는 1~10, 인증센터 번호(`id`)는 1~10 입니다. 구간 1 = 인증센터 1(용두암) → 2(다락쉼터), 구간 10 = 인증센터 10(함덕) → 1(용두암)

### Checkpoint (인증센터)

```json
{ "id": 1, "name": "용두암", "area": "용두암", "lat": 33.5152, "lng": 126.5111,
  "tags": ["호텔", "맛집", "저렴함"], "stay_note": "출발·도착점. 공항과 가깝고 ..." }
```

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
- `featured`: 구간 대표 쉼터(구간마다 한 곳). 화면은 이 곳을 크게 보여 주고 나머지는 "더보기" 로 펼칩니다.
- `image_credit` 은 사진 아래에 반드시 보여 줍니다(위키미디어 공용 공개 라이선스).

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

### GET /bike/spots

| 인자 | 기본값 | 설명 |
|---|---|---|
| `segment` | 없음 | 구간 번호(1~10)로 거르기 |
| `kind` | 없음 | 분류로 거르기 (예: `해변`) |

응답: `{ "items": [BikeSpot, ...], "total": 20 }`

### GET /bike/packing

| 인자 | 기본값 | 설명 |
|---|---|---|
| `surprise` | 없음 | `true` 면 "의외로 놓치기 쉬운 것" 만 |

응답: `{ "items": [PackingItem, ...], "total": 20 }`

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
| `page` | `1` | 쪽 번호(1부터) |
| `size` | `20` | 한 쪽 개수(1~50, 기본 20) |

응답:

```json
{ "items": [ Spot, ... ], "total": 42, "page": 1, "size": 20 }
```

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
