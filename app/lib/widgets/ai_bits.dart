import 'package:flutter/material.dart';

import '../brand.dart';
import '../theme.dart';
import 'ai_ask_sheet.dart';

/// 주황 "AI" 딱지. 웹의 .ai-badge 와 같은 모양이라, 어디서 보든 "여기는 AI" 라고 알아보게 합니다.
class AiBadge extends StatelessWidget {
  const AiBadge({super.key, this.size = 28, this.inverted = false});
  final double size;
  final bool inverted; // 주황 바탕 위에 놓을 때는 흰 딱지

  @override
  Widget build(BuildContext context) {
    return Container(
      width: size,
      height: size,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: inverted ? Colors.white : null,
        gradient: inverted ? null : const LinearGradient(colors: [AppColors.primary, AppColors.aiEnd]),
        borderRadius: BorderRadius.circular(size * 0.3),
      ),
      child: Text('AI',
          style: TextStyle(
              color: inverted ? AppColors.primaryDark : Colors.white, fontWeight: FontWeight.w900, fontSize: size * 0.42)),
    );
  }
}

/// 홈 맨 위 AI 검색창. 앱을 켜자마자 궁금한 것을 바로 물을 수 있게 첫 줄에 둡니다.
/// 누르면(또는 예시를 고르면) 답을 보여 주는 AI 창이 아래에서 올라옵니다.
class AiSearchBar extends StatefulWidget {
  const AiSearchBar({super.key});

  @override
  State<AiSearchBar> createState() => _AiSearchBarState();
}

class _AiSearchBarState extends State<AiSearchBar> {
  final _text = TextEditingController();

  @override
  void dispose() {
    _text.dispose();
    super.dispose();
  }

  void _ask(String q) {
    FocusScope.of(context).unfocus();
    showAskSheet(context, question: q);
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TextField(
            controller: _text,
            maxLength: 200,
            textInputAction: TextInputAction.search,
            onSubmitted: _ask,
            decoration: InputDecoration(
              counterText: '',
              hintText: Brand.askHint,
              prefixIcon: const Padding(padding: EdgeInsets.all(10), child: AiBadge()),
              suffixIcon: IconButton(
                tooltip: '질문하기',
                icon: const Icon(Icons.search),
                onPressed: () => _ask(_text.text),
              ),
            ),
          ),
          const SizedBox(height: 8),
          // 예시 질문: 무엇을 물어볼 수 있는지 보여 주고, 누르면 바로 물어봅니다.
          SizedBox(
            height: 36,
            child: ListView(
              scrollDirection: Axis.horizontal,
              children: [
                for (final q in Brand.askExamples)
                  Padding(
                    padding: const EdgeInsets.only(right: 6),
                    child: ActionChip(
                      label: Text(q, style: const TextStyle(fontSize: 13)),
                      onPressed: () {
                        _text.text = q;
                        _ask(q);
                      },
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// 어느 장에서나 오른쪽 아래에 떠 있는 AI 버튼. 숨어 있으면 AI 기능이 있는 줄 모르고 지나치기 쉬워서 늘 보이게 둡니다.
class AiFab extends StatelessWidget {
  const AiFab({super.key, this.label = 'AI에게 물어보기', required this.onPressed});
  final String label;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      label: label,
      excludeSemantics: true,
      child: Material(
        color: Colors.transparent,
        elevation: 6,
        shadowColor: AppColors.primary.withValues(alpha: 0.5),
        shape: const StadiumBorder(),
        child: Ink(
          decoration: const ShapeDecoration(
            shape: StadiumBorder(),
            gradient: LinearGradient(colors: [AppColors.primary, AppColors.aiEnd]),
          ),
          child: InkWell(
            customBorder: const StadiumBorder(),
            onTap: onPressed,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(8, 8, 18, 8),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const AiBadge(size: 32, inverted: true),
                  const SizedBox(width: 8),
                  Text(label, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 15)),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
