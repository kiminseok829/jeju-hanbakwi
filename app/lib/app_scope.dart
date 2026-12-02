import 'package:flutter/material.dart';

import 'controllers/bike_controller.dart';
import 'controllers/packing_controller.dart';

/// 탭 번호. home_shell.dart 의 탭 순서와 같아야 합니다.
class Tabs {
  static const home = 0;
  static const packing = 1;
  static const course = 2;
  static const spots = 3;
  static const stay = 4;
}

/// 탭 이동과 탭 사이 전달을 맡는 작은 컨트롤러.
/// 예: 코스 탭의 "쉬어 갈 곳 보기" → 쉼터 탭으로 가며 그 구간을 골라 둡니다.
class ShellController extends ChangeNotifier {
  int tab = Tabs.home;
  int spotSegment = 1; // 쉼터 탭에서 고른 구간(1~10)

  void goTab(int index) {
    tab = index;
    notifyListeners();
  }

  void goSpots(int segmentId) {
    spotSegment = segmentId;
    tab = Tabs.spots;
    notifyListeners();
  }

  void pickSpotSegment(int segmentId) {
    spotSegment = segmentId;
    notifyListeners();
  }
}

/// 화면 어디서든 자료(bike) · 준비물 체크 · 탭 컨트롤러를 꺼내 쓰게 해 주는 통로.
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
