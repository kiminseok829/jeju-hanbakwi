// 화면에 보여 줄 글과 주소를 만드는 순수 함수들. 화면 없이 test/bike_format_test.dart 에서 시험합니다.
// 문구는 웹(bike/app.js)과 같게 맞췄습니다. 둘을 고치면 함께 맞춥니다.

import 'dart:math';

import 'models/ai.dart';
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

/// 거리: 683 → "683m", 2190 → "2.2km".
String metersText(int m) => m >= 1000 ? '${(m / 1000).toStringAsFixed(1)}km' : '${m}m';

/// 숙소 카드의 한 줄: "1km 안 숙소 6곳 · 가장 가까운 191m" / "⚠ 1.5km 안 등록 숙소 없음 · 가장 가까운 2.2km".
/// TourAPI 에는 등록된 숙소만 있어 "없다" 고 단정하지 않고 "등록 숙소" 라고 씁니다.
String stayBadgeText(CheckpointStays s) {
  final nearest = s.nearestM == null ? '' : ' · 가장 가까운 ${metersText(s.nearestM!)}';
  if (s.scarce) return '⚠ 1.5km 안 등록 숙소 없음$nearest';
  return '1km 안 숙소 ${s.nearCount}곳$nearest';
}

/// 1.5km 안에 등록 숙소가 없는 인증센터 이름들 (인증센터 순서대로).
List<String> scarceStayNames(List<Checkpoint> checkpoints, Map<int, CheckpointStays> stays) =>
    [for (final c in checkpoints) if (stays[c.id]?.scarce ?? false) c.name];

/// 카카오맵에서 그 숙소 위치 열기.
String kakaoPointUrl(String name, double lat, double lng) => 'https://map.kakao.com/link/map/${_enc(name)},$lat,$lng';

/// 준비물을 분류별로 묶습니다(서버가 준 순서 그대로). [onlySurprise] 면 "의외로" 만.
List<(String, String, List<PackingItem>)> packingGroups(List<PackingItem> items, {bool onlySurprise = false}) {
  final groups = <String, (String, List<PackingItem>)>{};
  for (final it in items) {
    if (onlySurprise && !it.surprise) continue;
    groups.putIfAbsent(it.category, () => (it.icon, <PackingItem>[])).$2.add(it);
  }
  return [for (final e in groups.entries) (e.key, e.value.$1, e.value.$2)];
}

/// 가게: 분류가 카페이거나 이름에 가게 낱말이 든 곳. (서버 services/bike_spots_ai.py 의 is_shop 과 같게)
/// 가게는 랜드마크로 뽑지 않고 목록 맨 뒤에 둡니다 — 가게 한 곳을 내세우면 광고처럼 보여서.
bool isShop(BikeSpot s) => s.kind == '카페' || RegExp('카페|커피|식당|맛집|베이커리').hasMatch(s.name);

/// 서버 없이 고르는 "자동 추천": 가게가 아닌 곳에서 무작위 하나(방금 본 [exclude] 는 빼고),
/// 나머지는 섞되 가게는 맨 뒤. 이유는 라이더 한마디. [rng] 를 받아 테스트에서 결과를 고정합니다.
SpotPick localSpotPick(List<BikeSpot> spots, Random rng, {String? exclude}) {
  var cands = spots.where((s) => !isShop(s)).toList();
  if (cands.isEmpty) cands = List.of(spots);
  if (exclude != null && cands.length > 1) cands.removeWhere((s) => s.id == exclude);
  if (cands.isEmpty) return const SpotPick();
  final landmark = cands[rng.nextInt(cands.length)];
  final rest = spots.where((s) => s.id != landmark.id).toList()..shuffle(rng);
  final ordered = [...rest.where((s) => !isShop(s)), ...rest.where(isShop)];
  return SpotPick(
    landmark: PickedSpot(landmark, landmark.riderTip),
    more: [for (final s in ordered) PickedSpot(s, s.riderTip)],
  );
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

// ---- AI 일정 ----

/// 미리보기의 날 이름. 출발 날짜를 고르면 "2일차 · 12/6(일)" 처럼 날짜도 붙입니다. [n] 은 0부터.
String planDayLabel(int n, DateTime? start) {
  if (start == null) return '${n + 1}일차';
  final d = DateTime(start.year, start.month, start.day + n);
  const week = ['월', '화', '수', '목', '금', '토', '일']; // DateTime.weekday: 월=1 … 일=7
  return '${n + 1}일차 · ${d.month}/${d.day}(${week[d.weekday - 1]})';
}

/// "이 일정으로 도전!" 에서 여는 웹의 전체 루트 창(trip.html) 주소.
/// 웹은 인증센터를 0부터 세고(C0 = 용두암), 서버는 1부터 셉니다(C1 = 용두암). 그래서 하나씩 뺍니다.
/// 마지막 날 도착(= 출발점)은 웹 약속대로 빼고 보냅니다.
String tripPageUrl(String site, {required int start, required List<PlanDay> days, DateTime? date}) {
  String web(String id) => id.startsWith('C') ? 'C${(int.tryParse(id.substring(1)) ?? 1) - 1}' : id;
  final stops = [for (final d in days.take(days.length - 1)) web(d.toId)].join(',');
  String two(int v) => v.toString().padLeft(2, '0');
  final q = 'start=${start - 1}&stops=${Uri.encodeComponent(stops)}'
      '${date == null ? '' : '&date=${date.year}-${two(date.month)}-${two(date.day)}'}';
  return '$site/trip.html?$q';
}

/// 준비물 그림 파일. 그림 번호는 서버(DB bike_packing)의 준비물 id 와 같습니다(1~20). 없으면 null.
String? packingArtAsset(int id) =>
    id >= 1 && id <= 20 ? 'assets/packing/P${id.toString().padLeft(2, '0')}.png' : null;
