import 'package:flutter/foundation.dart';

import '../bike_format.dart';
import '../models/bike.dart';
import '../packing_store.dart';

/// 준비물 체크리스트의 상태: 무엇을 챙겼는지, "의외로 필요한 것만" 보는지.
/// 체크한 것은 [store] 에 남겨 앱을 껐다 켜도 그대로입니다 (웹이 브라우저 저장소에 남기는 것과 같음).
class PackingController extends ChangeNotifier {
  PackingController({PackingStore? store}) : store = store ?? MemoryPackingStore();

  final PackingStore store;
  final Set<String> checked = {};
  bool onlySurprise = false;

  /// 앱을 켤 때 한 번: 저장해 둔 체크를 불러옴. 읽지 못해도 빈 목록으로 계속 (화면이 멈추지 않게)
  Future<void> restore() async {
    try {
      checked.addAll(await store.load()); // 불러오는 사이에 누른 것도 남게 합침
      notifyListeners();
    } catch (_) {}
  }

  void toggle(String name) {
    if (!checked.remove(name)) checked.add(name);
    notifyListeners();
    store.save({...checked}).catchError((_) {}); // 저장 못 해도 체크는 그대로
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
