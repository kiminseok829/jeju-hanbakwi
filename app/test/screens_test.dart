import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/app.dart';
import 'package:jeju_hanbakwi/brand.dart';
import 'package:jeju_hanbakwi/screens/plan_screen.dart';
import 'package:jeju_hanbakwi/widgets/ai_bits.dart';
import 'package:jeju_hanbakwi/widgets/bookmark.dart';
import 'package:jeju_hanbakwi/widgets/elevation_chart.dart';
import 'package:jeju_hanbakwi/widgets/packing_art.dart';
import 'package:jeju_hanbakwi/widgets/slide_art.dart';

import 'support.dart';

/// 폰 크기로 앱 전체를 띄웁니다.
/// 폰의 "애니메이션 줄이기" 를 켠 상태로 띄웁니다: 준비물 그림처럼 계속 움직이는 것이 있으면
/// pumpAndSettle(움직임이 멈출 때까지 기다리기)이 끝나지 않기 때문입니다. 움직임은 아래 따로 시험합니다.
Future<FakeApi> pumpApp(WidgetTester tester, {bool fail = false, bool motion = false}) async {
  tester.view.physicalSize = const Size(400, 860);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  if (!motion) {
    tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
  }
  final api = FakeApi(fail: fail);
  await tester.pumpWidget(BikeApp(api: api));
  await tester.pump(); // 자료 불러오기 끝
  return api;
}

/// 아래 책갈피를 눌러 그 장을 펼칩니다.
Future<void> tapBookmark(WidgetTester tester, String label) async {
  await tester.tap(find.descendant(of: find.byType(BookmarkBar), matching: find.text(label)));
  await tester.pumpAndSettle();
}

/// 지금 리본이 내려온 책갈피 이름 (리본이 내려온 칸은 글자가 굵음).
String raisedBookmark(WidgetTester tester) {
  final texts = tester.widgetList<Text>(find.descendant(of: find.byType(BookmarkBar), matching: find.byType(Text)));
  return texts.firstWhere((t) => t.style?.fontWeight == FontWeight.w700).data!;
}

/// 지금 펼친 장의 세로 스크롤 (슬라이드·구간 칩처럼 가로로 넘기는 것은 빼고).
Finder get pageScroll => find.byWidgetPredicate((w) => w is Scrollable && w.axisDirection == AxisDirection.down).first;

