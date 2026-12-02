// 화면에 보여 줄 글과 주소를 만드는 순수 함수들. 화면 없이 test/bike_format_test.dart 에서 시험합니다.
// 문구는 웹(bike/app.js)과 같게 맞췄습니다. 둘을 고치면 함께 맞춥니다.

import 'models/bike.dart';

/// 234.0 → "234", 12.5 → "12.5". (거리에 ".0" 이 붙으면 읽기 불편해서)
String kmText(double km) => km == km.roundToDouble() ? '${km.round()}' : km.toStringAsFixed(1);

/// 80 → "1시간 20분", 45 → "45분", 120 → "2시간".
String durationText(int minutes) {
  final h = minutes ~/ 60, m = minutes % 60;
  if (h == 0) return '$m분';
  if (m == 0) return '$h시간';
  return '$h시간 $m분';
}

/// 1234 → "1,234". (intl 패키지 없이 쓰려고 직접 만듭니다)
String withComma(int n) => n.toString().replaceAllMapped(RegExp(r'\B(?=(\d{3})+(?!\d))'), (_) => ',');

/// 3 → "2박 3일", 1 → "당일 일주".
String tripName(int days) => days <= 1 ? '당일 일주' : '${days - 1}박 $days일';

/// "며칠 동안 달려 볼까요?" 의 결과 문장. 하루 거리로 어떤 느낌인지 알려 줍니다.
String dayPlanText(double totalKm, int days) {
  final perDay = (totalKm / days).round();
  final feel = perDay >= 100
      ? '자전거에 익숙한 사람에게 맞아요.'
      : perDay >= 70
          ? '하루 5~6시간, 보통 속도예요.'
          : '사진 찍고 쉬어 가며 여유 있게.';
  return '하루 평균 약 ${perDay}km — $feel';
}

/// 가장 가파른 곳을 한 줄로. 서버가 null 을 주면 "뚜렷한 오르막 없음".
String steepText(Steepest? s) {
  if (s == null) return '뚜렷한 오르막 없음';
  return '${s.fromKm.toStringAsFixed(0)}~${s.toKm.toStringAsFixed(0)}km 지점 +${s.rise}m (평균 ${s.grade.toStringAsFixed(1)}%)';
}

/// 앞에서부터 [count] 개 구간을 달렸을 때의 누적 거리(공식 코스 기준).
double cumulativeKm(List<Segment> segments, int count) =>
    segments.take(count).fold(0.0, (sum, s) => sum + s.km);

/// 숙소 카드 위의 한 줄. 첫 인증센터는 출발·도착점이라 따로 적습니다.
/// [index] 는 인증센터 순서(0부터). index 번째 인증센터는 (index-1) 번째 구간의 도착점입니다.
String stayDayText(List<Segment> segments, int index) {
  final total = kmText(cumulativeKm(segments, segments.length));
  if (index == 0) return '출발·도착 · 0 / ${total}km';
  if (index - 1 >= segments.length) return '';
  return '${segments[index - 1].name} · 누적 ${kmText(cumulativeKm(segments, index))}km';
}

/// 숙소 화면의 해시태그: "전체" + 인증센터 태그(처음 나온 순서, 겹치지 않게).
List<String> stayTags(List<Checkpoint> checkpoints) => ['전체', ...{for (final c in checkpoints) ...c.tags}];

/// 고른 태그에 맞는 인증센터만. 각 항목은 (원래 순서, 인증센터) 짝입니다.
List<(int, Checkpoint)> filterStays(List<Checkpoint> checkpoints, String tag) => [
      for (var i = 0; i < checkpoints.length; i++)
        if (tag == '전체' || checkpoints[i].tags.contains(tag)) (i, checkpoints[i]),
    ];

/// 준비물을 분류별로 묶습니다(서버가 준 순서 그대로). [onlySurprise] 면 "의외로" 만.
List<(String, String, List<PackingItem>)> packingGroups(List<PackingItem> items, {bool onlySurprise = false}) {
  final groups = <String, (String, List<PackingItem>)>{};
  for (final it in items) {
    if (onlySurprise && !it.surprise) continue;
    groups.putIfAbsent(it.category, () => (it.icon, <PackingItem>[])).$2.add(it);
  }
  return [for (final e in groups.entries) (e.key, e.value.$1, e.value.$2)];
}

