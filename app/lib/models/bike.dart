// 서버 응답(docs/api.md 의 "자전거 일주")을 담는 모양들.
// 서버가 빠뜨린 값이 있어도 앱이 죽지 않게, 없으면 빈 값·0 으로 채웁니다.

double _num(Object? v) => (v as num?)?.toDouble() ?? 0;
int _int(Object? v) => (v as num?)?.round() ?? 0;
List<String> _strings(Object? v) => (v as List? ?? const []).map((e) => '$e').toList();

/// 일주 전체 요약 (GET /bike/summary).
class BikeSummary {
  final double totalKm;
  final int checkpoints;
  final int segments;
  final int? highestSegmentId;
  final int highestMeters;
  final int totalClimb;
  final double flatKm;
  final int flatPercent;
  final int ridingMinutes;

  const BikeSummary({
    required this.totalKm,
    required this.checkpoints,
    required this.segments,
    required this.highestSegmentId,
    required this.highestMeters,
    required this.totalClimb,
    required this.flatKm,
    required this.flatPercent,
    required this.ridingMinutes,
  });

  factory BikeSummary.fromJson(Map<String, dynamic> j) {
    final highest = j['highest'] as Map<String, dynamic>?;
    return BikeSummary(
      totalKm: _num(j['total_km']),
      checkpoints: _int(j['checkpoints']),
      segments: _int(j['segments']),
      highestSegmentId: (highest?['segment_id'] as num?)?.toInt(),
      highestMeters: _int(highest?['max_height']),
      totalClimb: _int(j['total_climb']),
      flatKm: _num(j['flat_km']),
      flatPercent: _int(j['flat_percent']),
      ridingMinutes: _int(j['riding_minutes']),
    );
  }
}

/// 인증센터 (GET /bike/checkpoints). 숙소 화면이 씁니다.
class Checkpoint {
  final int id;
  final String name;
  final String area;
  final double lat;
  final double lng;
  final List<String> tags;
  final String stayNote;
  // 숙소 카드 사진(웹과 같은 사진). 없으면 null — 그래도 카드는 그림 없이 보입니다.
  final String? imageUrl;
  final String? imageCredit; // "저작자 · 라이선스" — 사진 아래에 반드시 보여 줍니다
  final String? imageSourceUrl;
  final String? photoNote; // 사진 속 장소 이름

  const Checkpoint({
    required this.id,
    required this.name,
    required this.area,
    required this.lat,
    required this.lng,
    required this.tags,
    required this.stayNote,
    this.imageUrl,
    this.imageCredit,
    this.imageSourceUrl,
    this.photoNote,
  });

  factory Checkpoint.fromJson(Map<String, dynamic> j) => Checkpoint(
        id: _int(j['id']),
        name: (j['name'] ?? '') as String,
        area: (j['area'] ?? '') as String,
        lat: _num(j['lat']),
        lng: _num(j['lng']),
        tags: _strings(j['tags']),
        stayNote: (j['stay_note'] ?? '') as String,
        imageUrl: j['image_url'] as String?,
        imageCredit: j['image_credit'] as String?,
        imageSourceUrl: j['image_source_url'] as String?,
        photoNote: j['photo_note'] as String?,
      );
}

/// 약 1km 안에서 가장 많이 오르는 곳. 뚜렷한 오르막이 없으면 서버가 null 을 줍니다.
class Steepest {
  final double fromKm;
  final double toKm;
  final int rise;
  final double grade;

  const Steepest({required this.fromKm, required this.toKm, required this.rise, required this.grade});

  factory Steepest.fromJson(Map<String, dynamic> j) =>
      Steepest(fromKm: _num(j['from_km']), toKm: _num(j['to_km']), rise: _int(j['rise']), grade: _num(j['grade']));
}

/// 구간 (GET /bike/segments). 난이도·오르는 높이·가장 가파른 곳은 서버가 계산해 줍니다.
class Segment {
  final int id;
  final String fromName;
  final String toName;
  final double km;
  final int minutes;
  final int maxHeight;
  final String note;
  final List<int> profile; // 출발→도착 고도(m)를 40칸으로 나눈 값
  final String level; // 평지 · 언덕 · 오르막
  final int climb;
  final Steepest? steepest;

  const Segment({
    required this.id,
    required this.fromName,
    required this.toName,
    required this.km,
    required this.minutes,
    required this.maxHeight,
    required this.note,
    required this.profile,
    required this.level,
    required this.climb,
    required this.steepest,
  });

  /// "1구간" 보다 "용두암 → 다락쉼터" 가 어디인지 바로 알 수 있어서 이 이름을 씁니다. (웹과 같음)
  String get name => '$fromName → $toName';

