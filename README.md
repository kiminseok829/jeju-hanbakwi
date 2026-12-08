# 자전거 탄 제주

제주 환상자전거길 **234km · 인증센터 10곳**을 자전거로 한 바퀴 도는 사람을 위한 일주 안내 서비스.
코스와 오르막을 미리 보고, 구간별 그날 바람을 확인하고, 쉬어 갈 곳과 묵을 곳을 찾고, **AI 와 대화하며 며칠짜리 일주 일정**을 짜서 지도 한 장(이미지 · PDF · GPX)으로 가져갑니다.
강사 샘플 「제주 한 바퀴」의 구조(화면 → 서버 → DB)를 그대로 따르면서, 주제를 **자전거 일주**로 바꿔 새로 만든 프로젝트입니다.

**바로 써 보기 → <https://jeju-hanbakwi-bike.vercel.app>**

## 목차

- [화면](#화면)
- [이런 걸 할 수 있어요](#이런-걸-할-수-있어요)
- [제출물 — 영상 · 포트폴리오 · 배포 주소](#제출물--영상--포트폴리오--배포-주소)
- [문서](#문서) · [브랜치](#브랜치) · [지키는 규칙](#지키는-규칙)
- [처음 실행하기](#처음-실행하기) · [VS Code 에서 작업하기](#vs-code-에서-작업하기)
- [서버 주소 한눈에](#서버-주소-한눈에-bike) · [데이터](#데이터) · [배포](#배포-vercel--supabase)
- [바꾸고 싶을 때 — 어디를 고치나](#바꾸고-싶을-때--어디를-고치나) · [쓰는 외부 서비스](#쓰는-외부-서비스-모두-무료-등급)

```
[bike/ 자전거 페이지 (HTML·JS)] ─┐                         ┌─ Supabase (PostgreSQL · 자전거 테이블 · AI 사용량)
[web/  Next.js → bike/ 를 그대로] ─┼─→ [api/  FastAPI /bike] ─┼─ Gemini (AI 질문 · 일정 · 구간 추천)
[app/  Flutter "자전거 탄 제주"]  ─┘                         ├─ 한국관광공사 TourAPI (쉼터 · 숙소)
                                                              └─ Open-Meteo (오늘 날씨)

[supabase/seed_bike.sql]  인증센터 10 · 구간 10 · 쉼터 231 · 준비물 20 → DB 에 넣기
```

| 폴더 | 내용 |
|---|---|
| `bike/` | **자전거 일주 페이지** (HTML · JS · CSS). 첫 화면 · 일정 만들기(`plan.html`) · 나의 루트(`trip.html`) · 구간 바람(`wind.html`) · 관리자(`admin.html`), Vercel 함수 `api/ask.py` · `api/plan.py` |
| `web/` | 웹 (Next.js) — `bike/` 페이지를 rewrites 로 받아 3000번 주소에서도 똑같이 보여 줌 |
| `app/` | 앱 (Flutter — 안드로이드 · 크롬) — `bike/` 의 내용을 다섯 장짜리 책 화면으로 옮김. 일정 · 전체 루트 지도(이미지 · PDF · GPX 저장) · 구간 바람 · 관리자 화면까지 웹과 같게 |
| `api/` | 서버 (FastAPI) — `/bike/...` 주소, AI 사용량 제한, 테스트 |
| `supabase/` | DB 테이블 정의(SQL)와 자전거 데이터(`seed_bike.sql`) |
| `docs/` | 문서 (아래 "문서" 표) |
| `dev/` | Docker 로 띄우는 로컬 연습용 DB |

## 화면

| 첫 화면 — AI 일정 예시 · 오늘 날씨 · AI 에게 묻기 |
|---|
| ![첫 화면](docs/screenshots/index.png) |

| AI 와 대화하며 일정 짜기 | 나의 일주 루트 (이미지 · PDF · GPX 저장) |
|---|---|
| ![일정 만들기](docs/screenshots/plan.png) | ![나의 루트](docs/screenshots/trip.png) |

## 이런 걸 할 수 있어요

| 화면 | 내용 |
|---|---|
| 첫 화면 슬라이드 | 제주 환상자전거길 코스 안내도 · AI 일정 예시 · 맞바람 애니메이션 · 귤 에너지젤, 오늘 제주 날씨 |
| 구간 바람 보기 | 지도에서 구간을 고르면(마우스를 올리면) 그날 바람 방향 · 세기 · 하늘 · 강수량 · 기온을 말풍선으로. 날씨대로 움직이는 배경(구름 · 비 · 바람 입자). 날씨가 나오는 곳은 모두 이 창으로 이어짐 |
| AI 에게 물어보기 | "얼마나 힘들어?" 같은 질문에 AI 가 답하고, 관련 항목을 화면에서 파란 테두리와 **"여기에요!"** 로 짚어 줌. 오른쪽 아래 AI 버튼은 늘 떠 있음 |
| AI 로 일정 짜기 | 며칠(당일 ~ 한 달) 달릴지 고르면 AI 가 날짜별로 나눠 줌. 말로 고치면("둘째 날은 짧게") 미리보기가 바로 바뀜. 하루는 기본적으로 인증센터에서 마치고, 원하면 쉼터 · 포구에서도 |
| 나의 일주 루트 | "이 일정으로 도전!" → 제주 전체 지도에 날짜별 색 루트를 그린 A4 가로 한 장. **이미지 · PDF · GPX** 로 저장 |
| 준비물 | "옷은 챙겼는데, 귤은요?" — 20가지 체크리스트, 움직이는 물건 그림 |
| 한눈에 보는 오르막 | 일주 전체 고도 그래프, 평지 · 언덕 · 오르막 구분, 가장 가파른 곳 표 (카카오맵 자전거 길찾기 고도 기준) |
| 구간별 코스 이야기 | 인증센터 사이 10개 구간 — 실제 자전거길 확대 지도, 위치 표시, 고도선, 카카오맵 길찾기 링크 |
| 달리다 쉬어 가기 좋은 곳 | 쉼터 231곳(구간마다 12 ~ 30곳). 구간마다 랜드마크 하나를 무작위로 보여 주고, AI 가 들를 이유와 둘러보기 순서를 추천 |
| 인증센터 근처에서 묵기 | TourAPI 숙소를 인증센터에서 가까운 순으로, 두 인증센터 사이 거리, Trip.com 숙소 찾기 링크 |
| 관리자 화면 | 바닥글 버튼 → `admin.html`. 로그인한 관리자가 쉼터 · 준비물 · 인증센터 · 구간을 찾고 · 더하고 · 고치고 · 지움. **AI 에게 말로 시키면** 바꿀 것을 미리보기로 보여 주고, 고른 것만 반영. 고친 내용은 바로 모든 화면에 |
| 앱 (안드로이드) | 위 기능을 앱 화면으로. 준비물 체크는 기기에 저장, 전체 루트는 폰 공유창으로 이미지 · PDF · GPX 저장 |

## 제출물 — 영상 · 포트폴리오 · 배포 주소

최종 프로젝트에서 내는 묶음입니다. 파일은 `portfolio/` 폴더에 넣습니다.

| 번호 | 무엇 | 어디 |
|---|---|---|
| 1 | 기능 구현 · 소개 영상 (1분 51초) | [portfolio/자전거_탄_제주_소개영상.mp4](portfolio/자전거_탄_제주_소개영상.mp4) — 웹 · 앱 실제 화면 |
| 2 | 포트폴리오 (PDF) | 준비 중 |
| 3 | Vercel 배포 주소와 QR 코드 | 웹 <https://jeju-hanbakwi-bike.vercel.app> · 서버 <https://jeju-hanbakwi-api-psi.vercel.app/docs> · QR [웹](portfolio/qr_bike_web.png) · [서버](portfolio/qr_bike_server.png) |
| 4 | 포트폴리오 pptx (발표 자료 33장) | [portfolio/자전거_탄_제주_포트폴리오.pptx](portfolio/자전거_탄_제주_포트폴리오.pptx) — 누르면 내려받기 |

## 문서

| 문서 | 내용 |
|---|---|
| [구조와 설계](docs/architecture.md) | 층 나누기, 쓰인 설계 패턴, 자료가 흐르는 길, 테스트 전략 |
| [API 명세](docs/api.md) | 서버 주소와 응답 모양 — `/bike/...` 주소 포함 (웹·앱이 함께 쓰는 약속) |
| [화면·디자인 기준](docs/design.md) | 디자인 토큰, 화면 구성 |
| [배포 안내](docs/deploy.md) | Supabase + Vercel 무료 등급에 올리는 순서 |
| [운영과 수정](docs/operations.md) | 올린 뒤 살펴보기, 데이터 바꾸기, "이걸 바꾸려면 어디를", 사고 대응 |
| [일차별 브랜치](docs/steps.md) | 수업 `step-1` ~ `step-6` 쓰는 방법 |
| [체크리스트](docs/CHECKLIST.md) | 자전거 페이지 · 서버 · 앱을 만들며 확인한 것과 배포 확인 결과 (2026-11-30 ~ 12-08) |
| [코드 분석 기록](docs/code-analysis-2026-11-20.md) | 고친 것, 보류·기각한 것과 이유 (강사 샘플 기준) |
| [사진 출처](docs/photo-credits.md) | 샘플 사진의 저작자와 라이선스 |
| [앱 안내](app/README.md) | 앱 실행 · `dev.cmd` · 폴더 안내 · 이걸 바꾸려면 어디를 |

## 브랜치

| 브랜치 | 내용 |
|---|---|
| `my-jeju` | **내 프로젝트 「자전거 탄 제주」** — Vercel 배포 브랜치 |
| `main` | 강사 샘플 「제주 한 바퀴」 완성본 (그대로 둠) |
| `step-1` ~ `step-6` | 강사 샘플의 일차별 상태 |

## 지키는 규칙

1. 화면(bike, web, app)은 DB · AI · 외부 API 를 직접 부르지 않고 **반드시 서버를 거칩니다.**
   - 앱은 `api/`(FastAPI)의 `/bike/...` 주소를, 자전거 페이지는 자기 서버 함수(`bike/api/`)와 `api/` 를 부릅니다.
2. **비밀 키는 `api/.env` 에만** 둡니다. `.env` 파일은 git 에 올라가지 않습니다. 배포에서는 Vercel 환경 변수에 둡니다.
3. **AI 사용량을 제한합니다.** 한 사람(IP)당 1분 10번 · 하루 300번, 사이트 전체 하루 3000번. 한도를 넘거나 AI 키가 없으면 **자동 답변**(규칙 계산)으로 대신 답하고 까닭을 알려 줍니다.
4. 외부 데이터는 미리 받아 **우리 기준으로 고쳐 DB 에** 둡니다. 사진에는 저작자와 라이선스를 꼭 함께 보여 줍니다.

## 처음 실행하기

준비물: Node.js 22 이상 · Python 3.12 이상 · Flutter 3.35 이상 · Supabase 프로젝트 (또는 Docker)
폴더는 `C:\work\jeju\jeju-hanbakwi` 처럼 **영문 경로**에 두고, `my-jeju` 브랜치로 바꿔 둡니다.

```bash
git checkout my-jeju
```

### 한 번에 켜고 끄기 (Windows)

`api\.env` 를 채워 두었다면, 저장소 맨 위 폴더에서 명령 하나로 전부 켜고 끕니다. (파일을 더블클릭해도 됩니다)

```bash
.\start.cmd    # 켜기  (PowerShell · cmd 모두)
.\stop.cmd     # 끄기
```

| 명령 | 하는 일 |
|---|---|
| `start.cmd` | 설치가 안 돼 있으면 처음 한 번 설치 → Docker Desktop 켜고 기다리기 → DB(54321) → 서버(8000) · 자전거 페이지(5500) · 웹(3000)을 창 하나씩 띄움 |
| `stop.cmd` | 그 창들과 8000 · 5500 · 3000 번을 쥔 프로그램을 끄고 DB 를 멈춤 (DB 자료는 남음) |

켠 뒤 10초쯤 지나 `http://localhost:5500` 을 엽니다. 앱은 따로 `app\dev.cmd` 로 켭니다.
아래 1 ~ 5번은 하나씩 직접 켜는 방법입니다.

### 1. DB 만들기

Supabase 대시보드 > SQL Editor 에 [`supabase/migrations/`](supabase/migrations) 의 SQL 파일을 **번호 순서대로**(001 → 005) 붙여 넣고 실행한 뒤, [`supabase/seed_bike.sql`](supabase/seed_bike.sql) 을 실행해 자전거 데이터를 넣습니다.

| 파일 | 하는 일 |
|---|---|
| `001_init.sql` · `002_image_credit.sql` | 강사 샘플의 기본 테이블 |
| `003_bike.sql` | 인증센터 · 구간 · 쉼터 · 준비물 테이블 |
| `004_bike_featured.sql` | 쉼터의 구간 대표 표시 |
| `005_ai_usage.sql` | AI 사용 횟수 세기와 한도 |
| `seed_bike.sql` | 인증센터 10 · 구간 10 · 쉼터 231 · 준비물 20 |

Supabase 없이 내 PC 에서 연습할 때는 Docker 로 띄웁니다. 001 ~ 004 와 `seed_bike.sql` 이 처음 켤 때 자동으로 들어갑니다.

```bash
docker compose -f dev/docker-compose.yml up -d
```

### 2. 서버 (api)

```bash
cd api
python -m venv .venv
.venv\Scripts\activate            # macOS·Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
copy .env.example .env            # 그다음 .env 를 열어 값을 채웁니다
uvicorn main:app --reload
```

`http://localhost:8000/docs` 에서 주소를 직접 눌러 볼 수 있습니다. 테스트는 `pytest`.

| `.env` 값 | 비워 두면 |
|---|---|
| `SUPABASE_URL` · `SUPABASE_SERVICE_ROLE_KEY` | DB 를 못 읽음 (로컬 Docker 는 `http://localhost:54321` · `local.dev.key`) |
| `GEMINI_API_KEY` · `BIKE_GEMINI_MODEL` | AI 대신 자동 답변으로 동작 |
| `TOUR_API_KEY` | 인증센터 근처 숙소 목록이 안 나옴 |
| `ALLOWED_ORIGINS` | 이 서버를 불러도 되는 화면 주소 (기본 `http://localhost:3000`) |
| `ADMIN_USERNAME` · `ADMIN_PASSWORD` | 관리자 로그인이 꺼짐 (503) |

### 3. 자전거 페이지 (bike)

```bash
python bike/server.py
```

`http://localhost:5500` — AI 키는 저장소의 `api/.env` 를 함께 읽습니다. 내 PC 서버가 꺼져 있으면 배포 서버의 자료를 받아 옵니다.
계산 테스트: `node --test bike/` (저장소 맨 위 폴더에서, 따로 설치할 것 없음)

### 4. 웹 (web)

**자전거 페이지(3번)를 먼저 켜 둡니다.** 웹은 그 페이지를 받아 보여 줍니다.

```bash
cd web
npm install
copy .env.example .env.local      # BIKE_URL 은 비워 두면 됩니다
npm run dev
```

`http://localhost:3000`

### 5. 앱 (app)

**서버(2번)를 먼저 켜 둡니다.** 내 PC 서버 없이 해 보려면 `env.json` 의 `API_URL` 에 배포 서버 주소 `https://jeju-hanbakwi-api-psi.vercel.app` 를 넣습니다.

```bash
cd app
flutter pub get
copy env.example.json env.json

# 크롬으로 (가장 빠름)
flutter run -d chrome --dart-define-from-file=env.json

# 에뮬레이터로 (에뮬레이터를 먼저 켜 둠)
flutter emulators                      # 만들어 둔 에뮬레이터 이름 보기
flutter emulators --launch <이름>      # 켜기
flutter devices                        # emulator-5554 같은 줄이 보이면 켜진 것
flutter run --dart-define-from-file=env.json
```

- **더 쉽게: `app\dev.cmd` 더블클릭** — 에뮬레이터를 켜고 앱을 띄운 뒤, `.dart` 파일을 저장할 때마다 앱을 자동으로 다시 그립니다.
- 안드로이드 빌드는 Gradle 9.5 · AGP 9.3.1 · Kotlin 2.4.20 · Java 17 로 맞춰 두었습니다(Android Studio 의 JDK 25 에서 빌드됨). 자세한 것은 [앱 안내](app/README.md).

## VS Code 에서 작업하기

1. VS Code 에서 **이 저장소 폴더 하나**를 엽니다. (`파일 > 폴더 열기`) 오른쪽 아래에 뜨는 "권장 확장 설치"를 누릅니다.
2. `Ctrl+Shift+P` → `Tasks: Run Task` 에서 고릅니다.

| 작업 | 하는 일 |
|---|---|
| 서버 + 웹 함께 실행 | 터미널 두 개에 서버(8000)와 웹(3000)을 띄움 |
| 검사: 서버 테스트 (pytest) | 고친 뒤 서버가 깨진 곳이 없는지 확인 |
| 검사: 웹 (lint · 타입 · 테스트) | 웹 확인 |

3. 로컬에서 확인하는 주소: 자전거 페이지 `http://localhost:5500` · 웹 `http://localhost:3000` · 서버 `http://localhost:8000/docs`

## 서버 주소 한눈에 (`/bike`)

| 주소 | 하는 일 |
|---|---|
| `GET /bike/summary` | 일주 전체 요약 (거리 · 시간 · 고도) |
| `GET /bike/checkpoints` | 인증센터 10곳 |
| `GET /bike/segments` · `/bike/segments/{id}` | 구간 10개와 고도 |
| `GET /bike/segments/{id}/recommend` | 구간의 무작위 랜드마크 + AI 가 들를 이유 · 순서 |
| `GET /bike/spots` · `/bike/spots/{id}` | 쉬어 가기 좋은 곳 |
| `GET /bike/stays` | 인증센터 근처 숙소 (TourAPI, 가까운 순) |
| `GET /bike/route` | 일주 자전거길 모양 (앱 지도도 웹과 같은 길로) |
| `GET /bike/wind` | 구간 · 날짜의 바람 · 하늘 · 강수량 · 낮 평균 기온 (Open-Meteo) |
| `GET /bike/packing` | 준비물 |
| `POST /bike/ask` | AI 질문 |
| `POST /bike/plan` | AI 일주 일정 (대화로 고치기, 쉼터 · 포구에서 하루 끝내기) |
| `POST /bike/admin/login` | 관리자 로그인 → 토큰 (12시간) |
| `/bike/admin/...` | 관리자 전용 — 쉼터 · 준비물 · 인증센터 · 구간 찾기 · 고치기, AI 에게 시키기(`ai/plan` → `ai/apply`) |

응답 모양은 [API 명세](docs/api.md)에 있습니다.

## 데이터

| 데이터 | 출처 · 만든 방법 |
|---|---|
| 인증센터 10곳 · 구간 10개 | 위치는 카카오맵 검색, 구간 거리는 제주 환상자전거길 공식 코스 안내도, 시간 · 고도는 카카오맵 자전거 길찾기 기준 |
| 쉼터 231곳 | 직접 고른 샘플 20곳 + 한국관광공사 TourAPI 211곳 |
| 숙소 | 한국관광공사 TourAPI 를 서버가 그때그때 받아 인증센터에서 가까운 순으로 |
| 준비물 20가지 | 직접 정리 |
| 구간 지도의 길 모양 · 랜드마크 | `bike/tools/make_route.py` — OpenStreetMap 의 "제주환상자전거길"(© OpenStreetMap 기여자, ODbL) + TourAPI 포구 · 오름 |

> 사진은 한국관광공사(공공누리 제1유형)와 위키미디어 공용의 공개 라이선스 사진이며, 사진마다 출처를 표시했습니다. 쉼터의 쉬는 시간과 라이더 한마디는 예시 값입니다.
> 데이터를 고쳤으면 `node supabase/make_seed_bike.js .` 로 `seed_bike.sql` 을 다시 만들고 DB 에 다시 넣습니다.

## 배포 (Vercel · Supabase)

| Vercel 프로젝트 | Root Directory | 주소 |
|---|---|---|
| `jeju-hanbakwi-bike` | `bike` | <https://jeju-hanbakwi-bike.vercel.app> |
| `jeju-hanbakwi-api` | `api` | <https://jeju-hanbakwi-api-psi.vercel.app> |

- 두 프로젝트 모두 Production Branch 는 **`my-jeju`** 입니다. 푸시하면 자동으로 다시 배포됩니다.
- 환경 변수(`GEMINI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `TOUR_API_KEY` 등)는 Vercel > Settings > Environment Variables 에 넣습니다.
- 자세한 순서는 [배포 안내](docs/deploy.md), 확인 결과는 [체크리스트](docs/CHECKLIST.md).

## 바꾸고 싶을 때 — 어디를 고치나

| 바꾸는 것 | 고치는 파일 |
|---|---|
| ① 데이터 (인증센터 · 구간 · 쉼터 · 준비물) | `bike/data.js` · `bike/spots.js` → `supabase/make_seed_bike.js` → `supabase/seed_bike.sql` |
| ② 브랜드 (이름 · 로고 · 색) | `bike/logo.svg` · `bike/style.css` · `app/lib/brand.dart` · `app/lib/theme.dart` |
| ③ AI 역할 | 질문 `bike/api/ask.py` · `api/services/bike_ask.py`, 일정 `bike/api/plan.py` · `api/services/bike_plan_ai.py`, 구간 추천 `api/services/bike_spots_ai.py` |
| ④ AI 사용량 한도 | `bike/api/_limit.py` · `api/services/ai_limit.py` (관리자는 따로 1분 10번 · 하루 100번) |
| ⑤ 관리자 계정 | `api/.env` 의 `ADMIN_USERNAME` · `ADMIN_PASSWORD` (배포는 Vercel 환경 변수) |

## 쓰는 외부 서비스 (모두 무료 등급)

한국관광공사 TourAPI(공공데이터포털) · Open-Meteo(날씨) · OpenStreetMap(구간 지도의 길 모양) · Google Gemini · Supabase · Vercel · 카카오맵(길찾기 링크) · Trip.com(숙소 찾기 링크) · 위키미디어 공용(사진)
