// 관리자 화면 계산 — 화면 없이 테스트하는 순수 함수만. 웹 bike/admin-core.js 와 같은 표·규칙·문구입니다.
//
// 자료 4가지의 "칸 목록" 을 한 표(adminKinds)에 적어 두고, 폼 그리기 · 서버 본문 만들기를 모두 이 표로 합니다.
// 그래서 칸이 하나 늘면 여기 한 줄만 더하면 됩니다. (칸 이름은 docs/api.md "관리자" 와 같음)

/// 칸 종류: text(글자) · int · float · bool · tags(쉼표로 나눈 글자 목록) · longtext(여러 줄)
enum FieldType { text, int, float, bool, tags, longtext }

class AdminField {
  const AdminField(this.name, this.label, this.type, {this.required = false, this.nullable = false, this.lockOnEdit = false});
  final String name;
  final String label;
  final FieldType type;
  final bool required; // 꼭 채움
  final bool nullable; // 비우면 null 로 보냄
  final bool lockOnEdit; // 고칠 때는 못 바꿈(번호)
}

class AdminKind {
  const AdminKind(this.key, this.label, {required this.canCreate, required this.fields});
  final String key; // 주소에 쓰는 이름 (/bike/admin/{key})
  final String label;
  final bool canCreate; // 추가·지우기 가능 (인증센터·구간은 코스가 끊겨서 고치기만)
  final List<AdminField> fields;
}

const adminKinds = [
  AdminKind('spots', '쉼터', canCreate: true, fields: [
    AdminField('id', '번호 (예: S021)', FieldType.text, required: true, lockOnEdit: true),
    AdminField('segment_id', '구간(1~10)', FieldType.int, required: true),
    AdminField('name', '이름', FieldType.text, required: true),
    AdminField('kind', '분류 (해변 · 포구 …)', FieldType.text, required: true),
    AdminField('detour', '들르는 길 (길가 · 조금 들어감)', FieldType.text, required: true),
    AdminField('address', '주소', FieldType.text),
    AdminField('lat', '위도', FieldType.float, nullable: true),
    AdminField('lng', '경도', FieldType.float, nullable: true),
    AdminField('stay_min', '쉬는 시간(분)', FieldType.int),
    AdminField('ord', '길에서 만나는 순서', FieldType.int),
    AdminField('description', '설명', FieldType.longtext),
    AdminField('rider_tip', '라이더 한마디', FieldType.text),
    AdminField('image_url', '사진 주소', FieldType.text, nullable: true),
    AdminField('image_credit', '사진 저작자 · 라이선스', FieldType.text, nullable: true),
    AdminField('image_source_url', '사진 출처 주소', FieldType.text, nullable: true),
    AdminField('featured', '구간 대표 쉼터', FieldType.bool),
  ]),
  AdminKind('packing', '준비물', canCreate: true, fields: [
    AdminField('id', '번호 (보여 주는 순서)', FieldType.int, required: true, lockOnEdit: true),
    AdminField('category', '묶음', FieldType.text, required: true),
    AdminField('icon', '아이콘', FieldType.text),
    AdminField('name', '이름', FieldType.text, required: true),
    AdminField('why', '왜 챙기나', FieldType.text),
    AdminField('surprise', '의외로 놓치기 쉬운 것', FieldType.bool),
  ]),
  AdminKind('checkpoints', '인증센터', canCreate: false, fields: [
    AdminField('name', '이름', FieldType.text, required: true),
    AdminField('area', '동네', FieldType.text, required: true),
    AdminField('lat', '위도', FieldType.float, required: true),
    AdminField('lng', '경도', FieldType.float, required: true),
    AdminField('tags', '숙소 기호 (쉼표로 나눔)', FieldType.tags),
    AdminField('stay_note', '숙소 메모', FieldType.text),
  ]),
  AdminKind('segments', '구간', canCreate: false, fields: [
    AdminField('km', '공식 거리(km)', FieldType.float, required: true),
    AdminField('kakao_km', '카카오맵 거리(km)', FieldType.float, nullable: true),
    AdminField('minutes', '예상 시간(분)', FieldType.int, nullable: true),
    AdminField('kcal', '칼로리', FieldType.int, nullable: true),
    AdminField('note', '메모', FieldType.text),
  ]),
];

AdminKind adminKind(String key) => adminKinds.firstWhere((k) => k.key == key);

/// 폼에서 읽은 값(글자, 체크칸은 true/false) → 서버에 보낼 본문
Map<String, dynamic> toBody(String kind, Map<String, Object?> values) {
  final body = <String, dynamic>{};
  for (final f in adminKind(kind).fields) {
    final raw = values[f.name];
    if (f.type == FieldType.bool) {
      body[f.name] = raw == true;
      continue;
    }
    final text = (raw ?? '').toString().trim();
    if (f.type == FieldType.tags) {
      body[f.name] = [for (final t in text.split(',')) if (t.trim().isNotEmpty) t.trim()];
      continue;
    }
    if (text.isEmpty) {
      body[f.name] = f.nullable ? null : (f.type == FieldType.int || f.type == FieldType.float ? 0 : '');
      continue;
    }
    body[f.name] = switch (f.type) {
      FieldType.int => int.tryParse(text) ?? double.tryParse(text)?.truncate() ?? text,
      FieldType.float => double.tryParse(text) ?? text, // 숫자가 아니면 그대로 보내 서버가 422 로 알려 줌
      _ => text,
    };
  }
  return body;
}

/// 서버 값 → 폼에 넣을 값 (null 은 빈 칸)
Map<String, Object> toForm(String kind, Map<String, dynamic> row) => {
      for (final f in adminKind(kind).fields)
        f.name: switch (f.type) {
          FieldType.bool => row[f.name] == true,
          FieldType.tags => ((row[f.name] as List?) ?? const []).join(', '),
          _ => row[f.name] == null ? '' : _plain(row[f.name]),
        },
    };

