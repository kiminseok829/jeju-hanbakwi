import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/models/bike.dart';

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
  Checkpoint.fromJson(checkpointJson(1, '용두암', ['호텔', '맛집'])),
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
}
