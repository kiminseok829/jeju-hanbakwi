import 'package:flutter/foundation.dart';

import '../api/api_client.dart';
import '../models/ai.dart';
import 'safe_notifier.dart';

/// AI 질문 상태: 무엇을 물었는지, 답을 기다리는 중인지, 답 · 오류.
/// 홈의 검색창과 어디서나 떠 있는 AI 버튼이 같은 컨트롤러를 써서, 창을 닫았다 열어도 답이 남습니다.
class AskController extends ChangeNotifier with SafeNotifier {
  AskController({required this.api});

  final ApiClient api;

  String question = '';
  bool loading = false;
  AskAnswer? answer;
  String? error;

  /// 늦게 온 앞 질문의 답이 새 질문의 답을 덮지 않게 몇 번째 질문인지 셉니다.
  int _turn = 0;

  Future<void> ask(String text) async {
    final q = text.trim();
    if (q.isEmpty) {
      error = '궁금한 것을 적어 주세요. 예: 얼마나 힘들어?';
      answer = null;
      notifyListeners();
      return;
    }
    final turn = ++_turn;
    question = q;
    loading = true;
    answer = null;
    error = null;
    notifyListeners();
    try {
      final got = await api.postAsk(q);
      if (isDisposed || turn != _turn) return;
      answer = got;
    } on ApiException catch (e) {
      if (isDisposed || turn != _turn) return;
      error = e.message;
    }
    loading = false;
    notifyListeners();
  }
}
