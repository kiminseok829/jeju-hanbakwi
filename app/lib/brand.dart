/// 서비스 이름과 화면 문구. 웹(bike/index.html, bike/data.js)과 같은 글을 씁니다. 바꿀 때 여기만 고치면 됩니다.
class Brand {
  static const String name = '제주 자전거 한 바퀴';
  static const String footer = '학습용 화면 구성 예시 · 거리와 높이는 대략적인 값이니 출발 전 실제 길과 날씨를 확인하세요.';

  /// 첫 화면 슬라이드 (웹 data.js 의 SLIDES). 색은 하늘 그라데이션 위→아래.
  static const slides = [
    (title: '바다를 끼고 달리는 234km', sub: '제주 환상자전거길 · 인증센터 10곳', sky: [0xFFFFB35C, 0xFFF26B1D, 0xFF8A3F5C]),
    (title: '애월 해안도로, 노을 속으로', sub: '용두암 → 다락쉼터 · 고도 24m 이하 평지', sky: [0xFFFFD29A, 0xFFF58A4B, 0xFF5A4A7A]),
    (title: '송악산 → 법환, 165m까지 오르는 길', sub: '송악산 → 법환바당 · 일주에서 가장 높고 긴 오르막', sky: [0xFF9FD8E8, 0xFF4FA9C4, 0xFF2D6E7E]),
    (title: '귤 하나가 힘이 되는 순간', sub: '옷 말고, 이런 것도 챙기세요', sky: [0xFFFFE08A, 0xFFFFB33C, 0xFFE56A1A]),
  ];

  static const String daysSmall = '나만의 일주 일정 만들기';
  static const String daysTitle = '며칠 동안 달려 볼까요?';
  static const String packingTitle = '옷은 챙겼는데, 귤은요?';
  static const String profileTitle = '한눈에 보는 오르막';
  static const String profileNote = '카카오맵 자전거 길찾기 고도 자료 기준';
  static const String courseTitle = '구간별 코스 이야기';
  static const String courseNote = '용두암에서 서쪽으로 도는 순서';
  static const String spotsTitle = '달리다 쉬어 가기 좋은 곳';
  static const String spotsSource =
      '39곳은 한국관광공사 관광정보(TourAPI)에서, 20곳은 샘플 관광지에서 골랐습니다. 라이더 한마디·쉬어 가는 시간은 예시로 적은 값입니다.';
  static const String stayTitle = '인증센터 근처에서 묵기';
  static const String stayBody =
      '10곳의 인증센터를 기준으로 숙소를 찾아요. Trip.com 을 누르면 그 인증센터에서 가까운 순서로 숙소가 나오니 날짜만 고르세요.';
  static const String stayAsk = '자전거를 맡길 수 있는지는 예약 전에 숙소에 꼭 물어보세요.';
}