/// 구간 대표 쉼터: 서버가 featured 로 표시한 곳, 없으면 길에서 처음 만나는 곳.
BikeSpot? featuredOf(List<BikeSpot> list) {
  for (final s in list) {
    if (s.featured) return s;
  }
  return list.isEmpty ? null : list.first;
}

// ── 바깥 주소 (카카오맵 · Trip.com) ─────────────────────────────

String _enc(String s) => Uri.encodeComponent(s);

/// 카카오맵 웹 자전거 길찾기(카카오맵 공식 링크 모양 /link/by/bicycle/이름,위도,경도/...).
/// 앱이 없는 폰이나 컴퓨터에서 엽니다.
String kakaoBikeWebUrl(Checkpoint from, Checkpoint to) =>
    'https://map.kakao.com/link/by/bicycle/${_enc('${from.name} 인증센터')},${from.lat},${from.lng}'
    '/${_enc('${to.name} 인증센터')},${to.lat},${to.lng}';

/// 카카오맵 앱 자전거 길찾기. 앱이 있으면 "안내 시작" 만 누르면 됩니다.
String kakaoBikeAppUrl(Checkpoint from, Checkpoint to) =>
    'kakaomap://route?sp=${from.lat},${from.lng}&ep=${to.lat},${to.lng}&by=BICYCLE';

/// 카카오맵에서 한 곳을 핀으로 보여 줍니다.
String kakaoPlaceUrl(BikeSpot s) => 'https://map.kakao.com/link/map/${_enc(s.name)},${s.lat},${s.lng}';

/// 인증센터 근처 숙소를 카카오맵에서 찾기.
String kakaoStayUrl(Checkpoint c) => 'https://map.kakao.com/?q=${_enc('${c.area} 숙소')}';

/// Trip.com 숙소 목록: 인증센터에서 가까운 순(listFilters 17~5)으로 나와 날짜만 고르면 됩니다. (웹과 같은 주소)
String tripComUrl(Checkpoint c) {
  final value = '13|0*13*${c.lat}|${c.lng}|${c.name}|0|1*1';
  return 'https://kr.trip.com/hotels/list?cityId=737&countryId=42'
      '&destName=${_enc(c.name)}&searchWord=${_enc(c.name)}&searchType=LM&searchValue=${_enc(value)}'
      '&listFilters=17~5*17*5&crn=1&adult=2&curr=KRW&locale=ko-KR';
}

// ── 고도 그래프 계산 ──────────────────────────────────────────

/// 경사도(%)가 이보다 크면 오르막, -이보다 작으면 내리막, 그 사이는 평지. (웹 bike/map.js 와 같은 값)
const double slopeGrade = 1.5;

enum Slope { up, down, flat }

/// 고도 칸 사이마다 오르막·내리막·평지를 정합니다. (웹 bike/map.js 의 slopeKinds 와 같은 방법)
/// 이웃 세 칸 평균으로 부드럽게 한 뒤 기울기를 봅니다 — 그래프를 눈으로 읽은 값이라 ±5m 흔들림을 줄이려고요.
List<Slope> slopeKinds(List<int> profile, double km) {
  final n = profile.length;
  if (n < 2) return const [];
  final smooth = <double>[];
  for (var i = 0; i < n; i++) {
    final w = profile.sublist(i > 0 ? i - 1 : 0, i + 2 < n ? i + 2 : n);
    smooth.add(w.reduce((a, b) => a + b) / w.length);
  }
  final stepM = ((km > 0 ? km : 1) * 1000) / (n - 1);
  final kinds = <Slope>[];
  for (var i = 1; i < n; i++) {
    final grade = (smooth[i] - smooth[i - 1]) / stepM * 100;
    kinds.add(grade > slopeGrade ? Slope.up : (grade < -slopeGrade ? Slope.down : Slope.flat));
  }
  return kinds;
}

/// 일주 전체 그래프에서 가로 위치(0~1)를 누르면 몇 번째 구간인지. 구간 폭은 거리(km)에 비례합니다.
int segmentIndexAt(List<Segment> segments, double fraction) {
  final total = cumulativeKm(segments, segments.length);
  if (segments.isEmpty || total <= 0) return 0;
  final km = fraction.clamp(0.0, 1.0) * total;
  var sum = 0.0;
  for (var i = 0; i < segments.length; i++) {
    sum += segments[i].km;
    if (km < sum) return i;
  }
  return segments.length - 1;
}
