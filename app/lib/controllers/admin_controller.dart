import 'package:flutter/foundation.dart';

import '../admin_format.dart';
import '../api/api_client.dart';
import 'safe_notifier.dart';

/// 관리자 토큰을 둘 곳. 앱을 켜 둔 동안만 메모리에 둡니다 (웹이 탭을 닫으면 사라지는 sessionStorage 에 두는 것과 같음).
/// 관리자 화면을 나갔다 들어와도 다시 로그인하지 않게, 화면(컨트롤러)보다 오래 삽니다.
class AdminSession {
  String? token;
  static final shared = AdminSession();
}

/// 관리자 화면의 상태 (웹 admin.js + admin-ai.js). 계산은 admin_format.dart, 서버는 ApiClient.admin.
/// 아이디·비밀번호 확인과 "관리자만" 막는 일은 서버가 합니다. 이 컨트롤러는 서버 답을 화면에 옮길 뿐입니다.
class AdminController extends ChangeNotifier with SafeNotifier {
  AdminController({required this.api, AdminSession? session}) : session = session ?? AdminSession.shared;

  final ApiClient api;
  final AdminSession session;

  bool get loggedIn => session.token != null;
  String loginMsg = '';
  bool loggingIn = false;

  // ---- 목록 ----
  String kind = 'spots';
  String q = '';
  String segment = ''; // 쉼터만: '' = 모든 구간
  List<Map<String, dynamic>> items = [];
  String? next; // 다음 쪽 커서 (없으면 마지막 쪽)
  int total = 0;
  bool loading = false;
  String listMsg = '';
  ({String q, String segment})? _query; // 지금 목록의 찾기 조건 ("더 보기" 는 같은 조건으로)

  AdminKind get info => adminKind(kind);

  // ---- AI 에게 시키기 ----
  List<({String role, String text})> aiHistory = [];
  List<Map<String, dynamic>> aiChanges = []; // 지금 미리보기의 제안 (= 이어 말할 때 보내는 초안)
  Set<int> aiPicked = {}; // 적용할 제안 번호
  String aiSummary = '';
  List<String> aiSkipped = [];
  String aiMsg = '';
  bool aiBusy = false;
  bool get aiPreview => aiChanges.isNotEmpty || aiHistory.isNotEmpty;
  bool get pickedHasDelete => aiPicked.any((i) => aiChanges[i]['op'] == 'delete');

  // 401·403 이면 토큰을 버리고 로그인 화면으로 (서버가 "관리자 아님" 이라고 했으니까)
  bool _authFail(AdminResponse res) {
    if (res.status != 401 && res.status != 403) return false;
    session.token = null;
    loginMsg = statusMessage(res.status);
    notifyListeners();
    return true;
  }

  // ---------------------------------------------------------------- 로그인 · 로그아웃

  /// 화면을 열 때: 이미 로그인해 있으면 목록부터 (기한이 지났으면 403 을 받고 로그인으로 돌아감)
  void begin() {
    if (loggedIn) loadList();
  }

  Future<void> login(String username, String password) async {
    loggingIn = true;
    loginMsg = '확인하는 중…';
    notifyListeners();
    final res = await api.admin('POST', '/bike/admin/login', body: {'username': username, 'password': password});
    if (isDisposed) return;
    loggingIn = false;
    if (!res.ok || res.json['token'] is! String) {
      // 서버에 못 닿으면 어느 서버를 불렀는지도 알려 줌 (내 PC 서버를 따로 켜야 해서 자주 헷갈림)
      loginMsg = res.status == 401
          ? '아이디 또는 비밀번호가 틀렸어요.'
          : '${statusMessage(res.status, res.detail)}${res.status == 0 ? ' (부른 서버: ${api.baseUrl})' : ''}';
      notifyListeners();
      return;
    }
    session.token = res.json['token'] as String;
    loginMsg = '';
    notifyListeners();
    await loadList();
  }

  void logout() {
    session.token = null;
    loginMsg = '로그아웃했어요.';
    aiClear(notify: false);
    notifyListeners();
  }

  // ---------------------------------------------------------------- 탭 · 찾기 · 목록

  void pickKind(String key) {
    if (key == kind) return;
    kind = key;
    q = '';
    loadList();
  }

  void search({String? text, String? seg}) {
    if (text != null) q = text;
    if (seg != null) segment = seg;
    loadList();
  }

  /// [more] 면 "더 보기": 같은 찾기 조건으로 다음 쪽을 받아 아래에 이어 붙입니다.
  Future<void> loadList({bool more = false}) async {
    final k = kind;
    if (!more) {
      _query = (q: q, segment: segment);
      items = [];
      next = null;
    }
    loading = true;
    listMsg = '불러오는 중…';
    notifyListeners();
    final (path, query) = listQuery(k, q: _query?.q, segment: _query?.segment, cursor: more ? next : null);
    final res = await api.admin('GET', path, query: query, token: session.token);
    if (isDisposed || k != kind) return; // 그사이 다른 탭을 눌렀으면 버림
    loading = false;
    if (_authFail(res)) return;
    if (!res.ok) {
      listMsg = statusMessage(res.status, res.detail);
      notifyListeners();
      return;
    }
    items = [...items, for (final r in (res.json['items'] as List? ?? const [])) (r as Map).cast<String, dynamic>()];
    next = res.json['next_cursor'] as String?;
    total = (res.json['total'] as num?)?.toInt() ?? items.length;
    listMsg = items.isEmpty ? '찾는 자료가 없어요.' : '${info.label} $total개 중 ${items.length}개';
    notifyListeners();
  }

  // ---------------------------------------------------------------- 지우기 · 저장

