import 'package:flutter/material.dart';

import '../admin_format.dart';
import '../app_scope.dart';
import '../controllers/admin_controller.dart';
import '../theme.dart';

/// 첫 화면 맨 아래 "🔒 관리자" → 관리자 화면 (웹 bike/admin.html 과 같은 순서·문구).
/// 1) 로그인 → 2) AI 에게 시키기 · 탭(쉼터·준비물·인증센터·구간) · 찾기 · 목록 · 더 보기 → 3) 추가·고치기 창.
/// 버튼이 보여도 막는 일은 서버가 합니다 (아이디·비밀번호는 서버 api/.env 에만).
Future<void> openAdmin(BuildContext context) =>
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => const AdminScreen()));

class AdminScreen extends StatefulWidget {
  const AdminScreen({super.key, this.controller});
  final AdminController? controller; // 테스트에서 꽂아 넣기용

  @override
  State<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends State<AdminScreen> {
  late final AdminController _c = widget.controller ?? AdminController(api: AppScope.of(context).api);
  bool _begun = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_begun) {
      _begun = true;
      _c.begin();
    }
  }

  @override
  void dispose() {
    if (widget.controller == null) _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: _c,
      builder: (context, _) => Scaffold(
        appBar: AppBar(
          title: const Text('🛠️ 관리자'),
          actions: [
            if (_c.loggedIn) ...[
              const Center(child: Text('관리자로 로그인함', style: TextStyle(fontSize: 12, color: AppColors.muted))),
              TextButton(onPressed: _c.logout, child: const Text('로그아웃')),
            ],
          ],
        ),
        body: _c.loggedIn ? _Panel(c: _c) : _Login(c: _c),
      ),
    );
  }
}

// ---------------------------------------------------------------- 1) 로그인

class _Login extends StatefulWidget {
  const _Login({required this.c});
  final AdminController c;

  @override
  State<_Login> createState() => _LoginState();
}

class _LoginState extends State<_Login> {
  final _user = TextEditingController();
  final _pass = TextEditingController();

  @override
  void dispose() {
    _user.dispose();
    _pass.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_user.text.isEmpty || _pass.text.isEmpty || widget.c.loggingIn) return;
    final pass = _pass.text;
    _pass.clear(); // 비밀번호는 칸에 남기지 않음 (웹과 같음)
    await widget.c.login(_user.text, pass);
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.c;
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const Text('관리자 아이디와 비밀번호로 들어가요.', style: TextStyle(color: AppColors.muted)),
        const SizedBox(height: 16),
        TextField(
          controller: _user,
          maxLength: 100,
          autofillHints: const [AutofillHints.username],
          decoration: const InputDecoration(labelText: '아이디', border: OutlineInputBorder(), counterText: ''),
          textInputAction: TextInputAction.next,
        ),
        const SizedBox(height: 12),
        TextField(
          controller: _pass,
          maxLength: 200,
          obscureText: true,
          autofillHints: const [AutofillHints.password],
          decoration: const InputDecoration(labelText: '비밀번호', border: OutlineInputBorder(), counterText: ''),
          onSubmitted: (_) => _submit(),
        ),
        const SizedBox(height: 16),
        FilledButton(onPressed: c.loggingIn ? null : _submit, child: const Text('로그인')),
        if (c.loginMsg.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 12),
            child: Text(c.loginMsg, style: const TextStyle(color: AppColors.hard)),
          ),
      ],
    );
  }
}

// ---------------------------------------------------------------- 2) 관리

class _Panel extends StatefulWidget {
  const _Panel({required this.c});
  final AdminController c;

  @override
  State<_Panel> createState() => _PanelState();
}

