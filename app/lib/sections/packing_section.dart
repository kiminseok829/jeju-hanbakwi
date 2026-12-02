import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../theme.dart';
import '../widgets/section.dart';

/// 02 준비물 (웹의 "옷은 챙겼는데, 귤은요?"). 분류별로 묶고, "의외로 필요한 것만" 으로 거를 수 있습니다.
class PackingSection extends StatelessWidget {
  const PackingSection({super.key, required this.bike});
  final BikeController bike;

  @override
  Widget build(BuildContext context) {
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
                  secondary: _KindTag(surprise: it.surprise),
                ),
            ],
          ],
        );
      },
    );
  }
}

/// "의외로" · "기본" 작은 표시.
class _KindTag extends StatelessWidget {
  const _KindTag({required this.surprise});
  final bool surprise;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
        decoration: BoxDecoration(
          color: surprise ? const Color(0xFFFFF1E4) : AppColors.sand,
          borderRadius: BorderRadius.circular(AppRadius.pill),
        ),
        child: Text(
          surprise ? '의외로' : '기본',
          style: TextStyle(fontSize: 12, color: surprise ? AppColors.primary : AppColors.muted),
        ),
      );
}
