import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/admin_format.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/controllers/admin_controller.dart';
import 'package:jeju_hanbakwi/screens/admin_screen.dart';

/// 가짜 관리자 서버: 받은 요청을 적어 두고, 정해 둔 답을 돌려줍니다.
class _FakeAdminApi extends ApiClient {
  _FakeAdminApi() : super(baseUrl: 'http://fake');

  final calls = <({String method, String path, Map<String, String>? query, Object? body, String? token})>[];
  AdminResponse Function(String method, String path, Object? body) answer = (m, p, b) => const AdminResponse(200, {});

  @override
  Future<AdminResponse> admin(String method, String path,
      {Map<String, String>? query, Object? body, String? token, int seconds = 10}) async {
    calls.add((method: method, path: path, query: query, body: body, token: token));
    return answer(method, path, body);
  }
}

const _packingPage = {
  'items': [
    {'id': 1, 'category': '달리면서 먹을 것', 'icon': '🍊', 'name': '귤', 'why': '수분', 'surprise': true},
  ],
  'total': 3,
  'next_cursor': 'NEXT',
};

void main() {
  group('admin_format (웹 admin-core.test.js 와 같은 경우)', () {
    test('쉼터·준비물만 추가·지우기, 인증센터·구간은 고치기만', () {
      expect([for (final k in adminKinds) k.canCreate], [true, true, false, false]);
    });

    test('폼 글자 → 서버 본문: 숫자·참거짓·빈 칸(null)·태그', () {
      final spot = toBody('spots', {
        'id': ' S900 ', 'segment_id': '3', 'name': '새 쉼터', 'address': '', 'lat': '33.41', 'lng': '', 'kind': '포구',
        'detour': '길가', 'stay_min': '15', 'description': '', 'rider_tip': '', 'image_url': '', 'image_credit': '',
        'image_source_url': '', 'ord': '', 'featured': true,
      });
      expect([spot['id'], spot['segment_id'], spot['lat'], spot['lng'], spot['stay_min'], spot['ord'], spot['featured'], spot['image_url']],
          ['S900', 3, 33.41, null, 15, 0, true, null]);
      final cp = toBody('checkpoints', {'name': '용두암', 'area': '용담', 'lat': '33.5', 'lng': '126.5', 'tags': '호텔, 게스트하우스 ,', 'stay_note': ''});
      expect(cp['tags'], ['호텔', '게스트하우스']);
      expect(toBody('segments', {'km': '21.5', 'kakao_km': '', 'minutes': '60', 'kcal': '', 'note': '바람'}),
          {'km': 21.5, 'kakao_km': null, 'minutes': 60, 'kcal': null, 'note': '바람'});
    });

    test('고칠 때는 id 칸을 막고, 서버 값 → 폼 글자', () {
      final form = toForm('checkpoints', {'id': 1, 'name': '용두암', 'area': '용담', 'lat': 33.5, 'lng': 126.5, 'tags': ['호텔', '카페'], 'stay_note': null});
      expect(form['tags'], '호텔, 카페');
      expect(form['stay_note'], '');
      expect(adminKind('spots').fields.firstWhere((f) => f.name == 'id').lockOnEdit, isTrue);
    });

    test('찾기 주소: 빈 칸은 빼고, 구간은 쉼터만, 더 보기는 커서만 더함', () {
      // 레코드 안의 Map 은 == 로 비교되지 않아서 (경로, 쿼리)를 나눠 봄
      void same((String, Map<String, String>) got, String path, Map<String, String> query) {
        expect(got.$1, path);
        expect(got.$2, query);
      }

      same(listQuery('spots', q: '', segment: ''), '/bike/admin/spots', {});
      same(listQuery('spots', q: '해변', segment: '2'), '/bike/admin/spots', {'q': '해변', 'segment': '2'});
      same(listQuery('packing', q: ' 귤 ', segment: '2'), '/bike/admin/packing', {'q': '귤'}); // 구간은 쉼터만
      same(listQuery('spots', q: '해변', cursor: 'WzMsIlMwMDciXQ'), '/bike/admin/spots', {'q': '해변', 'cursor': 'WzMsIlMwMDciXQ'});
    });

    test('상태 코드 → 보여 줄 말', () {
      expect(statusMessage(401), contains('로그인'));
      expect(statusMessage(403), contains('다시 로그인'));
      expect(statusMessage(409), contains('이미'));
      expect(statusMessage(0), contains('서버에 연결하지 못했어요'));
      expect(statusMessage(422, [{'loc': ['body', 'name'], 'msg': 'too short'}]), contains('name'));
      expect(statusMessage(429, '오늘 AI 사용량을 다 썼어요.'), contains('사용량'));
    });

    test('목록 한 줄 제목', () {
      expect(rowTitle('segments', {'id': 1, 'from_name': '용두암', 'to_name': '다락쉼터'}), '1구간 용두암 → 다락쉼터');
      expect(rowTitle('packing', {'id': 1, 'icon': '🍊', 'name': '귤'}), '🍊 귤');
      expect(rowSub('segments', {'id': 1, 'km': 21.0, 'minutes': 80, 'note': ''}), '21km · 80분'); // 웹처럼 21.0 이 아니라 21
      expect(toForm('segments', {'km': 21.5, 'kakao_km': 20.0})['kakao_km'], '20');
    });

    test('AI 미리보기: 제목과 바뀌는 칸', () {
      final add = {
        'op': 'add', 'table': 'packing', 'id': 31, 'name': '우비', 'before': null,
        'after': {'id': 31, 'category': '작지만 꼭 필요한 것', 'icon': '🧥', 'name': '우비', 'why': '', 'surprise': false},
      };
      expect(aiChangeTitle(add), '➕ 추가 · 준비물 · 우비');
      final rows = aiChangeDiff(add);
      expect(rows.map((r) => r.label), ['분류', '아이콘', '이름', '챙길 이유', '의외로 놓치기 쉬움']); // id 는 안 보임
      expect(rows.skip(3).map((r) => [r.before, r.after]), [[null, '(비어 있음)'], [null, '아니오']]);
      final upd = {'op': 'update', 'table': 'spots', 'id': 'S002', 'name': '산방산', 'before': {'rider_tip': ''}, 'after': {'rider_tip': '그늘'}};
      expect(aiChangeTitle(upd), '✏️ 고치기 · 쉼터 · 산방산');
      expect(aiChangeDiff(upd).single, (label: '라이더 한마디', before: '(비어 있음)', after: '그늘'));
      final del = {'op': 'delete', 'table': 'packing', 'id': 3, 'name': '', 'before': {'name': '지퍼백'}, 'after': null};
      expect(aiChangeTitle(del), '🗑️ 지우기 · 준비물 · 3');
      expect(aiChangeDiff(del).single, (label: '이름', before: '지퍼백', after: null));
    });

    test('이어 말하기 기록: 관리자 말 + AI 답, 최근 20개만', () {
      final h1 = aiNextHistory([], '우비 추가해 줘', '우비를 넣었어요.');
      expect(h1, [(role: 'user', text: '우비 추가해 줘'), (role: 'ai', text: '우비를 넣었어요.')]);
      expect(aiNextHistory(h1, '이유 짧게', '').length, 3);
      var h = <({String role, String text})>[];
      for (var i = 0; i < 15; i++) {
        h = aiNextHistory(h, '말$i', '답$i');
      }
      expect(h.length, 20);
      expect(h.first.text, '말5');
      expect(aiNextHistory([], 'x' * 600, '').first.text.length, 500);
    });
  });

  group('AdminController', () {
    test('로그인 → 토큰을 달고 목록, 더 보기는 같은 조건 + 커서', () async {
      final api = _FakeAdminApi()
        ..answer = (m, p, b) => p.endsWith('/login') ? const AdminResponse(200, {'token': 'T'}) : const AdminResponse(200, _packingPage);
      final c = AdminController(api: api, session: AdminSession());
      c.kind = 'packing';
      await c.login('admin', 'pw');
      expect(c.loggedIn, isTrue);
      expect(api.calls.last.token, 'T');
      expect(c.listMsg, '준비물 3개 중 1개');
      expect(c.next, 'NEXT');
      await c.loadList(more: true);
      expect(api.calls.last.query, {'cursor': 'NEXT'});
      expect(c.items.length, 2);
    });

    test('틀린 비밀번호 · 기한 지난 토큰(403) 은 로그인으로', () async {
      final api = _FakeAdminApi()..answer = (m, p, b) => const AdminResponse(401, {'detail': 'no'});
      final session = AdminSession();
      final c = AdminController(api: api, session: session);
      await c.login('admin', 'bad');
      expect(c.loginMsg, '아이디 또는 비밀번호가 틀렸어요.');
      session.token = 'OLD';
      api.answer = (m, p, b) => const AdminResponse(403, {'detail': 'expired'});
      await c.loadList();
      expect(c.loggedIn, isFalse);
      expect(c.loginMsg, contains('다시 로그인'));
    });

    test('서버가 꺼져 있으면(0) 화면이 멈추지 않고 부른 서버를 알려 줌', () async {
      final api = _FakeAdminApi()..answer = (m, p, b) => const AdminResponse(0, null);
      final c = AdminController(api: api, session: AdminSession());
      await c.login('a', 'b');
      expect(c.loginMsg, contains('http://fake'));
    });

    test('저장: 고칠 때는 번호를 그대로 PUT, 409 는 창에 보여 줄 말', () async {
      final api = _FakeAdminApi()..answer = (m, p, b) => m == 'PUT' ? AdminResponse(200, b) : const AdminResponse(200, _packingPage);
      final c = AdminController(api: api, session: AdminSession()..token = 'T')..kind = 'packing';
      final row = Map<String, dynamic>.from((_packingPage['items'] as List).first as Map);
      final error = await c.save(row, {...toForm('packing', row), 'name': '귤 3개', 'id': '999'});
      expect(error, isNull);
      final put = api.calls.firstWhere((x) => x.method == 'PUT');
      expect(put.path, '/bike/admin/packing/1');
      expect((put.body as Map)['id'], 1); // 폼에서 바꿔도 번호는 그대로
      expect(c.listMsg, '"🍊 귤 3개" 을(를) 저장했어요.');
      api.answer = (m, p, b) => const AdminResponse(409, {'detail': 'dup'});
      expect(await c.save(null, {'id': '1', 'category': 'a', 'name': 'b'}), contains('같은 번호'));
    });

    test('AI: 지우기는 기본으로 안 고르고, 확정하면 고른 것만 보냄', () async {
      final api = _FakeAdminApi()
        ..answer = (m, p, b) => switch (p) {
              '/bike/admin/ai/plan' => const AdminResponse(200, {
                  'reply': '넣었어요', 'summary': '우비 추가',
                  'changes': [
                    {'op': 'add', 'table': 'packing', 'id': 31, 'name': '우비', 'before': null, 'after': {'name': '우비'}},
                    {'op': 'delete', 'table': 'packing', 'id': 3, 'name': '지퍼백', 'before': {'name': '지퍼백'}, 'after': null},
                  ],
                  'skipped': [],
                }),
              '/bike/admin/ai/apply' => const AdminResponse(200, {'applied': 1, 'skipped': []}),
              _ => const AdminResponse(200, _packingPage),
            };
      final c = AdminController(api: api, session: AdminSession()..token = 'T');
      expect(await c.aiAsk('우비 넣어 줘'), isTrue);
      expect(c.aiPicked, {0});
      expect(c.aiHistory.map((h) => h.text), ['우비 넣어 줘', '넣었어요']);
      await c.aiAsk('이유도 적어 줘');
      expect(((api.calls.last.body as Map)['draft'] as List).length, 2); // 이어 말할 때 초안을 함께
      await c.aiApply();
      final apply = api.calls.firstWhere((x) => x.path == '/bike/admin/ai/apply');
      expect(((apply.body as Map)['changes'] as List).single['name'], '우비');
      expect(c.aiMsg, '1개를 반영했어요.');
      expect(c.aiHistory, isEmpty);
    });
  });

  testWidgets('화면: 로그인 → 탭·목록 → 고치기 창 (인증센터는 추가·지우기 없음)', (tester) async {
    tester.view.physicalSize = const Size(500, 1400);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    final api = _FakeAdminApi()
      ..answer = (m, p, b) => switch (p) {
            '/bike/admin/login' => const AdminResponse(200, {'token': 'T'}),
            '/bike/admin/checkpoints' => const AdminResponse(200, {
                'items': [
                  {'id': 1, 'name': '용두암', 'area': '용담', 'lat': 33.5, 'lng': 126.5, 'tags': ['호텔'], 'stay_note': ''}
                ],
                'total': 1,
                'next_cursor': null,
              }),
            _ => const AdminResponse(200, {'items': [], 'total': 0, 'next_cursor': null}),
          };
    final c = AdminController(api: api, session: AdminSession());
    await tester.pumpWidget(MaterialApp(home: AdminScreen(controller: c)));
    expect(find.text('관리자 아이디와 비밀번호로 들어가요.'), findsOneWidget);
    await tester.enterText(find.byType(TextField).at(0), 'admin');
    await tester.enterText(find.byType(TextField).at(1), 'pw');
    await tester.tap(find.text('로그인'));
    await tester.pumpAndSettle();
    expect(find.text('🤖 AI 에게 시키기'), findsOneWidget);
    expect(find.text('찾는 자료가 없어요.'), findsOneWidget);
    expect(find.text('＋ 새로 추가'), findsOneWidget); // 쉼터는 추가 가능
    await tester.tap(find.text('인증센터'));
    await tester.pumpAndSettle();
    expect(find.text('1. 용두암'), findsOneWidget);
    expect(find.text('＋ 새로 추가'), findsNothing);
    expect(find.text('지우기'), findsNothing);
    await tester.tap(find.text('고치기'));
    await tester.pumpAndSettle();
    expect(find.text('인증센터 고치기 — 1. 용두암'), findsOneWidget);
    expect(find.text('호텔'), findsOneWidget); // 태그는 쉼표 글자로
  });
}
