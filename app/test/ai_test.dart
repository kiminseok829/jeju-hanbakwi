import 'dart:async';
import 'dart:math';
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/testing.dart';
import 'package:jeju_hanbakwi/api/api_client.dart';
import 'package:jeju_hanbakwi/app_scope.dart';
import 'package:jeju_hanbakwi/bike_format.dart';
import 'package:jeju_hanbakwi/controllers/ask_controller.dart';
import 'package:jeju_hanbakwi/controllers/plan_controller.dart';
import 'package:jeju_hanbakwi/controllers/spot_pick_controller.dart';
import 'package:jeju_hanbakwi/models/ai.dart';

import 'api_client_test.dart' show jsonResponse;
import 'support.dart';

/// 답을 원하는 때에 돌려주는 가짜 서버 (늦게 온 답을 시험하려고).
class SlowApi extends FakeApi {
  final List<Completer<AskAnswer>> waiting = [];

  @override
  Future<AskAnswer> postAsk(String question) {
    final c = Completer<AskAnswer>();
    waiting.add(c);
    return c.future;
  }
}

void main() {
  group('AI 주소 (api_client)', () {
    test('질문·일정을 docs/api.md 모양으로 보내고 읽는다', () async {
      final bodies = <String, Map<String, dynamic>>{};
      final api = ApiClient(
        baseUrl: 'http://fake',
        client: MockClient((req) async {
          bodies[req.url.path] = jsonDecode(utf8.decode(req.bodyBytes)) as Map<String, dynamic>;
          return req.url.path == '/bike/ask' ? jsonResponse(askJson('q')) : jsonResponse(planJson(3));
        }),
      );
      final a = await api.postAsk('얼마나 힘들어?');
      expect(a.fromAi, isTrue);
      expect(a.refs.last.segmentId, 2);
      expect(bodies['/bike/ask'], {'question': '얼마나 힘들어?'});

      final current = PlanResult.fromJson(planJson(2)).days;
      final p = await api.postPlan(message: '하루 더', days: 2, start: 1, current: current, history: [(role: 'user', text: '안녕')]);
      expect(p.days.map((d) => d.toName), ['다락쉼터', '송악산', '용두암']);
      expect(bodies['/bike/plan'], {
        'message': '하루 더',
        'days': 2,
        'start': 1,
        'current': [
          {'to_id': 'C3', 'tip': '1일차 한마디'},
          {'to_id': 'C1', 'tip': '2일차 한마디'},
        ],
        'history': [
          {'role': 'user', 'text': '안녕'},
        ],
        'auto': false,
      });
    });

    test('서버가 아직 AI 주소 없이 배포됐으면(영어 Not Found) 다시 배포하라고 알려 준다', () async {
      final api = ApiClient(baseUrl: 'http://fake', client: MockClient((_) async => jsonResponse({'detail': 'Not Found'}, 404)));
      await expectLater(api.postAsk('q'), throwsA(isA<ApiException>().having((e) => e.message, 'message', contains('다시 배포'))));
    });
  });

  group('순수 함수', () {
    test('AI 답 항목 id → 앱의 장', () {
      expect(sectionOfRef('pack-3'), Sections.packing);
      expect(sectionOfRef('seg-4'), Sections.course);
      expect(sectionOfRef('section-profile'), Sections.course);
      expect(sectionOfRef('spot-S004'), Sections.spots);
      expect(sectionOfRef('cp-2'), Sections.stay);
      expect(sectionOfRef('section-days'), Sections.home);
    });

    test('미리보기 날 이름: 날짜를 고르면 요일까지', () {
      expect(planDayLabel(0, null), '1일차');
      expect(planDayLabel(1, DateTime(2026, 12, 5)), '2일차 · 12/6(일)'); // 2026-12-05 는 토요일
      expect(planDayLabel(27, DateTime(2026, 12, 5)), '28일차 · 1/1(금)'); // 해가 넘어가도
    });

    test('"이 일정으로 도전!" 웹 주소: 웹은 인증센터를 0부터 센다', () {
      final days = PlanResult.fromJson(planJson(3)).days;
      expect(tripPageUrl('https://site', start: 1, days: days, date: DateTime(2026, 12, 5)),
          'https://site/trip.html?start=0&stops=C1%2CC2&date=2026-12-05');
      expect(tripPageUrl('https://site', start: 3, days: days.take(1).toList()), 'https://site/trip.html?start=2&stops=');
    });
  });

  group('AskController', () {
    test('빈 질문은 서버에 보내지 않고 안내', () async {
      final api = FakeApi();
      final c = AskController(api: api);
      await c.ask('   ');
      expect(api.asked, isEmpty);
      expect(c.error, contains('궁금한 것을'));
    });

    test('늦게 온 앞 질문의 답은 새 질문의 답을 덮지 않는다', () async {
      final api = SlowApi();
      final c = AskController(api: api);
      final first = c.ask('첫 질문');
      final second = c.ask('둘째 질문');
      api.waiting[1].complete(const AskAnswer(answer: '둘째 답'));
      await second;
      api.waiting[0].complete(const AskAnswer(answer: '첫 답'));
      await first;
      expect(c.answer!.answer, '둘째 답');
      expect(c.loading, isFalse);
    });

    test('서버가 꺼져 있으면 오류 글', () async {
      final c = AskController(api: FakeApi(fail: true));
      await c.ask('얼마나 힘들어?');
      expect(c.error, contains('서버에 연결할 수 없어요'));
      expect(c.loading, isFalse);
    });
  });

  group('PlanController', () {
    test('열면 인사 + 조건대로 일정, 대화는 앞 대화와 지금 일정을 함께 보낸다', () async {
      final api = FakeApi();
      final c = PlanController(api: api, days: 2);
      await c.begin();
      expect(c.plan.length, 2);
      expect(c.fromAi, isTrue);
      expect(c.lines.first.text, contains('1박 2일 일정을 짜 볼게요'));
      expect(api.planCalls.single['auto'], isTrue);

      await c.send('하루 더 늘려줘');
      expect(c.plan.length, 3);
      expect(c.days, 3);
      expect(api.planCalls.last, containsPair('current', 2));
      await c.send('고마워');
      expect(api.planCalls.last, containsPair('history', 2)); // 앞 대화 한 쌍 (처음 자동 요청은 빼고)
      expect(c.lines.where((l) => l.kind == 'me').map((l) => l.text), ['하루 더 늘려줘', '고마워']);
    });

    test('조건을 바꾸면 새 일정을 받는 동안 미리보기를 비운다', () async {
      final api = FakeApi();
      final c = PlanController(api: api, days: 3);
      await c.begin();
      final pending = c.pickDays(2);
      expect(c.plan, isEmpty);
      expect(c.busy, isTrue);
      await pending;
      expect(c.plan.length, 2);
      expect(api.planCalls.last, containsPair('current', 0));
    });

    test('서버가 꺼져 있으면 일정은 그대로 두고 오류 말풍선', () async {
      final api = FakeApi();
      final c = PlanController(api: api, days: 3);
      await c.begin();
      api.fail = true;
      await c.send('하루 더 늘려줘');
      expect(c.plan.length, 3);
      expect(c.lines.last.kind, 'error');
      expect(c.lines.last.text, contains('일정은 바꾸지 않았어요'));
      expect(c.busy, isFalse);
    });

    test('"기타" 는 말로 정하라고 안내하고, 날짜는 다시 묻지 않는다', () async {
      final api = FakeApi();
      final c = PlanController(api: api, days: 3);
      await c.begin();
      c.pickOther();
      expect(c.otherMode, isTrue);
      c.pickDate(DateTime(2026, 12, 5));
      expect(api.planCalls.length, 1);
    });
  });

  group('구간 추천 (api_client · SpotPickController)', () {
    test('GET /bike/segments/{id}/recommend 를 exclude 와 함께 부르고 모양을 읽는다', () async {
      Uri? seen;
      final api = ApiClient(
        baseUrl: 'http://fake',
        client: MockClient((req) async {
          seen = req.url;
          return jsonResponse({
            'segment_id': 2,
            'landmark': {...spotJson('S004', 2, '협재해수욕장'), 'reason': '물빛이 좋아요'},
            'more': [
              {...spotJson('S009', 2, '카페'), 'kind': '카페', 'reason': '커피 한 잔'}
            ],
            'source': 'ai',
            'model': 'm',
          });
        }),
      );
      final p = await api.getRecommend(2, exclude: 'S001');
      expect(seen.toString(), 'http://fake/bike/segments/2/recommend?exclude=S001');
      expect(p.fromAi, isTrue);
      expect(p.landmark!.spot.name, '협재해수욕장');
      expect(p.landmark!.reason, '물빛이 좋아요');
      expect(p.more.single.reason, '커피 한 잔');
    });

    test('한 번 받은 구간은 기억하고, 서버가 안 되면 직접 뽑는다', () async {
      final api = FakeApi();
      final c = SpotPickController(api: api, rng: Random(1));
      final seg1 = spots.where((s) => s.segmentId == 1).toList();
      await c.ensure(1, seg1);
      await c.ensure(1, seg1);
      expect(api.recommendCalls.length, 1);
      expect(c.pickOf(1)!.fromAi, isTrue);

      api.recommendFail = true;
      await c.reroll(1, seg1);
      expect(api.recommendCalls.last, (1, 'S002'));
      expect(c.pickOf(1)!.fromAi, isFalse); // 자동 추천
      expect(c.pickOf(1)!.landmark!.spot.id, isNot('S002'));
      expect(c.isLoading(1), isFalse);
    });
  });
}
