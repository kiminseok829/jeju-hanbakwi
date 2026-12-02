import 'package:flutter/material.dart';

import '../theme.dart';

/// 구역 제목 + 작은 설명. (웹의 .section-head)
class SectionHead extends StatelessWidget {
  const SectionHead({super.key, required this.title, this.note, this.trailing});
  final String title;
  final String? note;
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
                if (note != null && note!.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(note!, style: const TextStyle(color: AppColors.muted, fontSize: 13)),
                ],
              ],
            ),
          ),
          ?trailing,
        ],
      ),
    );
  }
}

/// 숫자 하나를 크게 보여 주는 상자. (웹의 .stat)
class StatCard extends StatelessWidget {
  const StatCard({super.key, required this.label, required this.value, required this.sub});
  final String label;
  final String value;
  final String sub;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(color: AppColors.muted, fontSize: 12)),
            const SizedBox(height: 4),
            Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: AppColors.primary)),
            const SizedBox(height: 2),
            Text(sub, style: const TextStyle(color: AppColors.muted, fontSize: 12), maxLines: 2),
          ],
        ),
      ),
    );
  }
}

/// 난이도 표시(평지 · 언덕 · 오르막)를 색 알약으로.
class LevelBadge extends StatelessWidget {
  const LevelBadge(this.level, {super.key});
  final String level;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
      decoration: BoxDecoration(color: AppColors.level(level), borderRadius: BorderRadius.circular(AppRadius.pill)),
      child: Text(level, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
    );
  }
}

/// 작은 회색 안내 글. (웹의 .muted.source)
class SourceNote extends StatelessWidget {
  const SourceNote(this.text, {super.key});
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
        child: Text(text, style: const TextStyle(color: AppColors.muted, fontSize: 12, height: 1.5)),
      );
}
