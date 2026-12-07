import 'package:shared_preferences/shared_preferences.dart';

/// 준비물 체크를 어디에 남길지. 컨트롤러는 이 모양만 알아서, 테스트는 메모리 저장소로 바꿔 끼웁니다.
abstract class PackingStore {
  Future<Set<String>> load();
  Future<void> save(Set<String> checked);
}

/// 앱을 껐다 켜도 남게 기기에 저장 (웹 app.js 의 localStorage "bike-packing" 과 같은 이름·내용: 챙긴 것 이름 목록)
class DevicePackingStore implements PackingStore {
  static const key = 'bike-packing';

  @override
  Future<Set<String>> load() async => ((await SharedPreferences.getInstance()).getStringList(key) ?? const []).toSet();

  @override
  Future<void> save(Set<String> checked) async =>
      (await SharedPreferences.getInstance()).setStringList(key, checked.toList()..sort());
}

/// 저장하지 않음 (테스트·저장소가 필요 없는 곳의 기본값)
class MemoryPackingStore implements PackingStore {
  Set<String> saved = {};

  @override
  Future<Set<String>> load() async => {...saved};

  @override
  Future<void> save(Set<String> checked) async => saved = {...checked};
}
