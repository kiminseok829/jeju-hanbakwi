import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../models/wind.dart';
import '../wind_format.dart';
import 'safe_notifier.dart';

/// 구간 바람 보기 화면의 상태: 길(지도) · 고른 날짜 · 고른 구간 · 그 바람.
/// 날짜나 구간을 바꾸면 서버(/bike/wind)에 다시 묻습니다. 앱은 날씨 서비스를 직접 부르지 않습니다.
class WindController extends ChangeNotifier with SafeNotifier {
  WindController({required this.api, DateTime? now}) : dates = dateChoices(now ?? DateTime.now());

  final ApiClient api;
  final List<({String value, String label})> dates;

  BikeRoute? route;
  String? routeError; // 지도를 못 받아도 날짜·구간 고르기와 바람 글은 보이게 따로 둡니다

  int dateIndex = 0;
  int segment = 1; // 구간 번호 1~10
  BikeWind? wind;
  bool loading = false;
  String? error;
  int _ask = 0; // 빨리 여러 번 고르면 마지막 것만 반영하려고 세는 번호

  String get date => dates[dateIndex].value;

  Future<void> begin() async {
    await Future.wait([_loadRoute(), _loadWind()]);
  }

  Future<void> _loadRoute() async {
    try {
      final r = await api.getRoute();
      if (isDisposed) return;
      route = r;
      routeError = null;
    } on ApiException catch (e) {
      routeError = e.message;
    }
    notifyListeners();
  }

  void pickDate(int i) {
    if (i == dateIndex) return;
    dateIndex = i;
    _loadWind();
  }

  void pickSegment(int id) {
    if (id == segment) return;
    segment = id;
    _loadWind();
  }

  Future<void> retry() => begin();

  Future<void> _loadWind() async {
    final ask = ++_ask;
    loading = true;
    error = null;
    notifyListeners();
    try {
      final w = await api.getWind(segment, date);
      if (isDisposed || ask != _ask) return;
      wind = w;
    } on ApiException catch (e) {
      if (isDisposed || ask != _ask) return;
      wind = null;
      error = e.message;
    }
    loading = false;
    notifyListeners();
  }
}

/// 첫 화면 "오늘 날씨" 카드: 1구간(제주시 용두암 → 애월) 오늘 낮 날씨 한 줄.
/// 웹 카드가 "오늘 제주시" 를 보여 주는 것과 맞췄습니다. 못 받으면 "날씨 정보 없음" (화면은 그대로).
class TodayWeatherController extends ChangeNotifier with SafeNotifier {
  TodayWeatherController({required this.api, DateTime? now}) : _today = dateChoices(now ?? DateTime.now()).first.value;

  final ApiClient api;
  final String _today;
  BikeWind? wind;
  bool failed = false;

  Future<void> load() async {
    try {
      final w = await api.getWind(1, _today);
      if (isDisposed) return;
      wind = w;
      failed = false;
    } on ApiException {
      failed = true;
    }
    notifyListeners();
  }

  String get line => wind == null ? (failed ? '날씨 정보 없음' : '날씨 확인 중') : todayLine(wind!);
  String get icon => skyIcon[wind?.sky] ?? '🌤️';
}
