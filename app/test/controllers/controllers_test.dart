import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/controllers/bike_controller.dart';
import 'package:jeju_hanbakwi/controllers/packing_controller.dart';
import 'package:jeju_hanbakwi/packing_store.dart';

import '../support.dart';

void main() {
  group('BikeController', () {
    test('load: 다섯 가지 자료를 모두 채운다', () async {
      final c = BikeController(api: FakeApi());
      expect(c.loaded, false);
      await c.load();
      expect(c.loaded, true);
      expect(c.error, isNull);
      expect(c.segments.length, 3);
      expect(c.checkpoints.length, 3);
      expect(c.spots.length, 4);
      expect(c.packing.length, 3);
    });

    test('서버가 꺼져 있으면 error, 다시 부르면 성공', () async {
      final api = FakeApi(fail: true);
      final c = BikeController(api: api);
      await c.load();
      expect(c.loaded, false);
      expect(c.error, contains('서버에 연결할 수 없어요'));
      expect(c.loading, false);

      api.fail = false;
      await c.load();
      expect(c.error, isNull);
      expect(c.loaded, true);
    });

    test('dispose 뒤에 도착한 응답은 무시한다', () async {
      final c = BikeController(api: FakeApi());
      final f = c.load();
      c.dispose();
      await f; // 오류 없이 끝나야 함
    });

    test('endsOf: 구간 n = 인증센터 n → n+1, 마지막은 다시 1로', () async {
      final c = BikeController(api: FakeApi());
      await c.load();
      final first = c.endsOf(c.segments[0])!;
      expect((first.$1.name, first.$2.name), ('용두암', '다락쉼터'));
      final last = c.endsOf(c.segments[2])!;
      expect((last.$1.name, last.$2.name), ('송악산', '용두암'));
    });

    test('spotsOf: 그 구간의 쉼터만', () async {
      final c = BikeController(api: FakeApi());
      await c.load();
      expect(c.spotsOf(1).length, 3);
      expect(c.spotsOf(3), isEmpty);
    });
  });

  group('PackingController', () {
    test('체크하면 진행 글이 바뀌고, 다 챙기면 한마디', () {
      final c = PackingController();
      expect(c.progressText(packing), '챙긴 것 0 / 3');
      c.toggle('귤 3~4개');
      expect(c.progressText(packing), '챙긴 것 1 / 3');
      c.toggle('물통');
      c.toggle('예비 튜브');
      expect(c.progressText(packing), '챙긴 것 3 / 3 · 출발 준비 끝! 🚲');
      c.toggle('물통'); // 한 번 더 누르면 해제
      expect(c.checked, isNot(contains('물통')));
    });

    test('체크는 저장소에 남고, 다시 켜면(새 컨트롤러) 그대로 불러온다', () async {
      final store = MemoryPackingStore();
      final c = PackingController(store: store);
      c.toggle('귤 3~4개');
      c.toggle('물통');
      c.toggle('물통');
      await Future<void>.delayed(Duration.zero);
      expect(store.saved, {'귤 3~4개'});
      final again = PackingController(store: store);
      await again.restore();
      expect(again.progressText(packing), '챙긴 것 1 / 3');
    });

    test('저장소를 읽지 못해도 빈 목록으로 계속', () async {
      final c = PackingController(store: _BrokenStore());
      await c.restore();
      c.toggle('물통');
      expect(c.checked, {'물통'});
    });

    test('"의외로 필요한 것만" 을 켜면 surprise 만 묶인다', () {
      final c = PackingController();
      var notified = 0;
      c.addListener(() => notified++);
      c.toggleSurprise();
      expect(c.onlySurprise, true);
      expect(c.groups(packing).expand((g) => g.$3).every((i) => i.surprise), true);
      expect(notified, 1);
    });
  });
}

class _BrokenStore implements PackingStore {
  @override
  Future<Set<String>> load() => Future.error(Exception('저장소 없음'));
  @override
  Future<void> save(Set<String> checked) => Future.error(Exception('저장소 없음'));
}
