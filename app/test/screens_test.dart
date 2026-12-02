import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';

import 'support.dart';

/// 폰 크기(하단 탭)로 앱 전체를 띄웁니다.
Future<FakeApi> pumpApp(WidgetTester tester, {bool fail = false}) async {
  tester.view.physicalSize = const Size(400, 860);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  final api = FakeApi(fail: fail);
  await tester.pumpWidget(BikeApp(api: api));
  await tester.pump(); // 자료 불러오기 끝
  return api;
}

/// 지금 보이는 탭의 세로 스크롤을 [finder] 가 보일 때까지 내립니다. (슬라이드·구간 칩처럼 가로로 넘기는 것은 건너뜀)
Future<void> scrollTo(WidgetTester tester, Finder finder) => tester.scrollUntilVisible(
      finder,
      200,
      scrollable: find.byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.down).first,
    );

Future<void> goTab(WidgetTester tester, String label) async {
  await tester.tap(find.descendant(of: find.byType(NavigationBar), matching: find.text(label)));
  await tester.pump();
}

void main() {
  testWidgets('홈: 요약 숫자와 일정 고르기', (tester) async {
    await pumpApp(tester);
    expect(find.text('234km'), findsOneWidget);
    expect(find.text('약 13시간 21분'), findsOneWidget);
    expect(find.text('다락쉼터 → 송악산'), findsOneWidget); // 가장 높은 곳이 있는 구간 이름

    // 기본은 2박 3일 → 4박 5일을 누르면 하루 거리가 바뀝니다.
    expect(find.textContaining('하루 평균 약 78km'), findsOneWidget);
    await scrollTo(tester, find.text('4박 5일'));
    await tester.tap(find.text('4박 5일'));
    await tester.pump();
    expect(find.textContaining('하루 평균 약 47km'), findsOneWidget);
  });

  testWidgets('서버가 꺼져 있어도 죽지 않고 "다시 시도" 로 살아난다', (tester) async {
    final api = await pumpApp(tester, fail: true);
    expect(find.text('다시 시도'), findsWidgets);
    api.fail = false;
    await tester.tap(find.text('다시 시도').first);
    await tester.pump();
    await tester.pump();
    expect(find.text('234km'), findsOneWidget);
  });

  testWidgets('준비물: 체크하면 진행 글, "의외로 필요한 것만" 으로 거르기', (tester) async {
    await pumpApp(tester);
    await goTab(tester, '준비물');
    expect(find.text('챙긴 것 0 / 3'), findsOneWidget);
    await tester.tap(find.text('물통'));
    await tester.pump();
    expect(find.text('챙긴 것 1 / 3'), findsOneWidget);

    await tester.tap(find.text('의외로 필요한 것만'));
    await tester.pump();
    expect(find.text('물통'), findsNothing);
    expect(find.text('귤 3~4개'), findsOneWidget);
  });

  testWidgets('코스: 구간 카드, 가파른 곳 경고, "쉬어 갈 곳" 으로 쉼터 탭 이동', (tester) async {
    await pumpApp(tester);
    await goTab(tester, '코스·경사');
    expect(find.text('용두암 → 다락쉼터'), findsOneWidget);
    expect(find.textContaining('가장 가파른 곳: 4~5km 지점 +26m'), findsOneWidget);

    await tester.tap(find.text('📸 쉬어 갈 곳 3곳 보기'));
    await tester.pump();
    // 쉼터 탭: 1구간의 대표(featured) 한 곳 + 더보기
    expect(find.text('애월 한담'), findsOneWidget);
    expect(find.text('이호테우해변'), findsNothing);
    expect(find.text('사진: 홍길동 · CC BY-SA 4.0'), findsOneWidget);
    await scrollTo(tester, find.text('이 구간 명소 2곳 더보기 ▾'));
    await tester.tap(find.text('이 구간 명소 2곳 더보기 ▾'));
    await tester.pump();
    await scrollTo(tester, find.text('이호테우해변'));
    expect(find.text('이호테우해변'), findsOneWidget);
  });

  testWidgets('코스: 그래프를 누르면 그 구간을 알려 준다', (tester) async {
    await pumpApp(tester);
    await goTab(tester, '코스·경사');
    expect(find.text('그래프를 누르면 그 구간 카드로 가요'), findsOneWidget);
    // 그래프 왼쪽 끝 = 1구간
    final chart = tester.getRect(find.byType(CustomPaint).at(1));
    await tester.tapAt(Offset(chart.left + 2, chart.center.dy));
    await tester.pumpAndSettle();
    expect(find.text('용두암 → 다락쉼터 · 21km · 최고 24m'), findsOneWidget);
  });

  testWidgets('쉼터: 등록된 곳이 없는 구간은 고를 수 없다', (tester) async {
    await pumpApp(tester);
    await goTab(tester, '쉼터');
    // 구간 칩은 가로로 넘치는 줄이라, 화면 밖에 미리 만들어 둔 칩까지 찾습니다(skipOffstage: false).
    final chip = tester.widget<ChoiceChip>(find.ancestor(
      of: find.text('송악산 → 용두암 0', skipOffstage: false),
      matching: find.byType(ChoiceChip, skipOffstage: false),
    ));
    expect(chip.onSelected, isNull);
  });

  testWidgets('숙소: 해시태그로 거르기와 누적 거리', (tester) async {
    await pumpApp(tester);
    await goTab(tester, '숙소');
    expect(find.text('출발·도착 · 0 / 234km'), findsOneWidget);
    await tester.tap(find.widgetWithText(ChoiceChip, '#게스트하우스'));
    await tester.pump();
    expect(find.text('용두암 인증센터'), findsNothing);
    expect(find.text('다락쉼터 인증센터'), findsOneWidget);
    expect(find.text('용두암 → 다락쉼터 · 누적 21km'), findsOneWidget);
  });

  testWidgets('넓은 화면(크롬)은 왼쪽 메뉴', (tester) async {
    tester.view.physicalSize = const Size(1200, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(BikeApp(api: FakeApi()));
    await tester.pump();
    expect(find.byType(NavigationRail), findsOneWidget);
    expect(find.byType(NavigationBar), findsNothing);
  });
}
