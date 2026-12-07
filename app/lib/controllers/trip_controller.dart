import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../models/wind.dart';
import 'safe_notifier.dart';

/// 전체 루트 지도 화면: 길(/bike/route)만 받아 옵니다. 일정(날짜별 끝나는 곳)은 AI 일정 창이 넘겨줍니다.
class TripController extends ChangeNotifier with SafeNotifier {
  TripController({required this.api});

  final ApiClient api;
  BikeRoute? route;
  bool loading = false;
  String? error;

  Future<void> load() async {
    loading = true;
    error = null;
    notifyListeners();
    try {
      final r = await api.getRoute();
      if (isDisposed) return;
      route = r;
    } on ApiException catch (e) {
      error = e.message;
    }
    loading = false;
    notifyListeners();
  }
}
