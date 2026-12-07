import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/models/ai.dart';
import 'package:jeju_hanbakwi/models/bike.dart';
import 'package:jeju_hanbakwi/models/wind.dart';

// 테스트에서 쓰는 서버 응답 JSON (docs/api.md 의 "자전거 일주" 모양). 값은 배포 서버의 실제 값 몇 개를 줄여 담았습니다.

Map<String, dynamic> summaryJson() => {
      'total_km': 234.0,
      'checkpoints': 3,
      'segments': 3,
      'highest': {'segment_id': 2, 'max_height': 165},
      'total_climb': 963,
      'flat_km': 137.0,
      'flat_percent': 59,
      'riding_minutes': 801,
    };

Map<String, dynamic> checkpointJson(int id, String name, List<String> tags) => {
      'id': id,
      'name': name,
      'area': name,
      'lat': 33.5 - id / 100,
      'lng': 126.5 - id / 100,
      'tags': tags,
      'stay_note': '$name 근처 숙소 이야기',
    };

Map<String, dynamic> segmentJson(int id, String from, String to,
        {double km = 20, int maxHeight = 24, String level = '평지', Map<String, dynamic>? steepest}) =>
    {
      'id': id,
      'from_name': from,
      'to_name': to,
      'km': km,
      'kakao_km': km,
      'minutes': 80,
      'min_height': 0,
      'max_height': maxHeight,
      'kcal': 481,
      'note': '$from 에서 $to 까지',
      'profile': [for (var k = 0; k < 40; k++) k < 20 ? k * maxHeight ~/ 20 : (40 - k) * maxHeight ~/ 20],
      'level': level,
      'climb': maxHeight,
      'steepest': steepest,
    };

Map<String, dynamic> spotJson(String id, int segment, String name, {bool featured = false}) => {
      'id': id,
      'segment_id': segment,
      'name': name,
      'address': '제주특별자치도 제주시',
      'lat': 33.4,
      'lng': 126.2,
      'kind': '해변',
      'detour': '길가',
      'stay_min': 30,
      'description': '$name 소개',
      'rider_tip': '$name 에서 쉬어 가요',
      'image_url': null,
      'image_credit': '홍길동 · CC BY-SA 4.0',
      'image_source_url': 'https://commons.wikimedia.org/wiki/File:x.jpg',
      'featured': featured,
    };

Map<String, dynamic> packingJson(int id, String category, String name, {bool surprise = false}) => {
      'id': id,
      'category': category,
      'icon': category == '먹을 것' ? '🍊' : '🧰',
      'name': name,
      'why': '$name 이 필요한 이유',
      'surprise': surprise,
    };

/// 인증센터 3곳 · 구간 3개짜리 작은 일주.
final checkpoints = [
  Checkpoint.fromJson({...checkpointJson(1, '용두암', ['호텔', '맛집']), 'image_credit': '한국관광공사 · 공공누리 제1유형', 'photo_note': '용두암'}),
  Checkpoint.fromJson(checkpointJson(2, '다락쉼터', ['게스트하우스', '바다 앞'])),
  Checkpoint.fromJson(checkpointJson(3, '송악산', ['바다 앞'])),
];

final segments = [
  Segment.fromJson(segmentJson(1, '용두암', '다락쉼터', km: 21)),
  Segment.fromJson(segmentJson(2, '다락쉼터', '송악산',
      km: 30,
      maxHeight: 165,
      level: '오르막',
      steepest: {'from_km': 4.4, 'to_km': 5.1, 'rise': 26, 'grade': 3.5})),
  Segment.fromJson(segmentJson(3, '송악산', '용두암', km: 183)),
];

final spots = [
  BikeSpot.fromJson(spotJson('S001', 1, '이호테우해변')),
  BikeSpot.fromJson(spotJson('S002', 1, '애월 한담', featured: true)),
  BikeSpot.fromJson(spotJson('S003', 1, '곽지해수욕장')),
  BikeSpot.fromJson(spotJson('S004', 2, '협재해수욕장')),
];