class _PanelState extends State<_Panel> {
  final _search = TextEditingController();

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _remove(Map<String, dynamic> row) async {
    final c = widget.c;
    final ok = await _confirm(context, '"${rowTitle(c.kind, row)}" 을(를) 지울까요? 되돌릴 수 없어요.', yes: '지우기');
    if (ok) await c.remove(row);
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.c;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
      children: [
        _AiBox(c: c),
        const SizedBox(height: 16),
        // 탭: 쉼터 · 준비물 · 인증센터 · 구간
        Wrap(spacing: 8, children: [
          for (final k in adminKinds)
            ChoiceChip(
              label: Text(k.label),
              selected: c.kind == k.key,
              onSelected: (_) {
                _search.clear();
                c.pickKind(k.key);
              },
            ),
        ]),
        const SizedBox(height: 12),
        // 찾기 · (쉼터만) 구간 거르기 · 새로 추가
        TextField(
          controller: _search,
          maxLength: 50,
          textInputAction: TextInputAction.search,
          onSubmitted: (v) => c.search(text: v),
          decoration: InputDecoration(
            hintText: '찾을 글자 (이름·주소·메모 …)',
            border: const OutlineInputBorder(),
            isDense: true,
            counterText: '',
            suffixIcon: IconButton(icon: const Icon(Icons.search), tooltip: '찾기', onPressed: () => c.search(text: _search.text)),
          ),
        ),
        const SizedBox(height: 8),
        Row(children: [
          if (c.kind == 'spots')
            Expanded(
              child: DropdownButtonFormField<String>(
                initialValue: c.segment,
                isDense: true,
                decoration: const InputDecoration(border: OutlineInputBorder(), isDense: true, labelText: '구간으로 거르기'),
                items: [
                  const DropdownMenuItem(value: '', child: Text('모든 구간')),
                  for (var i = 1; i <= 10; i++) DropdownMenuItem(value: '$i', child: Text('$i구간')),
                ],
                onChanged: (v) => c.search(text: _search.text, seg: v ?? ''),
              ),
            )
          else
            const Spacer(),
          if (c.info.canCreate) ...[
            const SizedBox(width: 8),
            FilledButton(onPressed: () => _openEditor(context, c, null), child: const Text('＋ 새로 추가')),
          ],
        ]),
        const SizedBox(height: 12),
        if (c.listMsg.isNotEmpty) Text(c.listMsg, style: const TextStyle(color: AppColors.muted)),
        const SizedBox(height: 4),
        for (final row in c.items)
          Card(
            child: ListTile(
              title: Text(rowTitle(c.kind, row), style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text(rowSub(c.kind, row)),
              trailing: Wrap(spacing: 4, children: [
                OutlinedButton(onPressed: () => _openEditor(context, c, row), child: const Text('고치기')),
                if (c.info.canCreate)
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(foregroundColor: AppColors.hard),
                    onPressed: () => _remove(row),
                    child: const Text('지우기'),
                  ),
              ]),
            ),
          ),
        if (c.next != null && !c.loading)
          OutlinedButton(onPressed: () => c.loadList(more: true), child: const Text('더 보기')),
      ],
    );
  }
}

// ---------------------------------------------------------------- AI 에게 시키기

class _AiBox extends StatefulWidget {
  const _AiBox({required this.c});
  final AdminController c;

  @override
  State<_AiBox> createState() => _AiBoxState();
}

class _AiBoxState extends State<_AiBox> {
  final _msg = TextEditingController();

  @override
  void dispose() {
    _msg.dispose();
    super.dispose();
  }

  Future<void> _ask() async {
    if (await widget.c.aiAsk(_msg.text)) _msg.clear();
  }

  Future<void> _apply() async {
    final c = widget.c;
    if (c.pickedHasDelete && !await _confirm(context, '지우기가 들어 있어요. 되돌릴 수 없는데 적용할까요?', yes: '적용')) return;
    await c.aiApply();
  }