  factory Segment.fromJson(Map<String, dynamic> j) => Segment(
        id: _int(j['id']),
        fromName: (j['from_name'] ?? '') as String,
        toName: (j['to_name'] ?? '') as String,
        km: _num(j['km']),
        minutes: _int(j['minutes']),
        maxHeight: _int(j['max_height']),
        note: (j['note'] ?? '') as String,
        profile: (j['profile'] as List? ?? const []).map((e) => (e as num).round()).toList(),
        level: (j['level'] ?? '평지') as String,
        climb: _int(j['climb']),
        steepest: j['steepest'] == null ? null : Steepest.fromJson(j['steepest'] as Map<String, dynamic>),
      );
}

/// 달리다 쉬어 가기 좋은 곳 (GET /bike/spots).
class BikeSpot {
  final String id;
  final int segmentId;
  final String name;
  final String address;
  final double? lat;
  final double? lng;
  final String kind;
  final String detour;
  final int stayMin;
  final String description;
  final String riderTip;
  final String? imageUrl;
  final String? imageCredit; // "저작자 · 라이선스" — 사진 아래에 반드시 보여 줍니다
  final String? imageSourceUrl;
  final bool featured; // 구간 대표 쉼터

  const BikeSpot({
    required this.id,
    required this.segmentId,
    required this.name,
    required this.address,
    required this.lat,
    required this.lng,
    required this.kind,
    required this.detour,
    required this.stayMin,
    required this.description,
    required this.riderTip,
    required this.imageUrl,
    required this.imageCredit,
    required this.imageSourceUrl,
    required this.featured,
  });

  factory BikeSpot.fromJson(Map<String, dynamic> j) => BikeSpot(
        id: '${j['id']}',
        segmentId: _int(j['segment_id']),
        name: (j['name'] ?? '') as String,
        address: (j['address'] ?? '') as String,
        lat: (j['lat'] as num?)?.toDouble(),
        lng: (j['lng'] as num?)?.toDouble(),
        kind: (j['kind'] ?? '') as String,
        detour: (j['detour'] ?? '') as String,
        stayMin: _int(j['stay_min']),
        description: (j['description'] ?? '') as String,
        riderTip: (j['rider_tip'] ?? '') as String,
        imageUrl: j['image_url'] as String?,
        imageCredit: j['image_credit'] as String?,
        imageSourceUrl: j['image_source_url'] as String?,
        featured: j['featured'] == true,
      );
}

/// 준비물 (GET /bike/packing).
class PackingItem {
  final int id;
  final String category;
  final String icon;
  final String name;
  final String why;
  final bool surprise; // 의외로 놓치기 쉬운 것

  const PackingItem({
    required this.id,
    required this.category,
    required this.icon,
    required this.name,
    required this.why,
    required this.surprise,
  });

  factory PackingItem.fromJson(Map<String, dynamic> j) => PackingItem(
        id: _int(j['id']),
        category: (j['category'] ?? '') as String,
        icon: (j['icon'] ?? '') as String,
        name: (j['name'] ?? '') as String,
        why: (j['why'] ?? '') as String,
        surprise: j['surprise'] == true,
      );
}

/// 인증센터 근처 숙소 하나 (docs/api.md 의 GET /bike/stays).
class NearbyStay {
  final String name;
  final int distM; // 인증센터에서 곧은 거리(m)
  final double lat;
  final double lng;

  const NearbyStay({required this.name, required this.distM, required this.lat, required this.lng});

  factory NearbyStay.fromJson(Map<String, dynamic> j) => NearbyStay(
        name: (j['name'] ?? '') as String,
        distM: _int(j['dist_m']),
        lat: (j['lat'] as num?)?.toDouble() ?? 0,
        lng: (j['lng'] as num?)?.toDouble() ?? 0,
      );
}

/// 인증센터 하나의 근처 숙소 요약: 1km 안 숙소 수, 가장 가까운 거리, 드문지(1.5km 안에 없음), 가까운 순 몇 곳.
class CheckpointStays {
  final int checkpointId;
  final int nearCount;
  final int? nearestM;
  final bool scarce;
  final List<NearbyStay> items;

  const CheckpointStays({
    required this.checkpointId,
    required this.nearCount,
    this.nearestM,
    required this.scarce,
    this.items = const [],
  });

  factory CheckpointStays.fromJson(Map<String, dynamic> j) => CheckpointStays(
        checkpointId: _int(j['checkpoint_id']),
        nearCount: _int(j['near_count']),
        nearestM: (j['nearest_m'] as num?)?.toInt(),
        scarce: j['scarce'] == true,
        items: [for (final i in (j['items'] as List? ?? const [])) NearbyStay.fromJson(i as Map<String, dynamic>)],
      );
}