  /// 지우기 (되묻기는 화면이 먼저 함). 404 는 이미 지워진 것이라 그냥 목록을 새로 받음.
  Future<void> remove(Map<String, dynamic> row) async {
    final name = rowTitle(kind, row);
    final res = await api.admin('DELETE', '/bike/admin/$kind/${Uri.encodeComponent('${row['id']}')}', token: session.token);
    if (isDisposed || _authFail(res)) return;
    if (!res.ok && res.status != 404) {
      listMsg = statusMessage(res.status, res.detail);
      notifyListeners();
      return;
    }
    await loadList();
    listMsg = '"$name" 을(를) 지웠어요.';
    notifyListeners();
  }

  /// 추가([row] 가 null) 또는 고치기. 돌려주는 값: 창에 보여 줄 오류 (null 이면 저장됨 — 창을 닫음)
  Future<String?> save(Map<String, dynamic>? row, Map<String, Object?> values) async {
    final k = kind;
    final body = toBody(k, values);
    if (row != null && row.containsKey('id') && adminKind(k).fields.any((f) => f.name == 'id')) body['id'] = row['id']; // 번호는 그대로
    final res = row == null
        ? await api.admin('POST', '/bike/admin/$k', body: body, token: session.token)
        : await api.admin('PUT', '/bike/admin/$k/${Uri.encodeComponent('${row['id']}')}', body: body, token: session.token);
    if (isDisposed) return null;
    if (_authFail(res)) return null;
    if (!res.ok) return statusMessage(res.status, res.detail);
    await loadList();
    listMsg = '"${rowTitle(k, res.json)}" 을(를) 저장했어요.';
    notifyListeners();
    return null;
  }

  // ---------------------------------------------------------------- AI 에게 시키기

  /// 말 → 서버(AI 제안) → 미리보기. 이어 말하면 앞 대화와 지금 초안을 함께 보내 AI 가 초안을 고칩니다.
  /// 돌려주는 값: 입력칸을 비울지 (성공했을 때만 — 실패하면 다시 보낼 수 있게 그대로 둠)
  Future<bool> aiAsk(String message) async {
    final text = message.trim();
    if (text.isEmpty || aiBusy) return false;
    aiBusy = true;
    aiMsg = aiHistory.isNotEmpty ? 'AI 가 초안을 고치는 중… (10초쯤)' : 'AI 가 바꿀 것을 고르는 중… (10초쯤)';
    notifyListeners();
    final res = await api.admin('POST', '/bike/admin/ai/plan',
        body: {
          'message': text,
          'history': [for (final h in aiHistory) {'role': h.role, 'text': h.text}],
          'draft': aiChanges,
        },
        token: session.token,
        seconds: 45); // AI 모델 두 개를 차례로 써 볼 수 있어 넉넉히
    if (isDisposed) return false;
    aiBusy = false;
    if (_authFail(res)) return false;
    if (!res.ok) {
      aiMsg = statusMessage(res.status, res.detail);
      notifyListeners();
      return false;
    }
    final plan = res.json;
    aiHistory = aiNextHistory(aiHistory, text, (plan['reply'] ?? plan['summary'] ?? '').toString());
    aiChanges = [for (final c in (plan['changes'] as List? ?? const [])) (c as Map).cast<String, dynamic>()];
    // 지우기는 기본으로 고르지 않음 (한 번 더 보고 고르게)
    aiPicked = {for (var i = 0; i < aiChanges.length; i++) if (aiChanges[i]['op'] != 'delete') i};
    aiSummary = (plan['summary'] ?? '').toString();
    aiSkipped = [for (final s in (plan['skipped'] as List? ?? const [])) '$s'];
    aiMsg = aiChanges.isNotEmpty
        ? '초안 ${aiChanges.length}개 — 더 고칠 점은 위 칸에 말하고, 괜찮으면 확정을 눌러 주세요. (아직 반영 안 됨)'
        : '바꿀 것이 없어요. 다르게 말해 보세요.';
    notifyListeners();
    return true;
  }

  void togglePick(int i) {
    if (!aiPicked.remove(i)) aiPicked.add(i);
    notifyListeners();
  }

  /// 확정: 고른 것만 /ai/apply 로 (지우기 되묻기는 화면이 먼저 함). 서버가 같은 검사를 다시 한 뒤 반영.
  Future<void> aiApply() async {
    final picked = [for (final i in aiPicked.toList()..sort()) aiChanges[i]];
    if (picked.isEmpty) {
      aiMsg = '적용할 것을 하나 이상 골라 주세요.';
      notifyListeners();
      return;
    }
    aiBusy = true;
    aiMsg = '적용하는 중…';
    notifyListeners();
    final res = await api.admin('POST', '/bike/admin/ai/apply', body: {'changes': picked}, token: session.token);
    if (isDisposed) return;
    aiBusy = false;
    if (_authFail(res)) return;
    if (!res.ok) {
      aiMsg = statusMessage(res.status, res.detail);
      notifyListeners();
      return;
    }
    final skipped = [for (final s in (res.json['skipped'] as List? ?? const [])) '$s'];
    aiClear(notify: false);
    aiMsg = '${res.json['applied']}개를 반영했어요.${skipped.isEmpty ? '' : ' (건너뜀 ${skipped.length}: ${skipped.join(', ')})'}';
    notifyListeners();
    await loadList(); // 지금 탭 목록을 새로 받아 바뀐 것을 보여 줌
  }

  void aiClear({bool notify = true}) {
    aiHistory = [];
    aiChanges = [];
    aiPicked = {};
    aiSummary = '';
    aiSkipped = [];
    if (notify) {
      aiMsg = '대화를 지웠어요. 아무것도 바뀌지 않았어요.';
      notifyListeners();
    }
  }
}
