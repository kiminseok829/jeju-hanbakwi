import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/controllers/wind_controller.dart';
import 'package:jeju_hanbakwi/models/wind.dart';
import 'package:jeju_hanbakwi/screens/wind_screen.dart';
import 'package:jeju_hanbakwi/wind_format.dart';

import 'screens_test.dart' show pumpApp;
import 'support.dart';

void main() {
  test('지도 이름표: 섬 바깥쪽으로, 가까운 두 곳(함덕·김녕)도 겹치지 않고, 지도 밖으로 안 나감', () {
    const box = Size(300, 200), tag = Size(60, 22), center = Offset(150, 100);
    // 북쪽 해안의 아주 가까운 두 점
    final r = placeLabels([(const Offset(200, 40), tag), (const Offset(212, 44), tag)], center, box);
    expect(r[0].overlaps(r[1]), isFalse);
    for (final x in r) {
      expect(x.left >= 4 && x.top >= 4 && x.right <= 296 && x.bottom <= 196, isTrue, reason: '$x');
    }
    // 비워 둘 위쪽(하늘)에 걸리면 섬 안쪽(아래)으로 뒤집음
    final flipped = placeLabels([(const Offset(200, 40), tag)], center, box, top: 44);
    expect(flipped.first.top, greaterThan(40));
    // 하나뿐이면 점에서 바깥쪽(위)으로
    final one = placeLabels([(const Offset(150, 60), tag)], center, box);
    expect(one.first.bottom, lessThan(60));
  });

  group('계산 (웹 wind-core.js 와 같은 규칙)', () {
    test('날짜는 한국 날짜로 오늘부터 7일', () {
      // UTC 12/6 16시 = 한국 12/7 01시 → 첫날은 12/7(월)
      final d = dateChoices(DateTime.utc(2026, 12, 6, 16));
      expect(d.length, 7);
      expect(d.first, (value: '2026-12-07', label: '12/7(월)'));
      expect(d.last.value, '2026-12-13');
    });

    test('말풍선 네 줄 · 돌풍이 없으면 그 줄은 빈칸', () {
      final w = BikeWind.fromJson(windJson);
      final b = bubbleText(w);
      expect(b.head, '💨 남동풍 7.6m/s');
      expect(b.gust, '순간 최대 14.8m/s');
      expect(b.rel, startsWith('이 구간은 옆바람이에요'));
      expect(b.sub, '09~18시 평균 · 꽤 센 바람 · 🌧️ 비 9.3mm');
      expect(bubbleText(BikeWind.fromJson({...windJson, 'gust_ms': null})).gust, '');
    });

    test('바람 입자는 바람이 가는 쪽으로 (북풍이면 아래로)', () {
      final v = flowVector(0, 5);
      expect(v.dx.abs() < 1e-9, isTrue);
      expect(v.dy, greaterThan(0));
    });

    test('오늘 날씨 한 줄 · 출처', () {
      expect(todayLine(BikeWind.fromJson(windJson)), '비 20°C · 바람 8m/s');
      expect(sourceNote('open-meteo-kma'), startsWith('기상청 KMA 모델 예보'));
    });

    test('지도 좌표: 상자 안에 들어가고, 누른 곳에서 가장 가까운 구간', () {
      final xy = projectRoute(BikeRoute.fromJson(routeJson).segments, 300, 200);
      for (final pts in xy.values) {
        for (final (x, y) in pts) {
          expect(x >= 0 && x <= 300 && y >= 0 && y <= 200, isTrue);
        }
      }
      final (x, y) = xy[2]!.first;
      expect(nearestSegment(xy, x + 1, y + 30), 2);
      expect(nearestSegment(xy, -500, -500), isNull);
    });
  });

  test('컨트롤러: 구간을 고르면 그 구간·날짜로 다시 묻는다', () async {
    final api = FakeApi();
    final c = WindController(api: api, now: DateTime.utc(2026, 12, 6, 16));
    await c.begin();
    expect(c.route!.segments.length, 3);
    expect(c.wind!.segmentId, 1);
    c.pickSegment(2);
    await Future<void>.delayed(Duration.zero);
    expect(api.windCalls.last, (2, '2026-12-07'));
    c.pickDate(1);
    await Future<void>.delayed(Duration.zero);
    expect(api.windCalls.last, (2, '2026-12-08'));
  });

  test('컨트롤러: 서버가 꺼져 있으면 오류 글, 화면은 그대로', () async {
    final c = WindController(api: FakeApi(fail: true));
    await c.begin();
    expect(c.error, contains('서버에 연결할 수 없어요'));
    expect(c.routeError, isNotNull);
    final today = TodayWeatherController(api: FakeApi(fail: true));
    await today.load();
    expect(today.line, '날씨 정보 없음');
  });

  testWidgets('홈: 오늘 날씨 카드 → 구간 바람 보기, 말풍선과 출처', (tester) async {
    await pumpApp(tester);
    await tester.pump(); // 홈이 그려진 뒤 날씨 카드가 따로 불러옴
    expect(find.text('비 20°C · 바람 8m/s'), findsOneWidget);
    await tester.tap(find.text('오늘 제주시'));
    await tester.pumpAndSettle();
    expect(find.byType(WindScreen), findsOneWidget);
    expect(find.text('💨 남동풍 7.6m/s'), findsOneWidget);
    expect(find.textContaining('Open-Meteo 예보'), findsOneWidget);
    expect(find.text('남동풍 8m/s'), findsOneWidget); // 나침반
    // 날짜 칩을 누르면 그날로 다시 묻는다
    await tester.tap(find.byType(ChoiceChip).at(1));
    await tester.pumpAndSettle();
    expect(find.byType(WindScreen), findsOneWidget);
  });
}
