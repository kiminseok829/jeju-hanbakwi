// 자전거 AI 응답 모양 (docs/api.md 의 POST /bike/ask · POST /bike/plan).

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

  const AskAnswer({required this.answer, this.refs = const [], this.fromAi = true, this.model});

  factory AskAnswer.fromJson(Map<String, dynamic> j) => AskAnswer(
        answer: j['answer'] as String? ?? '',
        refs: [for (final r in (j['refs'] as List? ?? const [])) AskRef.fromJson(r as Map<String, dynamic>)],
        fromAi: j['source'] == 'ai',
        model: j['model'] as String?,
      );
}

/// 하루 나누기 한 칸.
class PlanDay {
  final int day;
  final String fromId;
  final String fromName;
  final String toId; // C{인증센터 id}
  final String toName;
  final double km;
  final int maxHeight;
  final String level;
  final String tip;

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
      );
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
