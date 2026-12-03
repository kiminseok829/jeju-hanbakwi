import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../controllers/ask_controller.dart';
import '../models/ai.dart';
import '../screens/plan_screen.dart';
import '../theme.dart';
import 'ai_bits.dart';

/// AI 질문 창을 아래에서 올립니다. [question] 을 주면 열자마자 물어봅니다.
/// 웹 bike/ask.js 처럼 짧은 답과 "이어서 보기" 항목을 보여 주고, 항목을 누르면 그 장으로 넘어갑니다.
Future<void> showAskSheet(BuildContext context, {String? question}) {
  final ask = AppScope.of(context).ask;
  if (question != null) ask.ask(question);
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: AppColors.sand,
    builder: (_) => _AskSheet(ask: ask, shell: AppScope.of(context).shell),
  );
}

class _AskSheet extends StatefulWidget {
  const _AskSheet({required this.ask, required this.shell});
  final AskController ask;
  final ShellController shell;

  @override
  State<_AskSheet> createState() => _AskSheetState();
}

class _AskSheetState extends State<_AskSheet> {
  late final _text = TextEditingController(text: widget.ask.question);

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  void _ask(String q) {
    _text.text = q;
    FocusScope.of(context).unfocus();
    widget.ask.ask(q);
  }

  /// "이어서 보기" 를 누르면 창을 닫고 그 장으로.
  void _open(AskRef r) {
    Navigator.of(context).pop();
    widget.shell.openRef(r.id, segmentId: r.segmentId);
  }

  @override
  Widget build(BuildContext context) {
    // 키보드가 올라오면 그만큼 창을 올립니다.
    final keyboard = MediaQuery.viewInsetsOf(context).bottom;
    return Padding(
      padding: EdgeInsets.only(bottom: keyboard),
      child: ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.85),
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
          children: [
            const Row(children: [AiBadge(), SizedBox(width: 8), Text('AI에게 물어보기', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800))]),
            const SizedBox(height: 12),
            TextField(
              controller: _text,
              autofocus: widget.ask.question.isEmpty,
              maxLength: 200,
              textInputAction: TextInputAction.search,
              onSubmitted: _ask,
              decoration: InputDecoration(
                counterText: '',
                hintText: Brand.askHint,
                suffixIcon: IconButton(tooltip: '질문하기', icon: const Icon(Icons.send), onPressed: () => _ask(_text.text)),
              ),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final q in Brand.askExamples)
                  ActionChip(label: Text(q, style: const TextStyle(fontSize: 13)), onPressed: () => _ask(q)),
              ],
            ),
            const SizedBox(height: 12),
            ListenableBuilder(listenable: widget.ask, builder: (context, _) => _result()),
            const SizedBox(height: 12),
            // 일정 짜기도 AI 기능이라 같은 창에서 바로 갈 수 있게 둡니다.
            OutlinedButton.icon(
              icon: const AiBadge(size: 22),
              label: const Text('${Brand.aiPlanButton} · 날마다 어디까지 갈지'),
              onPressed: () {
                Navigator.of(context).pop();
                openPlan(context, 3);
              },
            ),
          ],
        ),
      ),
    );
  }

  Widget _result() {
    final ask = widget.ask;
    if (ask.loading) {
      return const Padding(
        padding: EdgeInsets.all(20),
        child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2)),
          SizedBox(width: 10),
          Text('답을 찾는 중…', style: TextStyle(color: AppColors.muted)),
        ]),
      );
    }
    if (ask.error != null) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(children: [
            const Icon(Icons.cloud_off, color: AppColors.muted),
            const SizedBox(width: 10),
            Expanded(child: Text(ask.error!)),
            if (ask.question.isNotEmpty) TextButton(onPressed: () => ask.ask(ask.question), child: const Text('다시 시도')),
          ]),
        ),
      );
    }
    final a = ask.answer;
    if (a == null) {
      return const Text('궁금한 것을 적거나 위의 예시를 눌러 보세요.', style: TextStyle(color: AppColors.muted));
    }
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 한도에 걸렸으면 "연결 전" 이 아니라 서버가 준 까닭을 그대로 보여 줍니다 (docs/api.md 의 notice)
            if (a.notice != null)
              Text(a.notice!, style: const TextStyle(fontSize: 13, color: AppColors.primaryDark, fontWeight: FontWeight.w700))
            else
              Text(
                a.fromAi ? 'AI 답변 · ${a.model ?? 'Gemini'} · 틀릴 수 있으니 중요한 건 출발 전 확인하세요' : '자동 답변 · AI 연결 전이라 자료로 계산했어요',
                style: const TextStyle(fontSize: 12, color: AppColors.muted),
              ),
            const SizedBox(height: 6),
            Text(a.answer, style: const TextStyle(height: 1.55)),
            if (a.refs.isNotEmpty) ...[
              const SizedBox(height: 12),
              const Text('앱에서 이어서 보기', style: TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              for (final r in a.refs)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  dense: true,
                  leading: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(color: AppColors.primary.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(8)),
                    child: Text(r.kind, style: const TextStyle(fontSize: 12, color: AppColors.primaryDark, fontWeight: FontWeight.w700)),
                  ),
                  title: Text(r.title, style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: r.sub.isEmpty ? null : Text(r.sub, maxLines: 1, overflow: TextOverflow.ellipsis),
                  trailing: const Text('보기 ›', style: TextStyle(color: AppColors.primaryDark, fontWeight: FontWeight.w700)),
                  onTap: () => _open(r),
                ),
            ],
          ],
        ),
      ),
    );
  }
}
