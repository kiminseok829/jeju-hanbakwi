import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app_scope.dart';
import 'package:jeju_hanbakwi/bike_format.dart';
import 'package:jeju_hanbakwi/controllers/ask_controller.dart';
import 'package:jeju_hanbakwi/controllers/bike_controller.dart';
import 'package:jeju_hanbakwi/controllers/packing_controller.dart';
import 'package:jeju_hanbakwi/models/ai.dart';
import 'dart:convert';
import 'dart:typed_data';

import 'package:jeju_hanbakwi/file_share.dart';
import 'package:jeju_hanbakwi/screens/trip_screen.dart';
import 'package:jeju_hanbakwi/trip_export.dart';

import 'support.dart';

const _days = [
  PlanDay(day: 1, fromId: 'C1', fromName: '용두암', toId: 'C2', toName: '송악산', km: 21, maxHeight: 24, level: '평지', tip: '몸 풀기'),
  PlanDay(day: 2, fromId: 'C2', fromName: '송악산', toId: 'C1', toName: '용두암', km: 40, maxHeight: 120, level: '오르막'),
];

/// 가짜 공유창: 무엇을 내보냈는지 적어 둠
class _FakeSharer implements FileSharer {
  final shared = <(String, String, Uint8List)>[];
  bool ok = true;
  @override
  Future<bool> share(Uint8List bytes, String name, String mime) async {
    shared.add((name, mime, bytes));
    return ok;
  }
}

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

  test('GPX: 날마다 출발 점 + 그날 길, 글자는 XML 로 바꿔 씀 (웹 makeGpx 와 같은 모양)', () {
    final segs = {1: [(33.5, 126.5), (33.4, 126.3)], 2: [(33.3, 126.2), (33.2, 126.4)]};
    const days = [
      PlanDay(day: 1, fromId: 'C1', fromName: 'A&B', toId: 'C2', toName: '송악산', km: 21, maxHeight: 24, level: '평지'),
      // 서버가 준 그날 길이 있으면 그것을 씀
      PlanDay(day: 2, fromId: 'C2', fromName: '송악산', toId: 'C1', toName: '용두암', km: 40.5, maxHeight: 9, level: '평지',
          points: [(33.25, 126.25), (33.5, 126.5)]),
    ];
    final gpx = tripGpx(days, segs, '제주 <일주>');
    expect(gpx.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), isTrue);
    expect(RegExp('<trk>').allMatches(gpx).length, 2);
    expect(gpx, contains('A&amp;B'));
    expect(gpx, contains('제주 &lt;일주&gt;'));
    expect(gpx, contains('<wpt lat="33.50000" lon="126.50000"><name>1일차 출발 · A&amp;B</name></wpt>'));
    expect(gpx, contains('<name>2일차 송악산 → 용두암 (40.5km)</name>'));
    expect(gpx, contains('<trkpt lat="33.25000" lon="126.25000"></trkpt>'));
    expect(gpx, isNot(contains('lat="33.30000"'))); // 2일차는 구간 길 대신 서버가 준 길
    expect(tripFileBase(3), '자전거탄제주_2박3일');
  });

  testWidgets('저장: GPX 를 누르면 폰 공유창으로 파일을 넘기고 안내 글', (tester) async {
    tester.view.physicalSize = const Size(400, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final sharer = _FakeSharer();
    await tester.pumpWidget(_app(FakeApi(), TripScreen(start: 1, days: _days, sharer: sharer)));
    await tester.pumpAndSettle();
    await tester.tap(find.text('🧭 GPX'));
    await tester.pumpAndSettle();
    expect(sharer.shared.single.$1, '자전거탄제주_1박2일.gpx');
    expect(sharer.shared.single.$2, 'application/gpx+xml');
    expect(utf8.decode(sharer.shared.single.$3), contains('<gpx version="1.1"'));
    expect(find.textContaining('GPX 파일을 만들었어요'), findsOneWidget);

    sharer.ok = false; // 공유창을 못 띄우면 안내
    await tester.tap(find.text('🧭 GPX'));
    await tester.pumpAndSettle();
    expect(find.text('공유창을 열지 못했어요. 잠시 뒤 다시 해 주세요.'), findsOneWidget);
  });

  testWidgets('저장: 이미지 — 제목·지도·상자 한 장을 PNG 로 찍어 공유창에', (tester) async {
    tester.view.physicalSize = const Size(400, 1600);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final sharer = _FakeSharer();
    await tester.pumpWidget(_app(FakeApi(), TripScreen(start: 1, days: _days, sharer: sharer)));
    await tester.pumpAndSettle();
    // 그림 찍기(toImage)는 진짜 시간이 흘러야 끝나서 runAsync 안에서
    await tester.runAsync(() async {
      await tester.tap(find.text('🖼️ 이미지'));
      for (var i = 0; i < 50 && sharer.shared.isEmpty; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 20));
      }
    });
    await tester.pumpAndSettle();
    final (name, mime, bytes) = sharer.shared.single;
    expect(name, '자전거탄제주_1박2일.png');
    expect(mime, 'image/png');
    expect(bytes.sublist(1, 4), utf8.encode('PNG')); // PNG 파일 머리
    expect(find.textContaining('이미지를 만들었어요'), findsOneWidget);
  });

  test('PDF: 그림 한 장을 A4 한 쪽 PDF 로', () async {
    // 1×1 투명 PNG
    final png = base64Decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==');
    final pdf = await tripPdf(png, title: '제주 일주');
    expect(utf8.decode(pdf.sublist(0, 5)), '%PDF-');
    expect(RegExp(r'/Type\s*/Page[^s]').allMatches(latin1.decode(pdf)).length, 1); // 한 쪽
  });

  testWidgets('전체 루트: 제목 · 지도 · 날짜별 상자 · 저장 버튼', (tester) async {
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
    expect(find.text('💾 저장하기'), findsOneWidget);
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
