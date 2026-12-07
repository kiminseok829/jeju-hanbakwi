// 서버와 통하는 유일한 문: 화면과 컨트롤러는 http 를 직접 부르지 않고 여기 메서드만 씁니다.
// 새 서버 주소를 쓰려면 docs/api.md 를 먼저 고치고 이 파일에 메서드를 하나 더하세요.

import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config.dart';
import '../models/ai.dart';
import '../models/bike.dart';
import '../models/wind.dart';

/// 서버가 돌려준 오류(또는 서버에 닿지 못한 상황)를 한국어 메시지로 담습니다.
class ApiException implements Exception {
  final String message;
  final int? statusCode; // 서버에 닿지 못했으면 null

  const ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

/// 관리자 주소의 답: 상태 코드(서버에 못 닿으면 0)와 본문.
class AdminResponse {
  const AdminResponse(this.status, this.data);
  final int status;
  final Object? data;
  bool get ok => status >= 200 && status < 300;

  /// 오류 본문 {detail: ...} 의 detail (글자 또는 422 목록)
  Object? get detail => data is Map ? (data as Map)['detail'] : null;
  Map<String, dynamic> get json => data is Map<String, dynamic> ? data as Map<String, dynamic> : const {};
}

/// 서버(FastAPI)와 통하는 **유일한 문**. docs/api.md 의 "자전거 일주" 주소를 하나씩 메서드로 만들었습니다.
/// 서버 오류는 모두 한국어 메시지를 담은 [ApiException] 으로 바뀌어 나옵니다.
/// [client] 를 밖에서 넣을 수 있게 해 두면 테스트에서 가짜 서버를 꽂을 수 있습니다.
class ApiClient {
  final http.Client _client;
  final String baseUrl;

  ApiClient({http.Client? client, String? baseUrl})
      : _client = client ?? http.Client(),
        baseUrl = baseUrl ?? Config.apiUrl;

  Future<BikeSummary> getSummary() async =>
      BikeSummary.fromJson(await _get('/bike/summary') as Map<String, dynamic>);

  Future<List<Checkpoint>> getCheckpoints() async =>
      (await _get('/bike/checkpoints') as List).map((e) => Checkpoint.fromJson(e as Map<String, dynamic>)).toList();

  Future<List<Segment>> getSegments() async =>
      (await _get('/bike/segments') as List).map((e) => Segment.fromJson(e as Map<String, dynamic>)).toList();

  /// 쉬어 가기 좋은 곳. [segment] 를 주면 그 구간만.
  Future<List<BikeSpot>> getSpots({int? segment}) async {
    final json = await _get('/bike/spots', query: {if (segment != null) 'segment': '$segment'}) as Map<String, dynamic>;
    return (json['items'] as List).map((e) => BikeSpot.fromJson(e as Map<String, dynamic>)).toList();
  }

  Future<List<PackingItem>> getPacking() async {
    final json = await _get('/bike/packing') as Map<String, dynamic>;
    return (json['items'] as List).map((e) => PackingItem.fromJson(e as Map<String, dynamic>)).toList();
  }

  /// 인증센터마다 근처 숙소(TourAPI 등록 숙소, 가까운 순). 인증센터 id → 요약.
  /// 서버에 TourAPI 키가 없거나 실패하면(source: none) 빈 Map.
  Future<Map<int, CheckpointStays>> getStays() async {
    final json = await _get('/bike/stays') as Map<String, dynamic>;
    if (json['source'] != 'tourapi') return {};
    return {
      for (final r in (json['items'] as List? ?? const []))
        CheckpointStays.fromJson(r as Map<String, dynamic>).checkpointId: CheckpointStays.fromJson(r),
    };
  }

  /// 지도에 그릴 자전거길 10구간과 길가 랜드마크 (웹 route.js 와 같은 자료).
  Future<BikeRoute> getRoute() async => BikeRoute.fromJson(await _get('/bike/route') as Map<String, dynamic>);

  /// 고른 날([date] YYYY-MM-DD) 고른 구간의 낮 바람.
  Future<BikeWind> getWind(int segmentId, String date) async => BikeWind.fromJson(
      await _get('/bike/wind', query: {'segment_id': '$segmentId', 'date': date}) as Map<String, dynamic>);

  // ---- AI (서버가 키를 들고 Gemini 에 묻습니다. 앱은 AI 를 직접 부르지 않음) ----

  /// 구간의 쉬어 갈 곳 추천: 무작위 랜드마크 + AI 가 정한 이유·순서. [exclude] 는 방금 본 랜드마크("다른 곳 추천받기").
  Future<SpotPick> getRecommend(int segmentId, {String? exclude}) async {
    final uri = Uri.parse('$baseUrl/bike/segments/$segmentId/recommend')
        .replace(queryParameters: exclude == null ? null : {'exclude': exclude});
    final json = await _send(() => _client.get(uri, headers: {'Accept': 'application/json'}), seconds: 30);
    return SpotPick.fromJson(json as Map<String, dynamic>);
  }

