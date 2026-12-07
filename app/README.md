# 제주 자전거 한 바퀴 — 앱 (Flutter)

제주 환상자전거길(234km, 인증센터 10곳)을 자전거로 도는 사람을 위한 앱입니다.
웹 페이지 `bike/` 의 내용(홈 · 준비물 · 코스·경사 · 쉼터 · 숙소)을 앱 화면으로 옮겼습니다.
앱의 틀(테마, 서버 문, 상태 화면, 컨트롤러 나누기)은 main 브랜치의 샘플 앱을 따랐습니다.

## 실행 방법

```bash
cd app
flutter pub get
copy env.example.json env.json      # Git Bash 는 cp. 처음 한 번만
flutter emulators                                            # 에뮬레이터 이름 보기
flutter emulators --launch Medium_Phone_API_37.0             # 에뮬레이터 켜기 (1~2분)
flutter devices                                              # emulator-5554 가 보이면 준비 끝
flutter run -d emulator-5554 --dart-define-from-file=env.json   # 안드로이드 에뮬레이터
flutter run -d chrome --dart-define-from-file=env.json          # 크롬
```

실행 중 터미널에서 `r` 은 바로 다시 그리기(hot reload), `R` 은 처음부터 다시, `q` 는 끝내기입니다.

**더 쉽게: `app\dev.cmd` 더블클릭** — 에뮬레이터가 꺼져 있으면 켜고, 앱을 띄운 뒤 `lib/` 의 `.dart` 파일을 저장할 때마다 자동으로 `R`(앱 다시 시작)을 눌러 줍니다. 그 창에서도 `r` · `q` 는 그대로 쓸 수 있어요. (새 패키지를 넣었을 때는 창을 닫고 다시 실행하세요.)

처음 안드로이드로 빌드할 때 필요한 것:
- Gradle 9.5.0 (Android Studio 에 들어 있는 JDK 25 를 쓰려면 9.1 이상이어야 합니다)
- Android NDK 28.2.13676358 — 없으면 빌드가 멈춥니다. `%LOCALAPPDATA%\Android\Sdk\cmdline-tools\latest\bin\android.exe sdk install ndk/28.2.13676358`

## 설정 값 (`env.json`)

- `API_URL`: 서버(FastAPI) 주소. 안드로이드 에뮬레이터에서는 `http://10.0.2.2:8000`, 크롬에서는 `http://localhost:8000`.
  내 PC 에서 서버를 켜지 않았다면 배포한 서버 주소(`https://jeju-hanbakwi-api-psi.vercel.app`)를 적어도 됩니다.

## 검사 명령

```bash
flutter analyze   # 정적 분석
flutter test      # 단위·위젯 테스트
```

## 폴더 안내 (`lib/`)

화면은 "그리기"만, 계산은 순수 함수(`bike_format.dart`), 상태와 불러오기는 컨트롤러가 맡습니다.

| 폴더·파일 | 하는 일 |
|---|---|
| `main.dart`, `app.dart` | 앱 시작점과 기본 틀. `app_scope.dart` 는 화면 어디서든 서버·자료·준비물 체크·책갈피 이동·AI 질문을 꺼내 쓰는 통로 |
| `screens/bike_page.dart` | 다섯 장짜리 책. 장마다 위아래로 읽고 옆으로 밀면 다음 장, 아래 책갈피로 바로 펼침. AI 버튼은 어느 장에서나 떠 있음 |
| `screens/plan_screen.dart` | AI 일주 일정 만들기 (웹 plan.html 과 같은 순서: 조건 → AI 대화 → 미리보기 → 이 일정으로 도전!) |
| `screens/trip_screen.dart` | "이 일정으로 도전!" 전체 루트 한 장(섬 지도 · 날짜별 상자). 💾 이미지 · PDF · GPX 를 앱에서 바로 만들어 폰 공유창으로 (`trip_export.dart` 가 GPX·PDF·파일 이름, `file_share.dart` 가 공유창) |
| `screens/admin_screen.dart` | 관리자 (웹 admin.html 과 같음: 로그인 → AI 에게 시키기 · 탭 · 찾기 · 목록 · 추가·고치기·지우기). 첫 화면 맨 아래 "🔒 관리자" 로 들어감. 계산은 `admin_format.dart`, 상태는 `controllers/admin_controller.dart`, 막는 일은 서버 |
| `sections/` | 장 다섯 개의 내용: 홈(AI 검색창 · AI로 일정 짜기) · 준비물 · 코스·경사 · 쉼터 · 숙소 |
| `controllers/` | `bike_controller`(서버 자료 다섯 가지를 한 번에 불러와 탭들이 함께 씀), `packing_controller`(체크·거르기), `ask_controller`(AI 질문), `plan_controller`(AI 일정 대화), `spot_pick_controller`(쉼터 장의 무작위 랜드마크·AI 추천) |
| `widgets/` | 책갈피 막대·리본(`bookmark`), 준비물 그림(`packing_art`, 그림 파일은 `assets/packing/`), AI 딱지·검색창·떠 있는 버튼(`ai_bits`), AI 답 창(`ai_ask_sheet`), 고도 그래프(`elevation_chart`), 쉼터 카드, 바깥 링크 열기, 구역 제목·숫자 상자, 상태 화면 |
| `models/bike.dart` | 서버 응답 모양(요약 · 인증센터 · 구간 · 쉼터 · 준비물) |
| `api/api_client.dart` | 서버와 통하는 **유일한 문**. 화면과 컨트롤러는 http 를 직접 부르지 않음 |
| `bike_format.dart` | 화면 글(시간·거리·가장 가파른 곳)과 바깥 주소(카카오맵·Trip.com), 경사 나누기. 웹 `bike/app.js` 와 같은 글이 나오게 맞춤 |
| `config.dart`, `brand.dart`, `theme.dart` | 서버 주소 읽기 / 서비스 이름·문구·슬라이드 / 색·모서리 |

## 이걸 바꾸려면 어디를 고치나

| 바꾸고 싶은 것 | 고칠 곳 |
|---|---|
| 서비스 이름, 슬라이드, 구역 제목·안내 문구 | `lib/brand.dart` |
| 색(브랜드 색, 난이도 색), 모서리 | `lib/theme.dart` (`AppColors`, `AppRadius`) |
| 책갈피(이름·아이콘·순서) | `lib/widgets/bookmark.dart` 의 `bookmarks`, `lib/app_scope.dart` 의 `Sections`, `lib/screens/bike_page.dart` 의 장 순서 (셋을 같게) |
| 쉼터·구간·준비물 내용 | 앱이 아니라 DB(`supabase/seed_bike.sql`) — 앱은 서버가 주는 대로 보여 줍니다 |
| 새 서버 주소 쓰기 | ① `docs/api.md` ② `lib/models/` ③ `lib/api/api_client.dart` ④ 컨트롤러 ⑤ `test/api_client_test.dart` |

## 아직 옮기지 않은 것

웹의 기능은 모두 옮겼습니다 (AI 질문 · AI 일정 · 루트 한 장 저장 · 오늘 날씨 · 구간 바람 지도 · 관리자). 다만 화면 모양은 폰에 맞게 다를 수 있어요. 옮긴 순서와 확인 내용은 `docs/CHECKLIST.md` 의 "앱(app/): 자전거 일주 웹(bike/)을 앱 화면으로 옮기기" 표에 있습니다.
