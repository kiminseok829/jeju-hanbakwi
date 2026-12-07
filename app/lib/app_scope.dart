import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'controllers/ask_controller.dart';
import 'controllers/bike_controller.dart';
import 'controllers/packing_controller.dart';

/// 장(책갈피) 번호. 옆으로 넘기는 순서이고, bike_page.dart 의 순서와 같아야 합니다.
class Sections {
  static const home = 0;
  static const packing = 1;
  static const course = 2;
  static const spots = 3;
  static const stay = 4;
}

/// AI 답의 "이어서 보기" 항목 id → 앱의 어느 장인지. (서버 docs/api.md 의 refs[].id 약속)
int sectionOfRef(String id) {
  if (id.startsWith('pack-') || id == 'section-packing') return Sections.packing;
  if (id.startsWith('seg-') || id == 'section-profile') return Sections.course;
  if (id.startsWith('spot-') || id == 'section-spots') return Sections.spots;
  if (id.startsWith('cp-') || id == 'section-stay') return Sections.stay;
  return Sections.home; // section-days 등
}

/// 책갈피 컨트롤러: 지금 어느 장을 펼쳤는지, 어느 장으로 넘겨 달라는지.
/// 예: 코스 장의 "쉬어 갈 곳 보기" → 쉼터 장으로 넘기며 그 구간을 골라 둡니다.
class ShellController extends ChangeNotifier {
  /// 지금 펼친 장 — 아래 책갈피 중 이것이 올라와 있습니다.
  int section = Sections.home;

  /// 넘겨 달라고 한 장과, 몇 번째 부탁인지. 같은 장을 두 번 눌러도 다시 넘기도록 번호를 셉니다.
  int jumpTarget = Sections.home;
  int jumpCount = 0;

  int spotSegment = 1; // 쉼터 장에서 고른 구간(1~10)

  /// 책갈피를 눌렀을 때: 그 장으로 넘겨 달라고 알립니다. (실제로 넘기는 것은 bike_page.dart)
  void goTo(int index) {
    section = index;
    jumpTarget = index;
    jumpCount++;
    notifyListeners();
  }

  /// 퀵메뉴 "맨 위로": 지금 펼친 장을 맨 위로 올려 달라는 부탁 횟수. (실제로 올리는 것은 bike_page.dart 의 장)
  int topCount = 0;

  void scrollTop() {
    topCount++;
    notifyListeners();
  }

  void goSpots(int segmentId) {
    spotSegment = segmentId;
    goTo(Sections.spots);
  }

  /// AI 답의 "이어서 보기" 를 눌렀을 때. 쉼터면 그 구간을 펼쳐 둡니다.
  void openRef(String id, {int? segmentId}) {
    if (id.startsWith('spot-') && segmentId != null) {
      goSpots(segmentId);
    } else {
      goTo(sectionOfRef(id));
    }
  }

  void pickSpotSegment(int segmentId) {
    spotSegment = segmentId;
    notifyListeners();
  }

  /// 손으로 넘겨 다른 장이 펼쳐졌을 때. 같은 장이면 아무것도 하지 않습니다(다시 그리기를 줄이려고).
  void reading(int index) {
    if (section == index) return;
    section = index;
    notifyListeners();
  }
}

/// 화면 어디서든 서버 · 자료(bike) · 준비물 체크 · 책갈피 · AI 질문 컨트롤러를 꺼내 쓰게 해 주는 통로.
/// (provider 같은 패키지 없이 Flutter 기본 InheritedWidget 만 씁니다.)
class AppScope extends InheritedWidget {
  const AppScope({
    super.key,
    required this.api,
    required this.bike,
    required this.packing,
    required this.shell,
    required this.ask,
    required super.child,
  });

  final ApiClient api; // AI 일정 창처럼 그때그때 컨트롤러를 만드는 화면이 씁니다
  final BikeController bike;
  final PackingController packing;
  final ShellController shell;
  final AskController ask; // AI 답은 창을 닫았다 열어도 남게 하나만 둡니다

  static AppScope of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppScope>();
    assert(scope != null, 'AppScope 가 위젯 트리에 없어요.');
    return scope!;
  }

  // 안에 든 객체들은 바뀌지 않으므로 다시 그릴 필요가 없습니다. (바뀌는 값은 각 컨트롤러가 알려 줍니다)
  @override
  bool updateShouldNotify(AppScope oldWidget) => false;
}