/// [finder] 가 보일 때까지 지금 장을 손으로 내리듯 넘깁니다.
Future<void> scrollTo(WidgetTester tester, Finder finder) async {
  await tester.scrollUntilVisible(finder, 300, scrollable: pageScroll);
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('옆으로 밀면 다음 장이 펼쳐지고 책갈피가 따라온다', (tester) async {
    await pumpApp(tester);
    expect(raisedBookmark(tester), '홈');
    // 슬라이드(가로로 넘기는 상자)가 아닌 곳을 밉니다: 화면 아래쪽
    await tester.dragFrom(const Offset(380, 700), const Offset(-300, 0));
    await tester.pumpAndSettle();
    expect(raisedBookmark(tester), '준비물');
    expect(find.text('옷은 챙겼는데, 귤은요?'), findsOneWidget);
  });

  testWidgets('장 끝의 "다음 장" 을 누르면 다음 장, 마지막 장은 "끝"', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '쉼터');
    await scrollTo(tester, find.text('다음 장'));
    await tester.tap(find.text('다음 장'));
    await tester.pumpAndSettle();
    expect(raisedBookmark(tester), '숙소');
    await scrollTo(tester, find.text('— 끝 · 즐거운 일주 되세요 🚲 —'));
    expect(find.text('다음 장'), findsNothing);
  });

  testWidgets('책갈피를 누르면 그 장이 펼쳐지고, 다른 장에 다녀와도 읽던 자리가 남는다', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '쉼터');
    expect(raisedBookmark(tester), '쉼터');
    expect(find.text('달리다 쉬어 가기 좋은 곳'), findsOneWidget);

    await tapBookmark(tester, '준비물');
    await scrollTo(tester, find.text('예비 튜브'));
    final y = tester.getTopLeft(find.text('예비 튜브')).dy;
    await tapBookmark(tester, '홈');
    await tapBookmark(tester, '준비물');
    expect(tester.getTopLeft(find.text('예비 튜브')).dy, y);
  });

  testWidgets('퀵메뉴(＋): 펼쳐서 고르면 그 장으로, "맨 위로" 는 지금 장을 맨 위로', (tester) async {
    await pumpApp(tester);
    expect(find.text('📸 쉼터'), findsNothing); // 처음에는 접혀 있음
    await tester.tap(find.text('＋'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('📸 쉼터'));
    await tester.pumpAndSettle();
    expect(raisedBookmark(tester), '쉼터');
    expect(find.text('📸 쉼터'), findsNothing); // 고르면 닫힘

    // 시험 자료로 충분히 긴 장: 코스·경사 (그래프 + 표 + 구간 카드)
    await tapBookmark(tester, '코스·경사');
    final title = find.text(Brand.profileTitle);
    final top = tester.getTopLeft(title).dy;
    await tester.dragFrom(const Offset(200, 500), const Offset(0, -600));
    await tester.pumpAndSettle();
    expect(tester.getTopLeft(title).dy, lessThan(top));
    await tester.tap(find.text('＋'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('⬆ 맨 위로'));
    await tester.pumpAndSettle();
    expect(tester.getTopLeft(title).dy, top);
  });

  testWidgets('AI 버튼은 어느 장에서나 떠 있다', (tester) async {
    await pumpApp(tester);
    for (final label in ['홈', '준비물', '코스·경사', '쉼터', '숙소']) {
      await tapBookmark(tester, label);
      expect(find.byType(AiFab), findsOneWidget, reason: label);
    }
  });

  testWidgets('홈 맨 위 AI 검색창: 물으면 답과 "이어서 보기", 누르면 그 장으로', (tester) async {
    final api = await pumpApp(tester);
    expect(find.byType(AiSearchBar), findsOneWidget);
    await tester.enterText(find.descendant(of: find.byType(AiSearchBar), matching: find.byType(TextField)), '얼마나 힘들어?');
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await tester.pumpAndSettle();
    expect(api.asked, ['얼마나 힘들어?']);
    expect(find.textContaining('가장 힘든 곳은'), findsOneWidget);
    expect(find.textContaining('AI 답변 · 가짜-모델'), findsOneWidget);

    // 쉼터 항목 → 창이 닫히고 쉼터 장의 2구간
    await tester.tap(find.text('협재해수욕장').last);
    await tester.pumpAndSettle();
    expect(raisedBookmark(tester), '쉼터');
    expect(find.text('협재해수욕장'), findsOneWidget);
  });

  testWidgets('예시 질문을 누르면 바로 묻는다', (tester) async {
    final api = await pumpApp(tester);
    await tester.tap(find.text('쉬어 가기 좋은 해변 추천해줘').first);
    await tester.pumpAndSettle();
    expect(api.asked, ['쉬어 가기 좋은 해변 추천해줘']);
  });

  testWidgets('AI 버튼 → 질문 창, 서버가 꺼져 있으면 안내와 "다시 시도"', (tester) async {
    final api = await pumpApp(tester);
    api.fail = true;
    await tester.tap(find.byType(AiFab));
    await tester.pumpAndSettle();
    await tester.tap(find.text('얼마나 힘들어?').last);
    await tester.pumpAndSettle();
    expect(find.text('서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.'), findsOneWidget);
    api.fail = false;
    await tester.tap(find.text('다시 시도'));
    await tester.pumpAndSettle();
    expect(find.textContaining('가장 힘든 곳은'), findsOneWidget);
  });

  testWidgets('홈 "AI로 일정 짜기" 는 고르기 전에도 보이고, 고른 일정으로 AI 일정 창을 연다', (tester) async {
    final api = await pumpApp(tester);
    await scrollTo(tester, find.text('AI로 일정 짜기'));
    expect(find.text('2박 3일 · 날마다 어디까지 갈지 AI 가 짜 줘요'), findsOneWidget);
    await tester.tap(find.text('1박 2일'));
    await tester.pump();
    await tester.tap(find.text('AI로 일정 짜기'));
    await tester.pumpAndSettle();
    expect(find.byType(PlanScreen), findsOneWidget);
    expect(api.planCalls.single, containsPair('days', 2));
    expect(api.planCalls.single, containsPair('auto', true));
    expect(find.text('1박 2일 일정, 어떻게 달려 볼까요?'), findsOneWidget);
  });

  testWidgets('AI 일정: 대화로 고치면 미리보기가 바뀌고, 떠 있는 AI 버튼은 대화칸으로', (tester) async {
    final api = await pumpApp(tester);
    await scrollTo(tester, find.text('AI로 일정 짜기'));
    await tester.tap(find.text('1박 2일'));
    await tester.pump();
    await tester.tap(find.text('AI로 일정 짜기'));
    await tester.pumpAndSettle();
    expect(find.text('용두암 → 다락쉼터', skipOffstage: false), findsNothing);
    expect(find.text('용두암 → 송악산', skipOffstage: false), findsOneWidget);

    await tester.ensureVisible(find.text('하루 더 늘려줘'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('하루 더 늘려줘'));
    await tester.pumpAndSettle();
    expect(api.planCalls.last, containsPair('auto', false));
    expect(api.planCalls.last, containsPair('current', 2)); // 지금 일정을 함께 보냄
    expect(find.text('용두암 → 다락쉼터', skipOffstage: false), findsOneWidget);
    expect(find.text('2박 3일로 나눴어요.'), findsOneWidget);

    // 떠 있는 AI 버튼 → 대화칸에 커서
    await tester.tap(find.byType(AiFab));
    await tester.pumpAndSettle();
    final field = tester.widget<TextField>(find.widgetWithText(TextField, '예: 둘째 날 좀 짧게 해줘'));
    expect(field.focusNode!.hasFocus, isTrue);
  });

  testWidgets('홈 첫 슬라이드: 제주 환상자전거길 코스 안내도와 출처', (tester) async {
    await pumpApp(tester);
    expect(
      find.byWidgetPredicate(
        (w) => w is Image && w.image is AssetImage && (w.image as AssetImage).assetName == 'assets/course_map.png',
      ),
      findsOneWidget,
    );
    expect(find.text('코스 안내도: 제주특별자치도'), findsOneWidget);
    expect(find.text('바다를 끼고 달리는 234km'), findsOneWidget);
    // 밝은 지도 슬라이드: 지도 위에 투명 → 아래 색 그라데이션을 덮어 제목 칸 색으로 물들게(웹과 같음), 제목은 흰 글씨
    final title = tester.widget<Text>(find.text('바다를 끼고 달리는 234km'));
    expect(title.style!.color, Colors.white);
    final bottom = Color(Brand.slides[0].sky[2]);
    final cover = tester.widgetList<DecoratedBox>(find.byType(DecoratedBox)).where((d) {
      final g = (d.decoration as BoxDecoration).gradient;
      return g is LinearGradient && g.colors.last == bottom && g.colors.first.a == 0;
    });
    expect(cover, isNotEmpty);
    expect(Brand.slides[0].sky[2], Brand.slides[2].sky[2]); // 1·2·3번 아래 색이 같은 청록
  });

  test('밝은 바탕 슬라이드는 지도 두 장(map · plan)뿐', () {
    expect([for (final s in Brand.slides) SlideArt.isLight(s.art)], [true, true, false, false]);
  });

  testWidgets('홈 슬라이드: 넘기면 AI 일정 예시 → 바람 → 귤, AI 일정 슬라이드를 누르면 3박 4일로 AI 일정 창', (tester) async {
    final api = await pumpApp(tester);
    // 지금 보이는 슬라이드 그림을 왼쪽으로 밀어 다음 장으로
    Future<void> next() async {
      await tester.drag(find.byType(SlideArt).hitTestable().first, const Offset(-300, 0));
      await tester.pumpAndSettle();
    }

    expect(find.text(Brand.slides.first.title), findsOneWidget);
    await next();
    expect(find.text('3박 4일이면, AI가 이렇게 나눠요'), findsOneWidget);
    await next();
    expect(find.text('바람이 일정을 바꿔요'), findsOneWidget);
    expect(find.bySemanticsLabel(RegExp('맞바람을 뚫고')), findsOneWidget);
    await next();
    expect(find.text('귤 하나가 힘이 되는 순간'), findsOneWidget);
    expect(find.textContaining('천연 에너지젤'), findsOneWidget);

    // 거꾸로 두 장 → AI 일정 슬라이드를 누르면 3박 4일(4일)로 열림
    for (var i = 0; i < 2; i++) {
      await tester.drag(find.byType(SlideArt).hitTestable().first, const Offset(300, 0));
      await tester.pumpAndSettle();
    }
    await tester.tap(find.text('3박 4일이면, AI가 이렇게 나눠요'));
    await tester.pumpAndSettle();
    expect(find.byType(PlanScreen), findsOneWidget);
    expect(api.planCalls.single, containsPair('days', 4));
  });

  testWidgets('홈: 요약 숫자와 일정 고르기', (tester) async {
    await pumpApp(tester);
    expect(find.text('234km'), findsOneWidget);
    expect(find.text('약 13시간 21분'), findsOneWidget);
    expect(find.textContaining('하루 평균 약 78km'), findsOneWidget);
    await scrollTo(tester, find.text('4박 5일'));
    await tester.tap(find.text('4박 5일'));
    await tester.pump();
    expect(find.textContaining('하루 평균 약 47km'), findsOneWidget);
  });

  testWidgets('서버가 꺼져 있어도 죽지 않고 "다시 시도" 로 살아난다', (tester) async {
    final api = await pumpApp(tester, fail: true);
    expect(find.text('다시 시도'), findsOneWidget);
    expect(find.byType(AiFab), findsOneWidget); // 자료가 없어도 AI 버튼은 보임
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

  testWidgets("준비물: '의외로 · 기본' 표시 대신 물건 그림, 챙긴 것은 흐리게", (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '준비물');
    expect(find.text('의외로'), findsNothing);
    expect(find.text('기본'), findsNothing);
    expect(find.byType(PackingArt), findsNWidgets(3));
    final art = find.ancestor(of: find.text('물통'), matching: find.byType(CheckboxListTile));
    expect(tester.widget<PackingArt>(find.descendant(of: art, matching: find.byType(PackingArt))).done, isFalse);
    await tester.tap(find.text('물통'));
    await tester.pump();
    expect(tester.widget<PackingArt>(find.descendant(of: art, matching: find.byType(PackingArt))).done, isTrue);
  });

  testWidgets('준비물 그림은 둥실거리고, "애니메이션 줄이기" 를 켜면 멈춘다', (tester) async {
    await pumpApp(tester, motion: true);
    await tester.tap(find.descendant(of: find.byType(BookmarkBar), matching: find.text('준비물')));
    for (var i = 0; i < 10; i++) {
      await tester.pump(const Duration(milliseconds: 50)); // 장이 넘어갈 때까지 (pumpAndSettle 은 끝나지 않음)
    }
    final first = find.byType(PackingArt).first;
    double y() => tester.getTopLeft(find.descendant(of: first, matching: find.byType(Image))).dy;
    final before = y();
    await tester.pump(const Duration(milliseconds: 600));
    expect(y(), isNot(before)); // 움직임

    tester.platformDispatcher.accessibilityFeaturesTestValue = const FakeAccessibilityFeatures(disableAnimations: true);
    addTearDown(tester.platformDispatcher.clearAccessibilityFeaturesTestValue);
    await tester.pump();
    final stopped = y();
    await tester.pump(const Duration(milliseconds: 600));
    expect(y(), stopped); // 멈춤
  });

  testWidgets('코스: 가파른 곳 경고, "쉬어 갈 곳" 을 누르면 쉼터 장으로 넘어간다', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '코스·경사');
    // 카드는 한 장씩: 처음엔 1구간, 번호 2 를 누르면 2구간(오르막) 카드로
    expect(find.text('1 / 3 · 옆으로 밀어도 넘어가요', skipOffstage: false), findsOneWidget);
    expect(find.textContaining('⚠️ 가장 가파른 곳', skipOffstage: false), findsNothing);
    await scrollTo(tester, find.byKey(const ValueKey('구간번호 2')));
    await tester.tap(find.byKey(const ValueKey('구간번호 2')));
    await tester.pumpAndSettle();
    expect(find.textContaining('가장 가파른 곳: 4~5km 지점 +26m', skipOffstage: false), findsOneWidget);
    // 옆으로 밀면 다음(3구간), "◀ 이전" 이면 돌아옴
    await tester.fling(find.textContaining('⚠️ 가장 가파른 곳'), const Offset(-300, 0), 1000);
    await tester.pumpAndSettle();
    expect(find.text('3 / 3 · 옆으로 밀어도 넘어가요', skipOffstage: false), findsOneWidget);
    await scrollTo(tester, find.text('◀ 이전'));
    await tester.tap(find.text('◀ 이전'));
    await tester.tap(find.text('◀ 이전'));
    await tester.pumpAndSettle();

    await scrollTo(tester, find.text('📸 쉬어 갈 곳 3곳 보기'));
    await tester.tap(find.text('📸 쉬어 갈 곳 3곳 보기'));
    await tester.pumpAndSettle();
    expect(raisedBookmark(tester), '쉼터');
    // 1구간의 랜드마크 한 곳(AI 추천) + 더보기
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
    expect(find.text('그래프를 누르면 아래 카드가 그 구간으로 바뀌어요'), findsOneWidget);
    final chart = tester.getRect(find.byType(LoopProfileChart));
    await tester.tapAt(Offset(chart.left + 2, chart.center.dy)); // 그래프 왼쪽 끝 = 1구간
    await tester.pumpAndSettle();
    expect(find.text('용두암 → 다락쉼터 · 21km · 최고 24m'), findsOneWidget);
  });

  testWidgets('쉼터: 랜드마크 + AI 이유, "다른 곳 추천받기", 더보기에 AI 이유', (tester) async {
    final api = await pumpApp(tester);
    await tapBookmark(tester, '쉼터');
    expect(api.recommendCalls, [(1, null)]);
    expect(find.text('AI 추천'), findsOneWidget);
    expect(find.text('애월 한담 AI 이유'), findsOneWidget);
    expect(find.text('🎲 이번 랜드마크'), findsOneWidget);

    await tester.tap(find.text('다른 곳 추천받기'));
    await tester.pumpAndSettle();
    expect(api.recommendCalls.last, (1, 'S002')); // 방금 본 랜드마크는 빼 달라고
    expect(find.text('곽지해수욕장 AI 이유'), findsOneWidget);

    await scrollTo(tester, find.text('이 구간 명소 2곳 더보기 ▾'));
    await tester.tap(find.text('이 구간 명소 2곳 더보기 ▾'));
    await tester.pump();
    await scrollTo(tester, find.text('애월 한담 AI 이유'));
    expect(find.text('애월 한담 AI 이유'), findsOneWidget);

    // 다른 장에 다녀와도 같은 추천 (다시 뽑지 않음)
    await tapBookmark(tester, '홈');
    await tapBookmark(tester, '쉼터');
    expect(api.recommendCalls.length, 2);
  });

  testWidgets('쉼터: 추천 서버가 안 되면 직접 뽑은 "자동 추천" (화면이 멈추지 않음)', (tester) async {
    final api = await pumpApp(tester);
    api.recommendFail = true;
    await tapBookmark(tester, '쉼터');
    expect(find.text('자동 추천'), findsOneWidget);
    expect(find.text('🎲 이번 랜드마크'), findsOneWidget);
    expect(find.textContaining('AI 이유'), findsNothing);
  });

  testWidgets('AI 사용량 한도: 자동 답변·자동 추천과 함께 서버가 준 까닭(notice)을 보여 준다', (tester) async {
    const notice = '오늘 AI 를 쓸 수 있는 횟수를 다 썼어요. 내일 다시 이용해 주세요.';
    final api = await pumpApp(tester);
    api.limitNotice = notice;
    await tester.enterText(find.descendant(of: find.byType(AiSearchBar), matching: find.byType(TextField)), '바람?');
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await tester.pumpAndSettle();
    expect(find.text('자료로 계산한 답이에요.'), findsOneWidget);
    expect(find.text(notice), findsOneWidget);
    expect(find.textContaining('AI 연결 전이라'), findsNothing); // 한도 때문인데 "연결 전" 이라고 하지 않음

    Navigator.of(tester.element(find.text(notice))).pop();
    await tester.pumpAndSettle();
    await tapBookmark(tester, '쉼터');
    expect(find.text('자동 추천'), findsOneWidget);
    expect(find.text(notice), findsOneWidget);
  });

  testWidgets('쉼터: 등록된 곳이 없는 구간은 고를 수 없다', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '쉼터');
    // 구간 칩은 가로로 넘치는 줄이라, 화면 밖에 미리 만들어 둔 칩까지 찾습니다(skipOffstage: false).
    final chip = tester.widget<ChoiceChip>(
      find.ancestor(
        of: find.text('송악산 → 용두암 0', skipOffstage: false),
        matching: find.byType(ChoiceChip, skipOffstage: false),
      ),
    );
    expect(chip.onSelected, isNull);
  });

  testWidgets('숙소: 안내 + 인증센터 카드와 Trip.com 버튼만 (해시태그·숙소 거리 글씨·숙소 이름 목록 없음)', (tester) async {
    await pumpApp(tester);
    await tapBookmark(tester, '숙소');
    expect(find.textContaining('#', skipOffstage: false), findsNothing); // 해시태그는 없앰
    expect(find.text('숙소가 인증센터와 가까우면 하루 끝이 편해요'), findsOneWidget);
    expect(find.textContaining('1.5km 안에 등록 숙소가 없는 곳'), findsNothing); // 긴 안내 문단은 뺌
    expect(find.text('출발·도착 · 0 / 234km', skipOffstage: false), findsOneWidget);
    expect(find.textContaining('가장 가까운 숙소', skipOffstage: false), findsNothing); // 숙소 거리 글씨는 뺌
    expect(find.textContaining('등록 숙소 없음', skipOffstage: false), findsNothing);
    expect(find.text('애월해안누리', skipOffstage: false), findsNothing); // 숙소 이름 목록도 없음 (각자 찾기)
    expect(find.text('Trip.com 가까운 순', skipOffstage: false), findsWidgets);
    expect(find.text('용두암 → 다락쉼터 · 21km', skipOffstage: false), findsOneWidget);
    // 웹과 같게: 사진 위 인증센터 이름 + 사진 아래 출처
    expect(find.text('용두암 인증센터', skipOffstage: false), findsOneWidget);
    expect(find.text('용두암 · 사진: 한국관광공사 · 공공누리 제1유형', skipOffstage: false), findsOneWidget);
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
