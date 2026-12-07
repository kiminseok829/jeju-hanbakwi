import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../bike_format.dart';
import '../models/ai.dart';
import 'safe_notifier.dart';

/// 대화창의 말풍선 하나. [kind]: me(내 말) · ai(AI 말) · summary(서버가 센 km 요약) · error(연결 문제).
class ChatLine {
  final String kind;
  final String text;
  const ChatLine(this.kind, this.text);
}

/// AI 일정 창의 상태 — 웹 bike/plan.js 와 같은 흐름입니다.
/// 창이 열리면 고른 조건으로 AI 에게 일정을 받고(start), 대화로 고칩니다(send).
/// 하루 나누기 계산과 AI 답 검사는 서버(/bike/plan)가 하고, 여기서는 대화와 화면 상태만 다룹니다.
class PlanController extends ChangeNotifier with SafeNotifier {
  PlanController({required this.api, int days = 3}) : days = days.clamp(1, 10);

  final ApiClient api;

  int days;
  int start = 1; // 출발 인증센터 id (1 = 용두암)
  DateTime? date; // 출발 날짜 (고르면 미리보기에 날짜가 붙음)
  List<PlanDay> plan = [];
  bool fromAi = false; // 지금 미리보기가 AI 가 짠 것인지 (아니면 거리로만 나눈 자동 일정)
  bool busy = false;
  bool otherMode = false; // "기타" 를 눌러 날 수를 말로 정하는 중
  final List<ChatLine> lines = [];
  final List<({String role, String text})> _history = [];

  /// 창이 처음 열릴 때: 인사하고 지금 조건으로 일정을 받아 옵니다.
  Future<void> begin() {
    lines.add(ChatLine('ai',
        '안녕하세요! ${tripName(days)} 일정을 짜 볼게요. 하루는 인증센터에서 마치는 게 기본이고, "하루 30km 이하로 세밀하게", "둘째 날은 위미항에서 묵고 싶어" 처럼 말하면 쉼터·포구에서도 멈추게 조절해 드려요.'));
    return _ask('이 조건으로 일정을 짜 줘.', auto: true);
  }

  Future<void> pickDays(int value) {
    if (busy) return Future.value();
    days = value;
    otherMode = false;
    return _conditionsChanged();
  }

  Future<void> pickStart(int checkpointId) {
    if (busy || checkpointId == start) return Future.value();
    start = checkpointId;
    return _conditionsChanged();
  }

  /// 날짜는 표시만 바뀌어 AI 에게 다시 묻지 않습니다.
  void pickDate(DateTime? value) {
    date = value;
    notifyListeners();
  }

  /// "기타": 버튼에 없는 일정(당일, 5박 6일 이상)은 말로 정하게 합니다.
  void pickOther() {
    otherMode = true;
    lines.add(const ChatLine('ai', '원하는 일정을 말해 주세요. 예: "하루 만에 다 돌고 싶어", "열흘 동안 천천히", "보름 동안 하루 15km 씩만" (며칠이든 돼요)'));
    notifyListeners();
  }

  Future<void> send(String text) {
    final t = text.trim();
    if (t.isEmpty || busy) return Future.value();
    lines.add(ChatLine('me', t));
    return _ask(t);
  }

  /// 일정을 받지 못했을 때 "다시 받기".
  Future<void> retry() => busy ? Future.value() : _conditionsChanged();

  Future<void> _conditionsChanged() {
    plan = []; // 새 조건의 일정이 올 때까지 미리보기를 비워 "짜는 중" 으로 보여 줌
    return _ask('조건을 바꿨어요: ${tripName(days)}. 이 조건으로 일정을 다시 짜 줘.', auto: true);
  }

  Future<void> _ask(String message, {bool auto = false}) async {
    busy = true;
    notifyListeners();
    try {
      final r = await api.postPlan(
        message: message,
        days: days,
        start: start,
        current: plan,
        history: List.of(_history),
        auto: auto,
      );
      if (isDisposed) return;
      plan = r.days;
      days = r.days.isEmpty ? days : r.days.length;
      fromAi = r.fromAi;
      lines.add(ChatLine('ai', r.reply));
      if (r.summary.isNotEmpty) lines.add(ChatLine('summary', r.summary));
      for (final n in r.notes) {
        lines.add(ChatLine('summary', n));
      }
      if (!auto) _history.addAll([(role: 'user', text: message), (role: 'ai', text: r.reply)]);
    } on ApiException catch (e) {
      if (isDisposed) return;
      lines.add(ChatLine('error',
          '${e.message} ${plan.isEmpty ? '' : '일정은 바꾸지 않았어요. '}잠시 뒤 다시 말해 주세요.'));
    }
    busy = false;
    notifyListeners();
  }
}
