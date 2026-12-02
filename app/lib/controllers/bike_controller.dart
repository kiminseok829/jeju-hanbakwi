import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../models/bike.dart';
import 'safe_notifier.dart';

/// 자전거 일주 자료 전체. 탭 다섯 개가 같은 자료를 쓰므로 앱이 켜질 때 한 번에 불러와 함께 씁니다.
/// (탭마다 따로 부르면 같은 자료를 여러 번 받게 됩니다)
class BikeController extends ChangeNotifier with SafeNotifier {
  BikeController({required this.api});

  final ApiClient api;

  bool loading = false;
  String? error;
  BikeSummary? summary;
  List<Segment> segments = [];
  List<Checkpoint> checkpoints = [];
  List<BikeSpot> spots = [];
  List<PackingItem> packing = [];

  bool get loaded => summary != null;

  /// 다섯 주소를 동시에 부릅니다. 하나라도 실패하면 오류 화면 + "다시 시도".
  Future<void> load() async {
    if (loading) return;
    loading = true;
    error = null;
    notifyListeners();
    try {
      // Future.wait: 다섯 개를 함께 기다리고, 하나가 실패하면 그 오류 하나만 밖으로 던집니다.
      // (하나씩 await 하면 첫 실패 뒤 나머지 실패가 "아무도 받지 않은 오류" 로 남습니다)
      final results = await Future.wait<Object>([
        api.getSummary(),
        api.getSegments(),
        api.getCheckpoints(),
        api.getSpots(),
        api.getPacking(),
      ]);
      if (isDisposed) return;
      summary = results[0] as BikeSummary;
      segments = results[1] as List<Segment>;
      checkpoints = results[2] as List<Checkpoint>;
      spots = results[3] as List<BikeSpot>;
      packing = results[4] as List<PackingItem>;
    } on ApiException catch (e) {
      if (isDisposed) return;
      error = e.message;
    } catch (_) {
      // 응답 모양이 약속(docs/api.md)과 다를 때. 앱이 죽지 않게 안내만 합니다.
      if (isDisposed) return;
      error = '서버 응답을 읽을 수 없어요.';
    }
    loading = false;
    notifyListeners();
  }

  /// 구간 번호(1~10)로 출발·도착 인증센터를 찾습니다. 구간 1 = 인증센터 1 → 2, 마지막 구간은 다시 1로.
  (Checkpoint, Checkpoint)? endsOf(Segment s) {
    if (checkpoints.isEmpty) return null;
    final i = s.id - 1;
    if (i < 0 || i >= checkpoints.length) return null;
    return (checkpoints[i], checkpoints[(i + 1) % checkpoints.length]);
  }

  List<BikeSpot> spotsOf(int segmentId) => spots.where((s) => s.segmentId == segmentId).toList();
}
