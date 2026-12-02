// 서버와 통하는 유일한 문: 화면과 컨트롤러는 http 를 직접 부르지 않고 여기 메서드만 씁니다.
// 새 서버 주소를 쓰려면 docs/api.md 를 먼저 고치고 이 파일에 메서드를 하나 더하세요.

import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config.dart';
import '../models/bike.dart';

/// 서버가 돌려준 오류(또는 서버에 닿지 못한 상황)를 한국어 메시지로 담습니다.
class ApiException implements Exception {
  final String message;
  final int? statusCode; // 서버에 닿지 못했으면 null

  const ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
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

  // ---- 공통 처리 ----

  Future<dynamic> _get(String path, {Map<String, String>? query}) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: (query == null || query.isEmpty) ? null : query);
    final http.Response response;
    try {
      response = await _client.get(uri, headers: {'Accept': 'application/json'}).timeout(const Duration(seconds: 20));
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
      if (json is Map && json['detail'] is String) return json['detail'] as String;
    } catch (_) {}
    if (status == 404) return '찾을 수 없어요.';
    if (status == 503) return '지금은 이 기능을 쓸 수 없어요. 잠시 후 다시 시도해 주세요.';
    return '문제가 생겼어요. (오류 $status)';
  }

  void close() => _client.close();
}
