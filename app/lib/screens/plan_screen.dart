import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../bike_format.dart';
import '../brand.dart';
import '../config.dart';
import '../controllers/plan_controller.dart';
import '../models/ai.dart';
import '../models/bike.dart';
import '../theme.dart';
import '../widgets/ai_bits.dart';
import '../widgets/links.dart';
import '../widgets/section.dart';
import '../widgets/state_views.dart';

/// AI 일정 창을 엽니다. [days] 는 홈에서 고른 날 수.
Future<void> openPlan(BuildContext context, int days) =>
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => PlanScreen(days: days)));

/// AI 일주 일정 만들기 — 웹 bike/plan.html 과 같은 순서입니다.
/// 기본 조건(일정 · 출발 인증센터 · 출발 날짜) → AI 와 대화 → 고른 내용 · 하루 나누기 미리보기 → 이 일정으로 도전!
/// (웹은 넓은 화면에서 왼쪽·오른쪽 두 칸, 폰에서는 이 순서로 한 줄)
class PlanScreen extends StatefulWidget {
  const PlanScreen({super.key, required this.days});
  final int days;

  @override
  State<PlanScreen> createState() => _PlanScreenState();
}

class _PlanScreenState extends State<PlanScreen> {
  late final PlanController _plan = PlanController(api: AppScope.of(context).api, days: widget.days);
  final _input = TextEditingController();
  final _inputFocus = FocusNode();
  final _chatKey = GlobalKey();
  final _log = ScrollController();
  bool _begun = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_begun) {
      _begun = true;
      _plan.addListener(_scrollLogToEnd);
      _plan.begin();
    }
  }

  @override
  void dispose() {
    _plan.dispose();
    _input.dispose();
    _inputFocus.dispose();
    _log.dispose();
    super.dispose();
  }

  /// 새 말풍선이 오면 대화창을 맨 아래로.
  void _scrollLogToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_log.hasClients) _log.jumpTo(_log.position.maxScrollExtent);
    });
  }

  void _send([String? text]) {
    final t = text ?? _input.text;
    _input.clear();
    _plan.send(t);
  }

  /// 떠 있는 AI 버튼: 대화창으로 데려가 바로 쓸 수 있게 커서를 둡니다.
  void _goChat() {
    final ctx = _chatKey.currentContext;
    if (ctx != null) Scrollable.ensureVisible(ctx, duration: const Duration(milliseconds: 400), alignment: 0.1);
    _inputFocus.requestFocus();
  }

  @override
  Widget build(BuildContext context) {
    final checkpoints = AppScope.of(context).bike.checkpoints;
    return Scaffold(
      appBar: AppBar(title: const Text(Brand.planTitle)),
      floatingActionButton: AiFab(label: 'AI와 일정 다듬기', onPressed: _goChat),
      body: ListenableBuilder(
        listenable: _plan,
        builder: (context, _) => ListView(
          padding: const EdgeInsets.only(bottom: 96), // 떠 있는 AI 버튼에 마지막 내용이 가리지 않게
          children: [
            CenteredBody(
              maxWidth: 860,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  _head(),
                  _conditions(checkpoints),
                  _chat(),
                  _summary(checkpoints),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _head() => Padding(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(Brand.planTitle, style: TextStyle(color: AppColors.primary, fontWeight: FontWeight.w700)),
            const SizedBox(height: 4),
            Text('${tripName(_plan.days)} 일정, 어떻게 달려 볼까요?', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            const Text(Brand.planBody, style: TextStyle(color: AppColors.muted)),
          ],
        ),
      );

  Widget _group(String title, String? note, Widget child) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text.rich(TextSpan(children: [
                  TextSpan(text: title, style: const TextStyle(fontWeight: FontWeight.w700)),
                  if (note != null) TextSpan(text: '  $note', style: const TextStyle(color: AppColors.muted, fontSize: 12)),
                ])),
                const SizedBox(height: 10),
                child,
              ],
            ),
          ),
        ),
      );

  Widget _conditions(List<Checkpoint> checkpoints) {
    final p = _plan;
    final other = ![2, 3, 4, 5].contains(p.days) || p.otherMode;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _group(
          '일정',
          null,
          Wrap(spacing: 6, runSpacing: 6, children: [
            for (final d in const [2, 3, 4, 5])
              ChoiceChip(label: Text(tripName(d)), selected: !other && p.days == d, onSelected: p.busy ? null : (_) => p.pickDays(d)),
            ChoiceChip(label: const Text('기타'), selected: other, onSelected: p.busy ? null : (_) => p.pickOther()),
          ]),
        ),
        _group(
          '출발 인증센터',
          '여기서 출발해 한 바퀴 돌아 다시 여기로',
          DropdownButton<int>(
            value: p.start,
            isExpanded: true,
            items: [for (final c in checkpoints) DropdownMenuItem(value: c.id, child: Text(c.name))],
            onChanged: p.busy ? null : (v) => v == null ? null : p.pickStart(v),
          ),
        ),
        _group(
          '출발 날짜',
          '고르면 날짜별로 보여 줘요',
          OutlinedButton.icon(
            icon: const Icon(Icons.calendar_month),
            label: Text(p.date == null ? '날짜 고르기' : '${p.date!.year}. ${p.date!.month}. ${p.date!.day}.'),
            onPressed: () async {
              final now = DateTime.now();
              final picked = await showDatePicker(
                context: context,
                initialDate: p.date ?? now,
                firstDate: DateTime(now.year, now.month, now.day),
                lastDate: DateTime(now.year + 1, now.month, now.day),
              );
              if (picked != null) p.pickDate(picked);
            },
          ),
        ),
      ],
    );
  }

  Widget _chat() {
    final p = _plan;
    final suggestions = p.otherMode ? Brand.otherSuggestions : Brand.planSuggestions;
    return Padding(
      key: _chatKey,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Row(children: [
                AiBadge(size: 36),
                SizedBox(width: 10),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('AI와 일정 다듬기', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                    Text('짜 준 일정을 말로 고쳐 보세요. 아래 일정이 바로 바뀌어요.', style: TextStyle(color: AppColors.muted, fontSize: 12)),
                  ]),
                ),
              ]),
              const SizedBox(height: 10),
              Container(
                height: 260,
                decoration: BoxDecoration(color: AppColors.sand, borderRadius: BorderRadius.circular(12)),
                child: ListView(
                  controller: _log,
                  padding: const EdgeInsets.all(10),
                  children: [
                    for (final l in p.lines) _Bubble(l),
                    if (p.busy) const _Bubble(ChatLine('waiting', '일정을 짜는 중이에요…')),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              Wrap(spacing: 6, runSpacing: 6, children: [
                for (final s in suggestions)
                  ActionChip(label: Text(s, style: const TextStyle(fontSize: 13)), onPressed: p.busy ? null : () => _send(s)),
              ]),
              const SizedBox(height: 8),
              Row(children: [
                Expanded(
                  child: TextField(
                    controller: _input,
                    focusNode: _inputFocus,
                    enabled: !p.busy,
                    maxLength: 300,
                    textInputAction: TextInputAction.send,
                    onSubmitted: (_) => _send(),
                    decoration: InputDecoration(counterText: '', hintText: p.otherMode ? '예: 하루 만에 다 돌고 싶어' : '예: 둘째 날 좀 짧게 해줘'),
                  ),
                ),
                const SizedBox(width: 8),
                FilledButton(onPressed: p.busy ? null : _send, child: const Text('보내기')),
              ]),
            ],
          ),
        ),
      ),
    );
  }

  Widget _summary(List<Checkpoint> checkpoints) {
    final p = _plan;
    final startName = checkpoints.where((c) => c.id == p.start).map((c) => c.name).firstOrNull ?? '';
    final picked = [
      tripName(p.days),
      '$startName 출발',
      p.date == null ? '날짜 미정' : '${p.date!.month}/${p.date!.day} 출발',
      p.fromAi ? '✨ AI 가 짠 일정' : '거리로만 나눈 일정',
      '인증센터에서 하루 마침',
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFFFF4EA), Color(0xFFFFE2C7)]),
          borderRadius: BorderRadius.circular(AppRadius.card),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('고른 내용', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            Wrap(spacing: 6, runSpacing: 6, children: [
              for (final t in picked)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(color: AppColors.surface, borderRadius: BorderRadius.circular(AppRadius.pill)),
                  child: Text(t, style: const TextStyle(fontSize: 13)),
                ),
            ]),
            const SizedBox(height: 16),
            const Text('하루 나누기 미리보기', style: TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            if (p.plan.isEmpty && p.busy)
              const Padding(padding: EdgeInsets.all(24), child: LoadingView(message: 'AI 가 일정을 짜는 중…'))
            else if (p.plan.isEmpty)
              Column(children: [
                const EmptyView(message: '일정을 받지 못했어요.', icon: Icons.cloud_off),
                OutlinedButton(onPressed: p.retry, child: const Text('다시 받기')),
              ])
            else
              for (var n = 0; n < p.plan.length; n++) _DayTile(label: planDayLabel(n, p.date), day: p.plan[n]),
            const SizedBox(height: 12),
            FilledButton(
              onPressed: p.busy || p.plan.isEmpty
                  ? null
                  : () => openLink(context, tripPageUrl(bikeSiteUrl, start: p.start, days: p.plan, date: p.date)),
              child: const Text('🚩 이 일정으로 도전!'),
            ),
            const SizedBox(height: 6),
            const Text('지도 위 전체 루트는 웹 화면으로 열려요. ${Brand.planFineNote}',
                style: TextStyle(color: AppColors.muted, fontSize: 12)),
          ],
        ),
      ),
    );
  }
}