  @override
  Widget build(BuildContext context) {
    final c = widget.c;
    final going = c.aiHistory.isNotEmpty;
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Text('🤖 AI 에게 시키기', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
            const Text('준비물 추가·고치기·지우기·정리, 쉼터 글 다듬기 · 미리보기를 보고 더 말해서 여러 번 손볼 수 있어요',
                style: TextStyle(fontSize: 12, color: AppColors.muted)),
            // 대화 기록
            for (final h in c.aiHistory)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: Text.rich(TextSpan(children: [
                  TextSpan(text: h.role == 'user' ? '나 ' : 'AI ', style: const TextStyle(fontWeight: FontWeight.w800)),
                  TextSpan(text: h.text),
                ])),
              ),
            const SizedBox(height: 8),
            TextField(
              controller: _msg,
              maxLength: 500,
              minLines: 2,
              maxLines: 4,
              decoration: InputDecoration(
                border: const OutlineInputBorder(),
                counterText: '', // 웹처럼 글자 수는 안 보임 (500자에서 멈춤)
                hintText: going
                    ? '더 고칠 점을 말해 주세요. 예) 우비 이유는 더 짧게 / 보조배터리도 넣어 줘 / 지우기는 빼 줘'
                    : '예) 우비랑 보조배터리 준비물에 추가해 줘 / 준비물 분류 정리해 줘 / 용두암 한마디 다듬어 줘',
              ),
            ),
            FilledButton(onPressed: c.aiBusy ? null : _ask, child: Text(going ? '더 말하기' : 'AI 에게 묻기')),
            if (c.aiMsg.isNotEmpty)
              Padding(padding: const EdgeInsets.only(top: 8), child: Text(c.aiMsg, style: const TextStyle(color: AppColors.muted))),
            if (c.aiPreview) ...[
              if (c.aiSummary.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(c.aiSummary, style: const TextStyle(fontWeight: FontWeight.w700)),
                ),
              for (var i = 0; i < c.aiChanges.length; i++) _ChangeTile(change: c.aiChanges[i], picked: c.aiPicked.contains(i), onTap: () => c.togglePick(i)),
              for (final s in c.aiSkipped) Text('빼 둔 것: $s', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
              const SizedBox(height: 8),
              Wrap(spacing: 8, children: [
                if (c.aiChanges.isNotEmpty)
                  FilledButton(onPressed: c.aiBusy ? null : _apply, child: const Text('✅ 확정 — 고른 것 적용')),
                OutlinedButton(onPressed: c.aiBusy ? null : c.aiClear, child: const Text('처음부터')),
              ]),
            ],
          ],
        ),
      ),
    );
  }
}

/// AI 제안 한 줄: 체크칸 + "➕ 추가 · 준비물 · 우비" + 바뀌는 칸(전 → 후) + 까닭
class _ChangeTile extends StatelessWidget {
  const _ChangeTile({required this.change, required this.picked, required this.onTap});
  final Map<String, dynamic> change;
  final bool picked;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final reason = (change['reason'] ?? '').toString();
    return CheckboxListTile(
      value: picked,
      onChanged: (_) => onTap(),
      controlAffinity: ListTileControlAffinity.leading,
      contentPadding: EdgeInsets.zero,
      title: Text(aiChangeTitle(change), style: const TextStyle(fontWeight: FontWeight.w700)),
      subtitle: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final d in aiChangeDiff(change))
            Text.rich(TextSpan(children: [
              TextSpan(text: '${d.label} ', style: const TextStyle(color: AppColors.muted)),
              if (d.before != null)
                TextSpan(text: d.before, style: const TextStyle(decoration: TextDecoration.lineThrough, color: AppColors.hard)),
              if (d.before != null && d.after != null) const TextSpan(text: ' → '),
              if (d.after != null) TextSpan(text: d.after, style: const TextStyle(color: AppColors.easy, fontWeight: FontWeight.w600)),
            ])),
          if (reason.isNotEmpty) Text('까닭: $reason', style: const TextStyle(fontSize: 12)),
        ],
      ),
    );
  }
}

// ---------------------------------------------------------------- 3) 추가 · 고치기 창

Future<void> _openEditor(BuildContext context, AdminController c, Map<String, dynamic>? row) => showDialog(
      context: context,
      builder: (_) => _EditDialog(c: c, row: row),
    );

