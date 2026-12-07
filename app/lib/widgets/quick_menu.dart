import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../theme.dart';

/// 웹 첫 화면 오른쪽 위의 "＋ QUICK MENU" 와 같은 바로가기. 누르면 목록이 펼쳐지고, 고르면 닫힙니다.
/// 항목·순서는 웹(bike/index.html .quick-list)과 같게 둡니다. 웹의 "경사"·"길찾기" 는 둘 다 코스·경사 장에 있습니다.
const quickItems = [
  (label: '🎒 준비물', section: Sections.packing),
  (label: '⛰️ 경사', section: Sections.course),
  (label: '🗺️ 길찾기', section: Sections.course),
  (label: '📸 쉼터', section: Sections.spots),
  (label: '🏨 숙소', section: Sections.stay),
];

class QuickMenu extends StatefulWidget {
  const QuickMenu({super.key, required this.onGo, required this.onTop});
  final ValueChanged<int> onGo; // 장 번호(Sections)
  final VoidCallback onTop; // 지금 장의 맨 위로

  @override
  State<QuickMenu> createState() => _QuickMenuState();
}

class _QuickMenuState extends State<QuickMenu> {
  bool _open = false;

  void _pick(VoidCallback go) {
    setState(() => _open = false);
    go();
  }

  @override
  Widget build(BuildContext context) {
    const itemStyle = TextStyle(fontSize: 14, fontWeight: FontWeight.w500, color: AppColors.ink);
    Widget item(String label, VoidCallback go) => InkWell(
          onTap: () => _pick(go),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
            child: Text(label, style: itemStyle),
          ),
        );
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.end,
      children: [
        Semantics(
          button: true,
          expanded: _open,
          label: '바로가기 메뉴',
          child: Material(
            color: AppColors.ink,
            borderRadius: BorderRadius.circular(12),
            child: InkWell(
              borderRadius: BorderRadius.circular(12),
              onTap: () => setState(() => _open = !_open),
              child: const SizedBox(
                width: 54,
                height: 54,
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text('＋', style: TextStyle(color: AppColors.surface, fontSize: 20, height: 1)),
                    Text('QUICK\nMENU',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: AppColors.surface, fontSize: 8, fontWeight: FontWeight.w700, height: 1.1)),
                  ],
                ),
              ),
            ),
          ),
        ),
        if (_open) ...[
          const SizedBox(height: 8),
          Material(
            color: AppColors.surface,
            elevation: 6,
            borderRadius: BorderRadius.circular(12),
            clipBehavior: Clip.antiAlias,
            child: IntrinsicWidth(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  for (final q in quickItems) item(q.label, () => widget.onGo(q.section)),
                  item('⬆ 맨 위로', widget.onTop),
                ],
              ),
            ),
          ),
        ],
      ],
    );
  }
}
