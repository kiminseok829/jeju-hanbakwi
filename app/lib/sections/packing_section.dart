import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../theme.dart';
import '../widgets/packing_art.dart';
import '../widgets/section.dart';

/// 02 준비물 (웹의 "옷은 챙겼는데, 귤은요?"). 분류별로 묶고, "의외로 필요한 것만" 으로 거를 수 있습니다.
/// 줄 끝에는 물건 그림이 살짝 둥실거립니다(예전 '의외로 · 기본' 표시 자리). 밋밋하지 않게 — 2026-12-02 요청.
class PackingSection extends StatefulWidget {
  const PackingSection({super.key, required this.bike});
  final BikeController bike;

  @override
  State<PackingSection> createState() => _PackingSectionState();
}

class _PackingSectionState extends State<PackingSection> with SingleTickerProviderStateMixin {
  // 그림 20개가 함께 쓰는 시계 하나 (그림마다 시계를 두면 20개가 따로 돕니다).
  late final AnimationController _clock = AnimationController(vsync: this, duration: const Duration(milliseconds: 2600));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // 폰의 "애니메이션 줄이기" 를 켠 사람에게는 움직이지 않습니다. (웹의 prefers-reduced-motion 과 같음)
    if (MediaQuery.disableAnimationsOf(context)) {
      _clock.stop();
    } else if (!_clock.isAnimating) {
      _clock.repeat();
    }
  }

  @override
  void dispose() {
    _clock.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bike = widget.bike;
    final packing = AppScope.of(context).packing;
    return ListenableBuilder(
      listenable: packing,
      builder: (context, _) {
        final groups = packing.groups(bike.packing);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SectionHead(
              title: Brand.packingTitle,
              note: packing.progressText(bike.packing),
              trailing: FilterChip(
                label: const Text('의외로 필요한 것만'),
                selected: packing.onlySurprise,
                onSelected: (_) => packing.toggleSurprise(),
              ),
            ),
            if (groups.isEmpty)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Text('보여 줄 준비물이 없어요.', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted)),
              ),
            for (final (category, icon, items) in groups) ...[
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
                child: Text('$icon $category', style: const TextStyle(fontWeight: FontWeight.w700)),
              ),
              for (final it in items)
                CheckboxListTile(
                  value: packing.checked.contains(it.name),
                  onChanged: (_) => packing.toggle(it.name),
                  controlAffinity: ListTileControlAffinity.leading,
                  title: Text(
                    it.name,
                    style: TextStyle(decoration: packing.checked.contains(it.name) ? TextDecoration.lineThrough : null),
                  ),
                  subtitle: Text(it.why, style: const TextStyle(color: AppColors.muted)),
                  secondary: PackingArt(item: it, clock: _clock, done: packing.checked.contains(it.name)),
                ),
            ],
          ],
        );
      },
    );
  }
}