class _EditDialog extends StatefulWidget {
  const _EditDialog({required this.c, required this.row});
  final AdminController c;
  final Map<String, dynamic>? row; // null 이면 새로 추가

  @override
  State<_EditDialog> createState() => _EditDialogState();
}

class _EditDialogState extends State<_EditDialog> {
  late final AdminKind _kind = widget.c.info;
  late final Map<String, Object> _start = widget.row == null ? {} : toForm(_kind.key, widget.row!);
  late final Map<String, TextEditingController> _text = {
    for (final f in _kind.fields)
      if (f.type != FieldType.bool) f.name: TextEditingController(text: (_start[f.name] ?? '').toString()),
  };
  late final Map<String, bool> _checks = {
    for (final f in _kind.fields)
      if (f.type == FieldType.bool) f.name: _start[f.name] == true,
  };
  final _form = GlobalKey<FormState>();
  String _msg = '';
  bool _saving = false;

  @override
  void dispose() {
    for (final t in _text.values) {
      t.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    if (!_form.currentState!.validate()) return;
    setState(() {
      _saving = true;
      _msg = '저장하는 중…';
    });
    final values = <String, Object?>{for (final e in _text.entries) e.key: e.value.text, ..._checks};
    final error = await widget.c.save(widget.row, values);
    if (!mounted) return;
    if (error == null) {
      Navigator.of(context).pop(); // 저장됨 (또는 로그인이 풀려 로그인 화면으로)
      return;
    }
    setState(() {
      _saving = false;
      _msg = error;
    });
  }

  Widget _field(AdminField f) {
    final locked = widget.row != null && f.lockOnEdit;
    if (f.type == FieldType.bool) {
      return CheckboxListTile(
        value: _checks[f.name],
        title: Text(f.label),
        contentPadding: EdgeInsets.zero,
        controlAffinity: ListTileControlAffinity.leading,
        onChanged: (v) => setState(() => _checks[f.name] = v ?? false),
      );
    }
    final number = f.type == FieldType.int || f.type == FieldType.float;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: TextFormField(
        controller: _text[f.name],
        enabled: !locked,
        minLines: f.type == FieldType.longtext ? 3 : 1,
        maxLines: f.type == FieldType.longtext ? 6 : 1,
        keyboardType: number ? TextInputType.numberWithOptions(decimal: f.type == FieldType.float, signed: true) : null,
        decoration: InputDecoration(labelText: f.label, border: const OutlineInputBorder(), isDense: true),
        validator: (v) {
          final t = (v ?? '').trim();
          if (f.required && t.isEmpty) return '꼭 채워 주세요.';
          if (t.isNotEmpty && f.type == FieldType.int && int.tryParse(t) == null) return '정수를 넣어 주세요.';
          if (t.isNotEmpty && f.type == FieldType.float && double.tryParse(t) == null) return '숫자를 넣어 주세요.';
          return null;
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final row = widget.row;
    return AlertDialog(
      title: Text(row == null ? '${_kind.label} 새로 추가' : '${_kind.label} 고치기 — ${rowTitle(_kind.key, row)}'),
      scrollable: true,
      content: Form(
        key: _form,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            for (final f in _kind.fields) _field(f),
            if (_msg.isNotEmpty) Text(_msg, style: const TextStyle(color: AppColors.hard)),
          ],
        ),
      ),
      actions: [
        TextButton(onPressed: () => Navigator.of(context).pop(), child: const Text('닫기')),
        FilledButton(onPressed: _saving ? null : _save, child: const Text('저장')),
      ],
    );
  }
}

/// 되돌릴 수 없는 일 앞에서 한 번 더 묻기 (웹 confirm 과 같음)
Future<bool> _confirm(BuildContext context, String text, {required String yes}) async =>
    await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        content: Text(text),
        actions: [
          TextButton(onPressed: () => Navigator.of(ctx).pop(false), child: const Text('취소')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.hard),
            onPressed: () => Navigator.of(ctx).pop(true),
            child: Text(yes),
          ),
        ],
      ),
    ) ??
    false;