final packing = [
  PackingItem.fromJson(packingJson(1, '먹을 것', '귤 3~4개', surprise: true)),
  PackingItem.fromJson(packingJson(2, '먹을 것', '물통')),
  PackingItem.fromJson(packingJson(3, '고칠 것', '예비 튜브', surprise: true)),
];

/// 서버 없이 화면을 시험하기 위한 가짜 ApiClient. [fail] 이 true 면 서버가 꺼진 것처럼 행동합니다.
class FakeApi extends ApiClient {
  FakeApi({this.fail = false}) : super(baseUrl: 'http://fake');

  bool fail;
  int calls = 0;

  Future<T> _answer<T>(T value) async {
    calls++;
    if (fail) throw const ApiException('서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.');
    return value;
  }

  @override
  Future<BikeSummary> getSummary() => _answer(BikeSummary.fromJson(summaryJson()));

  @override
  Future<List<Segment>> getSegments() => _answer(segments);

  @override
  Future<List<Checkpoint>> getCheckpoints() => _answer(checkpoints);

  @override
  Future<List<BikeSpot>> getSpots({int? segment}) => _answer(spots);

  @override
  Future<List<PackingItem>> getPacking() => _answer(packing);

  final windCalls = <(int, String)>[];

  @override
  Future<BikeRoute> getRoute() => _answer(BikeRoute.fromJson(routeJson));

  @override
  Future<BikeWind> getWind(int segmentId, String date) {
    windCalls.add((segmentId, date));
    return _answer(BikeWind.fromJson({...windJson, 'segment_id': segmentId, 'date': date}));
  }

  bool staysFail = false; // 근처 숙소만 실패시키기

  /// 다락쉼터(2)는 가까운 숙소가 많고, 송악산(3)은 1.5km 안에 없음, 용두암(1)은 자료 없음.
  @override
  Future<Map<int, CheckpointStays>> getStays() {
    if (staysFail) return Future.error(const ApiException('서버에 연결할 수 없어요.'));
    return _answer({
      2: const CheckpointStays(checkpointId: 2, nearCount: 2, nearestM: 191, scarce: false, items: [
        NearbyStay(name: '애월해안누리', distM: 191, lat: 33.46, lng: 126.33),
        NearbyStay(name: '바다하우스', distM: 504, lat: 33.46, lng: 126.33),
      ]),
      3: const CheckpointStays(checkpointId: 3, nearCount: 0, nearestM: 1861, scarce: true, items: [
        NearbyStay(name: '라운지하우스', distM: 1861, lat: 33.2, lng: 126.29),
      ]),
    });
  }

  // ---- AI ----
  final List<(int, String?)> recommendCalls = []; // 받은 추천 요청 (구간, exclude)
  bool recommendFail = false; // 추천만 실패시키기 (자동 추천 시험)
  String? limitNotice; // 정하면 AI 사용량 한도에 걸린 것처럼: 자동 답변 + 까닭(notice)

  /// 1구간: 애월 한담을 랜드마크로, 나머지는 AI 이유와 함께. "다른 곳" 이면 곽지해수욕장.
  @override
  Future<SpotPick> getRecommend(int segmentId, {String? exclude}) {
    recommendCalls.add((segmentId, exclude));
    if (recommendFail) return Future.error(const ApiException('서버에 연결할 수 없어요.'));
    final list = spots.where((s) => s.segmentId == segmentId).toList();
    final landmark = list.firstWhere((s) => s.name == (exclude == null ? '애월 한담' : '곽지해수욕장'), orElse: () => list.first);
    if (limitNotice != null) {
      return _answer(SpotPick(landmark: PickedSpot(landmark, landmark.riderTip), notice: limitNotice));
    }
    return _answer(SpotPick(
      landmark: PickedSpot(landmark, '${landmark.name} AI 이유'),
      more: [for (final s in list.where((s) => s != landmark)) PickedSpot(s, '${s.name} AI 이유')],
      fromAi: true,
    ));
  }

