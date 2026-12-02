import 'dart:math';

import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../bike_format.dart';
import '../models/ai.dart';
import '../models/bike.dart';
import 'safe_notifier.dart';

/// 쉼터 장의 추천 상태: 구간마다 서버에게 "무작위 랜드마크 + AI 이유·순서" 를 받습니다.
/// - 한 번 받은 구간은 기억해 둡니다(다른 구간에 다녀와도 같은 추천). 새로 뽑으려면 [reroll].
/// - 서버가 안 되면 [localSpotPick] 으로 직접 무작위로 고릅니다("자동 추천"). 화면이 멈추지 않게.
class SpotPickController extends ChangeNotifier with SafeNotifier {
  SpotPickController({required this.api, Random? rng}) : _rng = rng ?? Random();

  final ApiClient api;
  final Random _rng;
  final Map<int, SpotPick> _picks = {};
  int? loadingSegment;

  /// 늦게 온 앞 요청의 답이 새 요청을 덮지 않게 순번을 셉니다.
  int _turn = 0;

  SpotPick? pickOf(int segmentId) => _picks[segmentId];
  bool isLoading(int segmentId) => loadingSegment == segmentId;

  /// 아직 받지 않은 구간이면 받아 옵니다. [spots] 는 서버가 안 될 때 직접 고를 그 구간의 곳들.
  Future<void> ensure(int segmentId, List<BikeSpot> spots) {
    if (_picks.containsKey(segmentId) || loadingSegment == segmentId || spots.isEmpty) return Future.value();
    return _load(segmentId, spots);
  }

  /// "다른 곳 추천받기": 방금 본 랜드마크는 빼고 다시 뽑습니다.
  Future<void> reroll(int segmentId, List<BikeSpot> spots) =>
      _load(segmentId, spots, exclude: _picks[segmentId]?.landmark?.spot.id);

  Future<void> _load(int segmentId, List<BikeSpot> spots, {String? exclude}) async {
    final turn = ++_turn;
    loadingSegment = segmentId;
    notifyListeners();
    SpotPick pick;
    try {
      pick = await api.getRecommend(segmentId, exclude: exclude);
      if (pick.landmark == null) throw const ApiException('추천 없음');
    } on ApiException {
      pick = localSpotPick(spots, _rng, exclude: exclude);
    }
    if (isDisposed) return;
    _picks[segmentId] = pick;
    if (turn == _turn) loadingSegment = null;
    notifyListeners();
  }
}
