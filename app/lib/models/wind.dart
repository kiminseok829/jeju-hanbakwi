// 지도용 자전거길(GET /bike/route)과 구간 바람(GET /bike/wind). 모양은 docs/api.md 와 같습니다.

double _num(Object? v) => (v as num?)?.toDouble() ?? 0;
double? _numOrNull(Object? v) => (v as num?)?.toDouble();
int _int(Object? v) => (v as num?)?.round() ?? 0;

/// 길가 랜드마크 (포구·항 port, 오름·산 peak)
class RouteLandmark {
  final String name;
  final String kind;
  final int segmentId;
  final double lat;
  final double lng;

  const RouteLandmark({required this.name, required this.kind, required this.segmentId, required this.lat, required this.lng});

  factory RouteLandmark.fromJson(Map<String, dynamic> j) => RouteLandmark(
        name: (j['name'] ?? '') as String,
        kind: (j['kind'] ?? '') as String,
        segmentId: _int(j['segment_id']),
        lat: _num(j['lat']),
        lng: _num(j['lng']),
      );
}

/// 구간 10개의 실제 길 좌표. [segments] 의 키는 구간 번호(1~10), 값은 (위도, 경도) 목록.
class BikeRoute {
  final String source;
  final Map<int, List<(double, double)>> segments;
  final List<RouteLandmark> landmarks;

  const BikeRoute({required this.source, required this.segments, this.landmarks = const []});

  factory BikeRoute.fromJson(Map<String, dynamic> j) => BikeRoute(
        source: (j['source'] ?? '') as String,
        segments: {
          for (final s in (j['segments'] as List? ?? const []))
            _int((s as Map<String, dynamic>)['id']): [
              for (final p in (s['points'] as List? ?? const [])) (_num((p as List)[0]), _num(p[1])),
            ],
        },
        landmarks: [
          for (final m in (j['landmarks'] as List? ?? const [])) RouteLandmark.fromJson(m as Map<String, dynamic>),
        ],
      );
}

/// 고른 날 고른 구간의 낮(09~18시) 바람.
class BikeWind {
  final int segmentId;
  final String fromName;
  final String toName;
  final String date;
  final String hours;
  final double speedMs;
  final double? gustMs;
  final int directionDeg; // 바람이 불어오는 방향(0=북)
  final String directionName;
  final int headingDeg;
  final String relative; // 맞바람 · 옆바람 · 뒷바람
  final String strength;
  final String? sky; // 맑음 · 구름 · 흐림 · 비 · 눈
  final double? rainMm;
  final double? tempC;
  final String source;

  const BikeWind({
    required this.segmentId,
    required this.fromName,
    required this.toName,
    required this.date,
    required this.hours,
    required this.speedMs,
    required this.gustMs,
    required this.directionDeg,
    required this.directionName,
    required this.headingDeg,
    required this.relative,
    required this.strength,
    required this.sky,
    required this.rainMm,
    required this.tempC,
    required this.source,
  });

  factory BikeWind.fromJson(Map<String, dynamic> j) => BikeWind(
        segmentId: _int(j['segment_id']),
        fromName: (j['from_name'] ?? '') as String,
        toName: (j['to_name'] ?? '') as String,
        date: (j['date'] ?? '') as String,
        hours: (j['hours'] ?? '') as String,
        speedMs: _num(j['speed_ms']),
        gustMs: _numOrNull(j['gust_ms']),
        directionDeg: _int(j['direction_deg']),
        directionName: (j['direction_name'] ?? '') as String,
        headingDeg: _int(j['heading_deg']),
        relative: (j['relative'] ?? '') as String,
        strength: (j['strength'] ?? '') as String,
        sky: j['sky'] as String?,
        rainMm: _numOrNull(j['rain_mm']),
        tempC: _numOrNull(j['temp_c']),
        source: (j['source'] ?? '') as String,
      );
}
