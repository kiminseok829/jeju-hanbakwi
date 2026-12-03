import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../models/bike.dart';
import 'safe_notifier.dart';

/// 숙소 장의 "인증센터 근처 숙소" 상태. 한 번 받아 두고 씁니다(서버도 6시간 기억함).
/// 서버가 안 되거나 TourAPI 키가 없으면 [failed] — 화면은 "근처에 없다" 가 아니라 "불러오지 못했다" 고 알립니다.
class StaysController extends ChangeNotifier with SafeNotifier {
  StaysController({required this.api});

  final ApiClient api;

  Map<int, CheckpointStays> stays = {};
  bool loading = false;
  bool failed = false;
  bool _loaded = false;

  Future<void> ensure() async {
    if (_loaded || loading) return;
    loading = true;
    notifyListeners();
    try {
      stays = await api.getStays();
      failed = stays.isEmpty; // 서버가 목록을 못 줌(source: none)
    } on ApiException {
      failed = true;
    }
    if (isDisposed) return;
    _loaded = true;
    loading = false;
    notifyListeners();
  }
}
