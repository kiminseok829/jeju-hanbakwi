import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';

import 'support.dart';

/// 한글이 깨지지 않도록 UTF-8 로 응답을 만들어 주는 도우미.
http.Response jsonResponse(Object body, [int status = 200]) => http.Response.bytes(
      utf8.encode(jsonEncode(body)),
      status,
      headers: {'content-type': 'application/json; charset=utf-8'},
    );

void main() {
  test('다섯 주소를 docs/api.md 대로 부르고 모양을 읽는다', () async {
    final seen = <Uri>[];
    final api = ApiClient(
      baseUrl: 'http://fake',
      client: MockClient((req) async {
        seen.add(req.url);
        return switch (req.url.path) {
          '/bike/summary' => jsonResponse(summaryJson()),
          '/bike/segments' => jsonResponse([segmentJson(1, '용두암', '다락쉼터')]),
          '/bike/checkpoints' => jsonResponse([checkpointJson(1, '용두암', ['호텔'])]),
          '/bike/spots' => jsonResponse({'items': [spotJson('S001', 1, '이호테우해변')], 'total': 1}),
          '/bike/packing' => jsonResponse({'items': [packingJson(1, '먹을 것', '귤')], 'total': 1}),
          _ => jsonResponse({'detail': '없음'}, 404),
        };
      }),
    );

    expect((await api.getSummary()).ridingMinutes, 801);
    expect((await api.getSegments()).single.name, '용두암 → 다락쉼터');
    expect((await api.getCheckpoints()).single.tags, ['호텔']);
    expect((await api.getSpots(segment: 1)).single.name, '이호테우해변');
    expect((await api.getPacking()).single.name, '귤');
    expect(seen.firstWhere((u) => u.path == '/bike/spots').queryParameters, {'segment': '1'});
  });

  test('서버 오류는 detail 을 담은 ApiException', () async {
    final api = ApiClient(
      baseUrl: 'http://fake',
      client: MockClient((req) async => jsonResponse({'detail': '구간을 찾을 수 없습니다.'}, 404)),
    );
    await expectLater(
      api.getSegments(),
      throwsA(isA<ApiException>()
          .having((e) => e.message, 'message', '구간을 찾을 수 없습니다.')
          .having((e) => e.statusCode, 'statusCode', 404)),
    );
  });

  test('서버가 꺼져 있으면 연결 안내 문구', () async {
    final api = ApiClient(baseUrl: 'http://fake', client: MockClient((req) async => throw http.ClientException('끊김')));
    await expectLater(
      api.getSummary(),
      throwsA(isA<ApiException>().having((e) => e.statusCode, 'statusCode', isNull)),
    );
  });

  test('JSON 이 아닌 응답도 ApiException 으로', () async {
    final api = ApiClient(baseUrl: 'http://fake', client: MockClient((req) async => http.Response('<html>', 200)));
    await expectLater(api.getSummary(), throwsA(isA<ApiException>()));
  });
}
