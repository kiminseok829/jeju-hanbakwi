# 첫 화면 슬라이드 그림

| 파일 | 슬라이드 | 만든 방법 |
|---|---|---|
| `../course-map.png` | 1 바다를 끼고 달리는 234km | 제주특별자치도 공식 코스 안내도 (위쪽 제목 줄만 잘라 냄). 출처를 그림 아래에 표시 |
| `plan-example.svg` | 2 3박 4일이면, AI가 이렇게 나눠요 | `node bike/tools/make_plan_example.js` 로 만든 그림 (실제 자전거길 좌표 + plan-core.js 나누기) |
| `wind.svg` | 3 바람이 일정을 바꿔요 | 직접 그린 그림 + 안의 CSS 애니메이션 |
| `tangerine.svg` | 4 귤 하나가 힘이 되는 순간 | 직접 그린 그림 + 안의 CSS 애니메이션 |

- 움직이는 그림은 "움직임 줄이기"(prefers-reduced-motion)를 켠 사람에게는 멈춰 있습니다.
- 앱은 SVG 를 바로 그리지 못해서 `app/assets/slide_*.png` 로 바꿔 넣었습니다(움직임을 끈 모습).
  앱의 귤 그림은 폰 비율에 맞게 폭을 좁히고 꼬리표를 안쪽으로 옮긴 판이고, 바람은 앱 코드(`widgets/slide_art.dart`)로 그립니다.
