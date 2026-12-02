import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/widgets/bookmark.dart';
import 'package:jeju_hanbakwi/widgets/elevation_chart.dart';

import 'support.dart';

/// 폰 크기로 앱 전체를 띄웁니다.
Future<FakeApi> pumpApp(WidgetTester tester, {bool fail = false}) async {
  tester.view.physicalSize = const Size(400, 860);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  final api = FakeApi(fail: fail);
  await tester.pumpWidget(BikeApp(api: api));
  await tester.pump(); // 자료 불러오기 끝
  return api;
}

/// 아래 책갈피를 눌러 그 구역으로 넘어갑니다.
Future<void> tapBookmark(WidgetTester tester, String label) async {
  await tester.tap(find.descendant(of: find.byType(BookmarkBar), matching: find.text(label)));
  await tester.pumpAndSettle();
}

/// 지금 올라와 있는 책갈피 이름 (리본이 내려온 칸은 글자가 굵음).
String raisedBookmark(WidgetTester tester) {
  final texts = tester.widgetList<Text>(find.descendant(of: find.byType(BookmarkBar), matching: find.byType(Text)));
  return texts.firstWhere((t) => t.style?.fontWeight == FontWeight.w700).data!;
}

/// 한 장짜리 세로 스크롤 (슬라이드·구간 칩처럼 가로로 넘기는 것은 빼고).
Finder get pageScroll =>
    find.byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.down).first;

