import 'package:flutter/foundation.dart';

import '../bike_format.dart';
import '../models/bike.dart';

/// 준비물 체크리스트의 상태: 무엇을 챙겼는지, "의외로 필요한 것만" 보는지.
/// 체크한 것은 앱을 켜 둔 동안 기억합니다. (웹은 브라우저 저장소에 남기는데, 앱은 아직 기기에 저장하지 않음 — CHECKLIST ⏳)
class PackingController extends ChangeNotifier {
  final Set<String> checked = {};
  bool onlySurprise = false;

  void toggle(String name) {
    if (!checked.remove(name)) checked.add(name);
    notifyListeners();
  }

  void toggleSurprise() {
    onlySurprise = !onlySurprise;
    notifyListeners();
  }

  List<(String, String, List<PackingItem>)> groups(List<PackingItem> items) =>
      packingGroups(items, onlySurprise: onlySurprise);

  /// "챙긴 것 3 / 20" — 다 챙기면 한마디를 덧붙입니다.
  String progressText(List<PackingItem> items) {
    final done = items.where((i) => checked.contains(i.name)).length;
    final all = items.length;
    return '챙긴 것 $done / $all${all > 0 && done == all ? ' · 출발 준비 끝! 🚲' : ''}';
  }
}
