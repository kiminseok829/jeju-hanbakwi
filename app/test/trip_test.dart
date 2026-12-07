import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app_scope.dart';
import 'package:jeju_hanbakwi/bike_format.dart';
import 'package:jeju_hanbakwi/controllers/ask_controller.dart';
import 'package:jeju_hanbakwi/controllers/bike_controller.dart';
import 'package:jeju_hanbakwi/controllers/packing_controller.dart';
import 'package:jeju_hanbakwi/models/ai.dart';
import 'package:jeju_hanbakwi/screens/trip_screen.dart';

import 'support.dart';

const _days = [
  PlanDay(day: 1, fromId: 'C1', fromName: '용두암', toId: 'C2', toName: '송악산', km: 21, maxHeight: 24, level: '평지', tip: '몸 풀기'),
  PlanDay(day: 2, fromId: 'C2', fromName: '송악산', toId: 'C1', toName: '용두암', km: 40, maxHeight: 120, level: '오르막'),
];

Widget _app(FakeApi api, Widget child) {
  final bike = BikeController(api: api);
  return AppScope(
    api: api,
    bike: bike,
    packing: PackingController(),
    shell: ShellController(),
    ask: AskController(api: api),
    child: MaterialApp(home: child),
  );
}

void main() {
  test('하루에 달리는 구간: 인증센터 i → i+1 이 구간 i, 10 다음은 1', () {
    expect(daySegments('C1', 'C4'), [1, 2, 3]);
    expect(daySegments('C9', 'C2'), [9, 10, 1]);
    expect(daySegments('C1', 'C1'), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); // 당일 일주
    expect(daySegments('S033', 'C2'), isEmpty);
  });

  testWidgets('전체 루트: 제목 · 지도 · 날짜별 상자 · 저장은 웹에서', (tester) async {
    tester.view.physicalSize = const Size(400, 1400); // 폰처럼 세로로 긴 화면 (상자까지 한 번에)
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(_app(FakeApi(), TripScreen(start: 1, days: _days, date: DateTime(2026, 12, 7))));
    await tester.pumpAndSettle();
    expect(find.text('제주환상자전거길 · 1박 2일'), findsOneWidget);
    expect(find.text('61km · 용두암 출발 · 12/7(월) ~ 12/8(화)'), findsOneWidget);
    expect(find.text('1일차 · 12/7(월)'), findsOneWidget);
    expect(find.text('용두암 → 송악산'), findsOneWidget);
    expect(find.text('40km · 최고 120m · 오르막'), findsOneWidget);
    expect(find.text('몸 풀기'), findsOneWidget);
    expect(find.text('💾 이미지·PDF·GPX 저장 (웹에서)'), findsOneWidget);
  });

  test('서버가 준 그날 길(points)과 쉼터에서 끝나는 날', () {
    final d = PlanDay.fromJson({
      'day': 1, 'from_id': 'C1', 'from_name': '용두암', 'to_id': 'T127860', 'to_name': '금능해수욕장', 'km': 38.9,
      'max_height': 36, 'level': '평지', 'points': [[33.51, 126.51], [33.4, 126.3]],
    });
    expect(d.points, [(33.51, 126.51), (33.4, 126.3)]);
    expect(d.endsMidway, isTrue);
    expect(_days.first.endsMidway, isFalse);
  });

  testWidgets('쉼터에서 끝나는 날이 있어도 지도와 상자가 그려진다', (tester) async {
    tester.view.physicalSize = const Size(400, 1400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    const days = [
      PlanDay(day: 1, fromId: 'C1', fromName: '용두암', toId: 'S001', toName: '이호테우', km: 10, maxHeight: 12, level: '평지',
          points: [(33.51, 126.51), (33.49, 126.45)]),
      PlanDay(day: 2, fromId: 'S001', fromName: '이호테우', toId: 'C1', toName: '용두암', km: 30, maxHeight: 120, level: '오르막'),
    ];
    await tester.pumpWidget(_app(FakeApi(), const TripScreen(start: 1, days: days)));
    await tester.pumpAndSettle();
    expect(tester.takeException(), isNull);
    expect(find.text('용두암 → 이호테우'), findsOneWidget);
    expect(find.text('이호테우 → 용두암'), findsOneWidget);
  });

  testWidgets('서버가 꺼져 있어도 날짜별 상자는 보이고 지도 자리에 다시 시도', (tester) async {
    await tester.pumpWidget(_app(FakeApi(fail: true), const TripScreen(start: 1, days: _days)));
    await tester.pumpAndSettle();
    expect(find.text('다시 시도'), findsOneWidget);
    expect(find.text('용두암 → 송악산'), findsOneWidget);
  });
}
