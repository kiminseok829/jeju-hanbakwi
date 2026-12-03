/// 서비스 이름과 화면 문구. 웹(bike/index.html, bike/data.js)과 같은 글을 씁니다. 바꿀 때 여기만 고치면 됩니다.
class Brand {
  static const String name = '제주 자전거 한 바퀴';
  static const String footer = '학습용 화면 구성 예시 · 거리와 높이는 대략적인 값이니 출발 전 실제 길과 날씨를 확인하세요.';

  /// 첫 화면 슬라이드 4장 (웹 data.js 의 SLIDES 와 같은 글). 2026-12-02 사용자와 함께 고름.
  /// sky: 하늘 그라데이션 위→아래. art: 위쪽을 채우는 그림(widgets/slide_art.dart). go: 누르면 갈 곳.
  static const slides = [
    (
      title: '바다를 끼고 달리는 234km',
      sub: '제주 환상자전거길 · 인증센터 10곳',
      sky: [0xFFFFB35C, 0xFFF26B1D, 0xFF8A3F5C],
      art: 'map',
      go: 'course',
    ),
    (
      title: '3박 4일이면, AI가 이렇게 나눠요',
      sub: '며칠 갈지만 고르면 날마다 멈출 곳과 한마디까지 · AI로 일정 짜기 →',
      sky: [0xFFFFD29A, 0xFFF58A4B, 0xFF5A4A7A],
      art: 'plan',
      go: 'plan4',
    ),
    (
      title: '바람이 일정을 바꿔요',
      sub: '출발 전 바람 방향 확인 · 맞바람 부는 날은 일정에 여유를',
      sky: [0xFF9FD8E8, 0xFF4FA9C4, 0xFF2D6E7E],
      art: 'wind',
      go: 'plan3',
    ),
    (
      title: '귤 하나가 힘이 되는 순간',
      sub: '껍질만 까면 되는 천연 에너지젤 · 수분과 당을 한 번에, 길가 무인 판매대에서도 사요',
      sky: [0xFFFFE08A, 0xFFFFB33C, 0xFFE56A1A],
      art: 'tangerine',
      go: 'packing',
    ),
  ];

  /// 코스 안내도 출처 (제주특별자치도 공식 안내도, 위쪽 제목 줄만 잘라 냄)
  static const String courseMapCredit = '코스 안내도: 제주특별자치도';

  // ---- AI (웹 bike/ask.js · bike/plan.js 와 같은 예시) ----
  static const String askHint = "무엇이든 물어보세요 — '얼마나 힘들어?'";
  static const askExamples = [
    '얼마나 힘들어?',
    '쉬어 가기 좋은 해변 추천해줘',
    '가장 힘든 구간은 어디야?',
    '귤 말고 뭘 챙겨야 해?',
    '3일이면 하루에 몇 km 달려?',
    '성산 근처에서 자고 싶어',
  ];
  static const String aiPlanButton = 'AI로 일정 짜기';
  static const String planTitle = 'AI 일주 일정 만들기';
  static const String planBody = 'AI 가 하루에 어디까지 갈지 짜고 날마다 한마디를 붙여 줘요. 마음에 안 들면 대화로 고쳐 보세요.';
  static const planSuggestions = ['둘째 날 좀 짧게 해줘', '하루 더 늘려줘', '오르막 있는 날은 일찍 끝내고 싶어', '처음부터 다시 짜 줘'];
  static const otherSuggestions = ['하루 만에 다 돌고 싶어', '일주일 동안 천천히 돌래', '하루 40km 이하로', '처음부터 다시 짜 줘'];
  static const String planFineNote = '쉼터·포구에서 하루를 마치는 세밀한 조절은 아직 웹에서만 돼요.';

  static const String daysSmall = '나만의 일주 일정 만들기';
  static const String daysTitle = '며칠 동안 달려 볼까요?';
  static const String packingTitle = '옷은 챙겼는데, 귤은요?';
  static const String profileTitle = '한눈에 보는 오르막';
  static const String profileNote = '카카오맵 자전거 길찾기 고도 자료 기준';
  static const String courseTitle = '구간별 코스 이야기';
  static const String courseNote = '용두암에서 서쪽으로 도는 순서';
  static const String spotsTitle = '달리다 쉬어 가기 좋은 곳';
  static const String spotsSource = '39곳은 한국관광공사 관광정보(TourAPI)에서, 20곳은 샘플 관광지에서 골랐습니다. 라이더 한마디·쉬어 가는 시간은 예시로 적은 값입니다.';
  static const String spotsPickNote = '특정 가게를 밀어 주지 않도록 랜드마크는 매번 무작위로 뽑고, AI 는 들를 이유와 둘러볼 순서만 정해요. 카페는 맨 뒤에 둬요.';
  static const String stayTitle = '인증센터 근처에서 묵기';
  static const String stayBody = '인증센터마다 가장 가까운 숙소가 몇 m 에 있는지 보여 드려요. Trip.com 을 누르면 그 인증센터에서 가까운 순서로 숙소가 나와요.';
  // 해시태그 대신, 하루를 마칠 곳을 고를 때 실제로 도움이 되는 기준 (2026-12-03 사용자 경험)
  static const String stayTipTitle = '하루 끝은 인증센터 1km 안에서';
  static const String stayTipBody = '지친 몸으로 숙소까지 몇 km 더 달리는 게 가장 힘들어요. 다음 날엔 그만큼 길로 되돌아와야 하고요.';
  static const String stayAsk = '숙소 목록은 한국관광공사 관광정보(TourAPI)에 등록된 곳만이라 실제보다 적을 수 있어요. 자전거를 맡길 수 있는지는 예약 전에 숙소에 꼭 물어보세요.';
}