  /// 자전거 일주 질문 → 짧은 답 + 이어서 볼 항목.
  Future<AskAnswer> postAsk(String question) async =>
      AskAnswer.fromJson(await _post('/bike/ask', {'question': question}, seconds: 30) as Map<String, dynamic>);

  /// AI 일정: [message] 에 맞춰 하루 나누기를 짜거나 고칩니다. [current] 는 지금 일정(날마다 끝나는 곳 id 와 한마디).
  /// [auto] 는 화면이 저절로 보낸 말(처음 열 때·조건을 바꿀 때)일 때 true.
  Future<PlanResult> postPlan({
    required String message,
    required int days,
    required int start,
    List<PlanDay> current = const [],
    List<({String role, String text})> history = const [],
    bool auto = false,
  }) async {
    final body = {
      'message': message,
      'days': days,
      'start': start,
      'current': [for (final d in current) {'to_id': d.toId, 'tip': d.tip}],
      'history': [for (final h in history) {'role': h.role, 'text': h.text}],
      'auto': auto,
    };
    // AI 모델 두 개를 차례로 써 볼 수 있어 넉넉히 기다립니다 (웹 plan.js 와 같은 45초).
    return PlanResult.fromJson(await _post('/bike/plan', body, seconds: 45) as Map<String, dynamic>);
  }

  // ---- 관리자 (/bike/admin/...) ----

  /// 관리자 주소 부르기. 웹 admin-api.js 처럼 **예외를 던지지 않고** 상태 코드를 그대로 돌려줍니다
  /// (401·403·409·422 마다 화면이 하는 일이 달라서). 서버에 닿지 못하면 status 0.
  /// [token] 은 로그인으로 받은 관리자 토큰 (앱을 끄면 사라지게 메모리에만 둠 — 웹 sessionStorage 와 같음).
  Future<AdminResponse> admin(String method, String path,
      {Map<String, String>? query, Object? body, String? token, int seconds = 10}) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: (query == null || query.isEmpty) ? null : query);
    final req = http.Request(method, uri)..headers['Accept'] = 'application/json';
    if (token != null) req.headers['Authorization'] = 'Bearer $token';
    if (body != null) {
      req.headers['Content-Type'] = 'application/json; charset=utf-8';
      req.body = jsonEncode(body);
    }
    try {
      final res = await http.Response.fromStream(await _client.send(req).timeout(Duration(seconds: seconds)))
          .timeout(Duration(seconds: seconds));
      Object? data;
      if (res.statusCode != 204 && res.bodyBytes.isNotEmpty) {
        try {
          data = jsonDecode(utf8.decode(res.bodyBytes));
        } on FormatException {
          data = null;
        }
      }
      return AdminResponse(res.statusCode, data);
    } catch (_) {
      return const AdminResponse(0, null);
    }
  }

  // ---- 공통 처리 ----

  Future<dynamic> _get(String path, {Map<String, String>? query}) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: (query == null || query.isEmpty) ? null : query);
    return _send(() => _client.get(uri, headers: {'Accept': 'application/json'}), seconds: 20);
  }

  Future<dynamic> _post(String path, Map<String, dynamic> body, {required int seconds}) {
    final uri = Uri.parse('$baseUrl$path');
    return _send(
      () => _client.post(uri,
          headers: {'Accept': 'application/json', 'Content-Type': 'application/json; charset=utf-8'},
          body: jsonEncode(body)),
      seconds: seconds,
    );
  }

  Future<dynamic> _send(Future<http.Response> Function() request, {required int seconds}) async {
    final http.Response response;
    try {
      response = await request().timeout(Duration(seconds: seconds));
    } catch (_) {
      // 서버가 꺼져 있거나 주소가 틀린 경우. 앱이 죽지 않고 안내 문구를 보여 주게 합니다.
      throw const ApiException('서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.');
    }

    // 한글이 깨지지 않도록 바이트를 직접 UTF-8 로 풉니다.
    final text = utf8.decode(response.bodyBytes);
    if (response.statusCode >= 200 && response.statusCode < 300) {
      try {
        return jsonDecode(text);
      } on FormatException {
        throw const ApiException('서버 응답을 읽을 수 없어요.');
      }
    }
    throw ApiException(_detailOf(text, response.statusCode), statusCode: response.statusCode);
  }

  /// 오류 본문 `{detail: "..."}` 에서 설명을 꺼냅니다. 모양이 다르면 기본 문구.
  String _detailOf(String text, int status) {
    try {
      final json = jsonDecode(text);
      // FastAPI 는 없는 주소에 영어 "Not Found" 를 줍니다. 서버가 아직 그 기능 없이 배포된 경우라 따로 알려 줍니다.
      if (json is Map && json['detail'] == 'Not Found') return '서버에 아직 이 기능이 없어요. (서버를 다시 배포해야 해요)';
      if (json is Map && json['detail'] is String) return json['detail'] as String;
    } catch (_) {}
    if (status == 404) return '찾을 수 없어요.';
    if (status == 503) return '지금은 이 기능을 쓸 수 없어요. 잠시 후 다시 시도해 주세요.';
    return '문제가 생겼어요. (오류 $status)';
  }

  void close() => _client.close();
}