/// 대화창의 말풍선. 내 말은 오른쪽 주황, AI 말은 왼쪽 흰 바탕.
class _Bubble extends StatelessWidget {
  const _Bubble(this.line);
  final ChatLine line;

  @override
  Widget build(BuildContext context) {
    final me = line.kind == 'me';
    final (bg, fg) = switch (line.kind) {
      'me' => (AppColors.primary, Colors.white),
      'summary' => (AppColors.primary.withValues(alpha: 0.1), AppColors.primaryDark),
      'error' => (const Color(0xFFFDECEA), AppColors.hard),
      _ => (AppColors.surface, AppColors.ink),
    };
    return Align(
      alignment: me ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: 6),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        constraints: const BoxConstraints(maxWidth: 300),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(14)),
        child: Text(line.text,
            style: TextStyle(color: fg, height: 1.45, fontSize: line.kind == 'summary' ? 13 : 14,
                fontStyle: line.kind == 'waiting' ? FontStyle.italic : null)),
      ),
    );
  }
}

/// 미리보기 하루: "1일차 · 12/5(토)" / 용두암 → 송악산 / 77km · 최고 24m [평지] / 💬 한마디
class _DayTile extends StatelessWidget {
  const _DayTile({required this.label, required this.day});
  final String label;
  final PlanDay day;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: const TextStyle(color: AppColors.primary, fontSize: 12, fontWeight: FontWeight.w700)),
              const SizedBox(height: 2),
              Text('${day.fromName} → ${day.toName}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
              const SizedBox(height: 4),
              Row(children: [
                Text('${kmText(day.km)}km · 최고 ${day.maxHeight}m', style: const TextStyle(color: AppColors.muted)),
                const SizedBox(width: 6),
                LevelBadge(day.level),
              ]),
              if (day.tip.isNotEmpty) ...[
                const SizedBox(height: 6),
                Text('💬 ${day.tip}', style: const TextStyle(height: 1.45)),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
