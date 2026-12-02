import 'package:flutter/material.dart';

import 'controllers/bike_controller.dart';
import 'controllers/packing_controller.dart';

/// 구역(책갈피) 번호. 화면 위에서 아래로 놓인 순서이고, bike_page.dart 의 순서와 같아야 합니다.
class Sections {
  static const home = 0;
  static const packing = 1;
  static const course = 2;
  static const spots = 3;
  static const stay = 4;
}

/// 책갈피 컨트롤러: 지금 어느 구역을 읽는지, 어느 구역으로 넘겨 달라는지.
/// 예: 코스 구역의 "쉬어 갈 곳 보기" → 쉼터 구역으로 넘기며 그 구간을 골라 둡니다.
class ShellController extends ChangeNotifier {
  /// 지금 읽고 있는 구역 — 아래 책갈피 중 이것이 올라와 있습니다.
  int section = Sections.home;

  /// 넘겨 달라고 한 구역과, 몇 번째 부탁인지. 같은 구역을 두 번 눌러도 다시 넘기도록 번호를 셉니다.
  int jumpTarget = Sections.home;
  int jumpCount = 0;

  int spotSegment = 1; // 쉼터 구역에서 고른 구간(1~10)

  /// 책갈피를 눌렀을 때: 그 구역으로 넘겨 달라고 알립니다. (실제로 넘기는 것은 bike_page.dart)
  void goTo(int index) {
    section = index;
    jumpTarget = index;
    jumpCount++;
    notifyListeners();
  }

  void goSpots(int segmentId) {
    spotSegment = segmentId;
    goTo(Sections.spots);
  }

  void pickSpotSegment(int segmentId) {
    spotSegment = segmentId;
    notifyListeners();
  }

  /// 손으로 넘기다가 다른 구역에 들어섰을 때. 같은 구역이면 아무것도 하지 않습니다(다시 그리기를 줄이려고).
  void reading(int index) {
    if (section == index) return;
    section = index;
    notifyListeners();
  }
}

/// 화면 어디서든 자료(bike) · 준비물 체크 · 책갈피 컨트롤러를 꺼내 쓰게 해 주는 통로.
/// (provider 같은 패키지 없이 Flutter 기본 InheritedWidget 만 씁니다.)
class AppScope extends InheritedWidget {
  const AppScope({
    super.key,
    required this.bike,
    required this.packing,
    required this.shell,
    required super.child,
  });

  final BikeController bike;
  final PackingController packing;
  final ShellController shell;

  static AppScope of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<AppScope>();
    assert(scope != null, 'AppScope 가 위젯 트리에 없어요.');
    return scope!;
  }

  // 안에 든 객체들은 바뀌지 않으므로 다시 그릴 필요가 없습니다. (바뀌는 값은 각 컨트롤러가 알려 줍니다)
  @override
  bool updateShouldNotify(AppScope oldWidget) => false;
}
