import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../theme.dart';
import '../widgets/bike_data_view.dart';
import '../widgets/section.dart';
import '../widgets/state_views.dart';

/// 준비물 체크리스트 (웹의 "옷은 챙겼는데, 귤은요?"). 분류별로 묶고, "의외로 필요한 것만" 으로 거를 수 있습니다.
class PackingScreen extends StatelessWidget {
  const PackingScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final packing = AppScope.of(context).packing;
    return Scaffold(
      body: SafeArea(
        child: BikeDataView(
          builder: (context, bike) => ListenableBuilder(
            listenable: packing,
            builder: (context, _) {
              final groups = packing.groups(bike.packing);
              return CenteredBody(
                maxWidth: 760,
                child: ListView(
                  padding: const EdgeInsets.only(bottom: 24),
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
                        padding: EdgeInsets.only(top: 40),
                        child: EmptyView(message: '보여 줄 준비물이 없어요.', icon: Icons.backpack_outlined),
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
                            style: TextStyle(
                              decoration: packing.checked.contains(it.name) ? TextDecoration.lineThrough : null,
                            ),
                          ),
                          subtitle: Text(it.why, style: const TextStyle(color: AppColors.muted)),
                          secondary: _KindTag(surprise: it.surprise),
                        ),
                    ],
                  ],
                ),
              );
            },
          ),
        ),
      ),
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