/// 값 → 글자. 21.0 처럼 소수점 아래가 0 인 수는 "21" 로 (웹 JS 가 숫자를 보여 주는 방식과 같게)
String _plain(Object? v) => v is double && v == v.roundToDouble() && v.abs() < 1e15 ? '${v.toInt()}' : '$v';

/// 찾기 주소: (경로, 쿼리). 구간 거르기는 쉼터에만. [cursor] 는 "더 보기" 때만.
(String, Map<String, String>) listQuery(String kind, {String? q, String? segment, String? cursor}) => (
      '/bike/admin/$kind',
      {
        if ((q ?? '').trim().isNotEmpty) 'q': q!.trim(),
        if (kind == 'spots' && (segment ?? '').isNotEmpty) 'segment': segment!,
        if ((cursor ?? '').isNotEmpty) 'cursor': cursor!,
      },
    );

/// 서버 답(상태 코드) → 사람이 읽을 말. 0 은 서버에 닿지 못함
String statusMessage(int status, [Object? detail]) {
  if (status == 0) return '서버에 연결하지 못했어요. 서버가 켜져 있는지 확인해 주세요.';
  if (status == 401) return '로그인이 필요해요.';
  if (status == 403) return '관리자 확인 기한이 지났어요. 다시 로그인해 주세요.';
  if (status == 404) return '이미 지워졌거나 없는 자료예요.';
  if (status == 409) return '같은 번호가 이미 있어요. 다른 번호를 써 주세요.';
  if (status == 422) {
    final first = detail is List && detail.isNotEmpty ? detail.first : null;
    final loc = first is Map && first['loc'] is List ? (first['loc'] as List).skip(1).join('.') : null;
    return '값이 알맞지 않아요${loc == null ? '' : ' ($loc)'}. 칸을 다시 확인해 주세요.';
  }
  if (status == 429) return detail is String ? detail : 'AI 사용량 한도에 걸렸어요. 잠시 뒤 다시 해 주세요.';
  if (status == 503) return detail is String ? detail : '서버가 지금 답할 수 없어요.';
  return '서버 오류($status)가 났어요.';
}

/// 목록 한 줄의 제목
String rowTitle(String kind, Map<String, dynamic> row) => switch (kind) {
      'spots' => '${row['segment_id']}구간 · ${row['name']}',
      'packing' => '${(row['icon'] ?? '').toString().isEmpty ? '' : '${row['icon']} '}${row['name']}',
      'checkpoints' => '${row['id']}. ${row['name']}',
      _ => '${row['id']}구간 ${row['from_name']} → ${row['to_name']}',
    };

/// 목록 한 줄의 작은 설명
String rowSub(String kind, Map<String, dynamic> row) {
  List<Object?> parts;
  if (kind == 'spots') {
    parts = [row['id'], row['kind'], row['detour'], row['address']];
  } else if (kind == 'packing') {
    parts = [row['category'], row['why']];
  } else if (kind == 'checkpoints') {
    parts = [row['area'], ((row['tags'] as List?) ?? const []).join(', ')];
  } else {
    parts = ['${_plain(row['km'])}km', row['minutes'] == null ? '' : '${row['minutes']}분', row['note']];
  }
  return parts.where((p) => p != null && '$p'.isNotEmpty).join(' · ');
}

// ---------------------------------------------------------------- AI 에게 시키기 (미리보기)

const aiFieldLabels = {
  'category': '분류', 'icon': '아이콘', 'name': '이름', 'why': '챙길 이유', 'surprise': '의외로 놓치기 쉬움',
  'kind': '분류', 'detour': '길에서', 'stay_min': '쉬는 시간(분)', 'description': '설명', 'rider_tip': '라이더 한마디',
};
const _aiOps = {'add': '➕ 추가', 'update': '✏️ 고치기', 'delete': '🗑️ 지우기'};

/// 미리보기 한 줄의 제목: "➕ 추가 · 준비물 · 우비"
String aiChangeTitle(Map<String, dynamic> ch) {
  final name = (ch['name'] ?? '').toString();
  return '${_aiOps[ch['op']] ?? ch['op']} · ${ch['table'] == 'spots' ? '쉼터' : '준비물'} · ${name.isEmpty ? ch['id'] : name}';
}

String _show(Object? v) => v == true ? '예' : v == false ? '아니오' : v == null || v == '' ? '(비어 있음)' : '$v';

/// 바뀌는 칸들. 추가는 after 만, 지우기는 before 만 (없는 쪽은 null).
List<({String label, String? before, String? after})> aiChangeDiff(Map<String, dynamic> ch) {
  final before = ch['before'] as Map<String, dynamic>?;
  final after = ch['after'] as Map<String, dynamic>?;
  final keys = (after ?? before ?? const {}).keys.where(aiFieldLabels.containsKey);
  return [
    for (final k in keys)
      (label: aiFieldLabels[k]!, before: before == null ? null : _show(before[k]), after: after == null ? null : _show(after[k])),
  ];
}

/// 이어 말하기: 대화 기록에 관리자 말과 AI 답을 더함. 서버가 20개까지 받으므로 최근 20개만 남김.
const aiHistoryMax = 20;
List<({String role, String text})> aiNextHistory(List<({String role, String text})> history, String userText, String? aiText) {
  String cut(String s) => s.length > 500 ? s.substring(0, 500) : s;
  final next = [...history, (role: 'user', text: cut(userText))];
  if (aiText != null && aiText.isNotEmpty) next.add((role: 'ai', text: cut(aiText)));
  return next.length > aiHistoryMax ? next.sublist(next.length - aiHistoryMax) : next;
}