  final List<String> asked = []; // 받은 질문
  final List<Map<String, Object?>> planCalls = []; // 받은 일정 요청

  @override
  Future<AskAnswer> postAsk(String question) {
    asked.add(question);
    if (limitNotice != null) {
      return _answer(AskAnswer.fromJson({'answer': '자료로 계산한 답이에요.', 'source': 'local', 'notice': limitNotice}));
    }
    return _answer(AskAnswer.fromJson(askJson(question)));
  }

  @override
  Future<PlanResult> postPlan({
    required String message,
    required int days,
    required int start,
    List<PlanDay> current = const [],
    List<({String role, String text})> history = const [],
    bool auto = false,
  }) {
    planCalls.add({'message': message, 'days': days, 'start': start, 'current': current.length, 'history': history.length, 'auto': auto});
    // "하루 더" 면 날을 하나 늘린 것처럼, 아니면 받은 날 수로 (인증센터 3곳이라 3일까지)
    final n = (message.contains('하루 더') ? (current.isEmpty ? days : current.length) + 1 : days).clamp(1, 3);
    return _answer(PlanResult.fromJson(planJson(n)));
  }
}

Map<String, dynamic> askJson(String question) => {
      'answer': '가장 힘든 곳은 다락쉼터 → 송악산 구간이에요. ($question)',
      'refs': [
        {'id': 'seg-2', 'kind': '구간', 'title': '다락쉼터 → 송악산', 'sub': '30km · 최고 165m'},
        {'id': 'spot-S004', 'kind': '쉼터', 'title': '협재해수욕장', 'sub': '해변', 'segment_id': 2},
      ],
      'source': 'ai',
      'model': '가짜-모델',
    };

/// 인증센터 3곳(용두암 → 다락쉼터 → 송악산 → 용두암)을 [n] 일로 나눈 서버 응답.
Map<String, dynamic> planJson(int n) {
  const stops = [('C1', '용두암'), ('C2', '다락쉼터'), ('C3', '송악산'), ('C1', '용두암')];
  final ends = switch (n) { 1 => [3], 2 => [2, 3], _ => [1, 2, 3] };
  var prev = 0;
  final days = <Map<String, dynamic>>[];
  for (final e in ends) {
    days.add({
      'day': days.length + 1, 'from_id': stops[prev].$1, 'from_name': stops[prev].$2,
      'to_id': stops[e].$1, 'to_name': stops[e].$2, 'km': 20.0 * (e - prev), 'max_height': 24, 'level': '평지',
      'tip': '${days.length + 1}일차 한마디',
    });
    prev = e;
  }
  return {
    'reply': '${n - 1}박 $n일로 나눴어요.',
    'summary': [for (final d in days) '${d['day']}일차 ${d['km']}km'].join(' · '),
    'notes': [],
    'source': 'ai',
    'model': '가짜-모델',
    'start': 1,
    'trip_name': n == 1 ? '당일 일주' : '${n - 1}박 $n일',
    'days': days,
  };
}

/// 세 구간짜리 작은 섬 (가짜 지도)
const routeJson = {
  'source': '길: © OpenStreetMap 기여자 (ODbL)',
  'segments': [
    {'id': 1, 'points': [[33.5, 126.5], [33.45, 126.3]]},
    {'id': 2, 'points': [[33.45, 126.3], [33.25, 126.5]]},
    {'id': 3, 'points': [[33.25, 126.5], [33.5, 126.5]]},
  ],
  'landmarks': [],
};

const windJson = {
  'segment_id': 1, 'from_name': '용두암', 'to_name': '다락쉼터', 'date': '2026-12-07', 'hours': '09~18시',
  'speed_ms': 7.6, 'gust_ms': 14.8, 'direction_deg': 151, 'direction_name': '남동풍', 'heading_deg': 252,
  'relative': '옆바람', 'strength': '꽤 센 바람', 'sky': '비', 'rain_mm': 9.3, 'temp_c': 20.2, 'source': 'open-meteo',
};