/// [finder] 가 보일 때까지 손으로 내리듯 넘깁니다.
Future<void> scrollTo(WidgetTester tester, Finder finder) async {
  await tester.scrollUntilVisible(finder, 300, scrollable: pageScroll);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('한 장에 다섯 구역이 모두 이어져 있다 (책갈피를 누르지 않고 손으로 끝까지)', (tester) async {
    await pumpApp(tester);
    expect(raisedBookmark(tester), '홈');
    // 각 구역의 내용이 같은 화면 안에 모두 있습니다.
    for (final title in ['옷은 챙겼는데, 귤은요?', '한눈에 보는 오르막', '달리다 쉬어 가기 좋은 곳', '인증센터 근처에서 묵기']) {
      expect(find.text(title, skipOffstage: false), findsOneWidget);
    }
    // 손으로 끝까지 넘기면 마지막 글과 "숙소" 책갈피.
    await scrollTo(tester, find.text('— 끝 · 즐거운 일주 되세요 🚲 —'));
    await tester.drag(pageScroll, const Offset(0, -2000));
    await tester.pumpAndSettle();
    expect(raisedBookmark(tester), '숙소');
  });

  testWidgets('손으로 넘기면 지금 읽는 구역의 책갈피가 올라온다', (tester) async {
    await pumpApp(tester);
    // "02 · 준비물" 표지를 화면 위에서 100 되는 곳까지 끌어올립니다(읽는 줄 30% 보다 위).
    await scrollTo(tester, find.text('02 · 준비물'));
    final dy = tester.getTopLeft(find.text('02 · 준비물')).dy;
    await tester.drag(pageScroll, Offset(0, -(dy - 100)));
    await tester.pumpAndSettle();
    expect(raisedBookmark(tester), '준비물');
  });

  testWidgets('책갈피를 누르면 그 구역으로 넘어가고, 그 책갈피가 올라온다', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '쉼터');
    expect(raisedBookmark(tester), '쉼터');
    // 쉼터 구역 제목이 화면 위쪽에 와 있습니다.
    final y = tester.getTopLeft(find.text('달리다 쉬어 가기 좋은 곳')).dy;
    expect(y, inInclusiveRange(0, 200));

    await tapBookmark(tester, '홈');
    expect(raisedBookmark(tester), '홈');
    expect(tester.getTopLeft(find.text('234km')).dy, lessThan(860));
  });

  testWidgets('홈: 요약 숫자와 일정 고르기', (tester) async {
    await pumpApp(tester);
    expect(find.text('234km'), findsOneWidget);
    expect(find.text('약 13시간 21분'), findsOneWidget);
    // 가장 높은 곳이 있는 구간 이름 (같은 이름이 코스·숙소 구역에도 있어 요약 상자 안에서 찾음)
    expect(
      find.descendant(of: find.ancestor(of: find.text('165m'), matching: find.byType(Card)), matching: find.text('다락쉼터 → 송악산')),
      findsOneWidget,
    );

    expect(find.textContaining('하루 평균 약 78km'), findsOneWidget);
    await scrollTo(tester, find.text('4박 5일'));
    await tester.tap(find.text('4박 5일'));
    await tester.pump();
    expect(find.textContaining('하루 평균 약 47km'), findsOneWidget);
  });

  testWidgets('서버가 꺼져 있어도 죽지 않고 "다시 시도" 로 살아난다', (tester) async {
    final api = await pumpApp(tester, fail: true);
    expect(find.text('다시 시도'), findsOneWidget);
    api.fail = false;
    await tester.tap(find.text('다시 시도'));
    await tester.pump();
    await tester.pump();
    expect(find.text('234km'), findsOneWidget);
  });

  testWidgets('준비물: 체크하면 진행 글, "의외로 필요한 것만" 으로 거르기', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '준비물');
    expect(find.text('챙긴 것 0 / 3'), findsOneWidget);
    await tester.tap(find.text('물통'));
    await tester.pump();
    expect(find.text('챙긴 것 1 / 3'), findsOneWidget);

    await tester.tap(find.text('의외로 필요한 것만'));
    await tester.pump();
    expect(find.text('물통'), findsNothing);
    expect(find.text('귤 3~4개'), findsOneWidget);
  });

  testWidgets('코스: 가파른 곳 경고, "쉬어 갈 곳" 을 누르면 쉼터 구역으로 넘어간다', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '코스·경사');
    expect(find.textContaining('가장 가파른 곳: 4~5km 지점 +26m', skipOffstage: false), findsOneWidget);

    await scrollTo(tester, find.text('📸 쉬어 갈 곳 3곳 보기'));
    await tester.tap(find.text('📸 쉬어 갈 곳 3곳 보기'));
    await tester.pumpAndSettle();
    expect(raisedBookmark(tester), '쉼터');
    // 1구간의 대표(featured) 한 곳 + 더보기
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
    await tapBookmark(tester, '코스·경사');
    expect(find.text('그래프를 누르면 그 구간 카드로 가요'), findsOneWidget);
    final chart = tester.getRect(find.byType(LoopProfileChart));
    await tester.tapAt(Offset(chart.left + 2, chart.center.dy)); // 그래프 왼쪽 끝 = 1구간
    await tester.pumpAndSettle();
    expect(find.text('용두암 → 다락쉼터 · 21km · 최고 24m'), findsOneWidget);
  });

  testWidgets('쉼터: 등록된 곳이 없는 구간은 고를 수 없다', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '쉼터');
    // 구간 칩은 가로로 넘치는 줄이라, 화면 밖에 미리 만들어 둔 칩까지 찾습니다(skipOffstage: false).
    final chip = tester.widget<ChoiceChip>(find.ancestor(
      of: find.text('송악산 → 용두암 0', skipOffstage: false),
      matching: find.byType(ChoiceChip, skipOffstage: false),
    ));
    expect(chip.onSelected, isNull);
  });

  testWidgets('숙소: 해시태그로 거르기와 누적 거리', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '숙소');
    expect(find.text('출발·도착 · 0 / 234km'), findsOneWidget);
    await tester.tap(find.widgetWithText(ChoiceChip, '#게스트하우스'));
    await tester.pump();
    expect(find.text('용두암 인증센터', skipOffstage: false), findsNothing);
    expect(find.text('다락쉼터 인증센터', skipOffstage: false), findsOneWidget);
    expect(find.text('용두암 → 다락쉼터 · 누적 21km', skipOffstage: false), findsOneWidget);
  });

  testWidgets('넓은 화면(크롬)에서도 같은 책갈피 막대', (tester) async {
    tester.view.physicalSize = const Size(1200, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(BikeApp(api: FakeApi()));
    await tester.pump();
    expect(find.byType(BookmarkBar), findsOneWidget);
  });
}

