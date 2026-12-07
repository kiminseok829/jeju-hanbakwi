// 자전거 AI 응답 모양 (docs/api.md 의 POST /bike/ask · POST /bike/plan · GET /bike/segments/{id}/recommend).

import 'bike.dart';

/// AI 답과 함께 "이어서 보기" 로 보여 줄 항목. id 로 앱의 어느 장인지 압니다 (seg-3, cp-4, spot-S004, pack-2, section-…).
class AskRef {
  final String id;
  final String kind;
  final String title;
  final String sub;
  final int? segmentId; // 쉼터면 그 구간 번호

  const AskRef({required this.id, required this.kind, required this.title, this.sub = '', this.segmentId});

  factory AskRef.fromJson(Map<String, dynamic> j) => AskRef(
        id: j['id'] as String? ?? '',
        kind: j['kind'] as String? ?? '',
        title: j['title'] as String? ?? '',
        sub: j['sub'] as String? ?? '',
        segmentId: (j['segment_id'] as num?)?.toInt(),
      );
}

class AskAnswer {
  final String answer;
  final List<AskRef> refs;
  final bool fromAi; // false 면 AI 없이 자료로 계산한 "자동 답변"
  final String? model;
  final String? notice; // AI 사용량 한도에 걸린 까닭 (걸리지 않았으면 null). docs/api.md

  const AskAnswer({required this.answer, this.refs = const [], this.fromAi = true, this.model, this.notice});

  factory AskAnswer.fromJson(Map<String, dynamic> j) => AskAnswer(
        answer: j['answer'] as String? ?? '',
        refs: [for (final r in (j['refs'] as List? ?? const [])) AskRef.fromJson(r as Map<String, dynamic>)],
        fromAi: j['source'] == 'ai',
        model: j['model'] as String?,
        notice: j['notice'] as String?,
      );
}

/// 하루 나누기 한 칸.
class PlanDay {
  final int day;
  final String fromId;
  final String fromName;
  final String toId; // C{인증센터 id}, 세밀한 일정이면 쉼터 id·포구 L{번호}
  final String toName;
  final double km;
  final int maxHeight;
  final String level;
  final String tip;
  final List<(double, double)> points; // 그날 달리는 길 (위도, 경도). 서버가 줄 때만 (전체 루트 지도용)

  const PlanDay({
    required this.day,
    required this.fromId,
    required this.fromName,
    required this.toId,
    required this.toName,
    required this.km,
    required this.maxHeight,
    required this.level,
    this.tip = '',
    this.points = const [],
  });

  factory PlanDay.fromJson(Map<String, dynamic> j) => PlanDay(
        day: (j['day'] as num?)?.toInt() ?? 0,
        fromId: j['from_id'] as String? ?? '',
        fromName: j['from_name'] as String? ?? '',
        toId: j['to_id'] as String? ?? '',
        toName: j['to_name'] as String? ?? '',
        km: (j['km'] as num?)?.toDouble() ?? 0,
        maxHeight: (j['max_height'] as num?)?.toInt() ?? 0,
        level: j['level'] as String? ?? '평지',
        tip: j['tip'] as String? ?? '',
        points: [
          for (final p in (j['points'] as List? ?? const []))
            if (p is List && p.length >= 2) ((p[0] as num).toDouble(), (p[1] as num).toDouble()),
        ],
      );

  /// 인증센터가 아닌 곳(쉼터·포구)에서 끝나는 날인지
  bool get endsMidway => !toId.startsWith('C');
}

class PlanResult {
  final String reply;
  final String summary;
  final List<String> notes;
  final bool fromAi;
  final String tripName;
  final List<PlanDay> days;

  const PlanResult({
    required this.reply,
    required this.summary,
    this.notes = const [],
    this.fromAi = true,
    required this.tripName,
    required this.days,
  });

  factory PlanResult.fromJson(Map<String, dynamic> j) => PlanResult(
        reply: j['reply'] as String? ?? '',
        summary: j['summary'] as String? ?? '',
        notes: [for (final n in (j['notes'] as List? ?? const [])) '$n'],
        fromAi: j['source'] == 'ai',
        tripName: j['trip_name'] as String? ?? '',
        days: [for (final d in (j['days'] as List? ?? const [])) PlanDay.fromJson(d as Map<String, dynamic>)],
      );
}

/// 추천된 쉬어 갈 곳 하나와 들를 이유 한 줄.
class PickedSpot {
  final BikeSpot spot;
  final String reason;
  const PickedSpot(this.spot, this.reason);

  factory PickedSpot.fromJson(Map<String, dynamic> j) => PickedSpot(BikeSpot.fromJson(j), j['reason'] as String? ?? '');
}

/// 구간 추천: 무작위로 뽑은 랜드마크 하나 + 나머지 곳(둘러보기 좋은 순서, 가게는 맨 뒤).
/// [fromAi] 가 false 면 AI 없이 고른 "자동 추천" 이라 이유는 라이더 한마디입니다.
class SpotPick {
  final PickedSpot? landmark;
  final List<PickedSpot> more;
  final bool fromAi;
  final String? notice; // AI 사용량 한도에 걸린 까닭 (걸리지 않았으면 null)

  const SpotPick({this.landmark, this.more = const [], this.fromAi = false, this.notice});

  factory SpotPick.fromJson(Map<String, dynamic> j) => SpotPick(
        landmark: j['landmark'] == null ? null : PickedSpot.fromJson(j['landmark'] as Map<String, dynamic>),
        more: [for (final m in (j['more'] as List? ?? const [])) PickedSpot.fromJson(m as Map<String, dynamic>)],
        fromAi: j['source'] == 'ai',
        notice: j['notice'] as String?,
      );
}
