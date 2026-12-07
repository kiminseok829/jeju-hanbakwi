import 'package:flutter/material.dart';

import '../bike_format.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../theme.dart';
import '../widgets/links.dart';
import '../widgets/section.dart';
import '../widgets/spot_card.dart';

/// 05 인증센터 근처에서 묵기. 인증센터마다 하루를 마치기 좋은 이유와 Trip.com(가까운 순) · 카카오맵 버튼.
/// 숙소 거리 글씨(1km 안 숙소 N곳 · 가장 가까운 숙소)는 뺐어요: Trip.com 가까운 순으로 충분해서 (웹과 같음, 2026-12-03)
class StaySection extends StatelessWidget {
  const StaySection({super.key, required this.bike});
  final BikeController bike;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SectionHead(title: Brand.stayTitle, note: Brand.stayBody),
        const _Tip(),
        const SourceNote(Brand.stayAsk),
        for (final (i, c) in bike.checkpoints.indexed)
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
            child: Card(
              clipBehavior: Clip.antiAlias,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  // 웹과 같게: 위에 근처 관광지 사진 + 인증센터 이름, 아래에 사진 출처
                  Stack(
                    children: [
                      NetPhoto(url: c.imageUrl, height: 150),
                      Positioned(left: 10, bottom: 10, child: _NameTag('${c.name} 인증센터')),
                    ],
                  ),
                  if (c.imageCredit != null && c.imageCredit!.isNotEmpty)
                    InkWell(
                      onTap: c.imageSourceUrl == null ? null : () => openLink(context, c.imageSourceUrl!),
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(14, 6, 14, 0),
                        child: Text(
                          '${c.photoNote == null ? '' : '${c.photoNote} · '}사진: ${c.imageCredit}',
                          style: const TextStyle(
                            fontSize: 11,
                            color: AppColors.muted,
                            decoration: TextDecoration.underline,
                          ),
                        ),
                      ),
                    ),
                  Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          stayDayText(bike.segments, i),
                          style: const TextStyle(fontSize: 12, color: AppColors.primary, fontWeight: FontWeight.w700),
                        ),
                        // 이름은 웹처럼 사진 위에만 (두 번 쓰지 않음)
                        const SizedBox(height: 6),
                        Text(c.stayNote, style: const TextStyle(height: 1.5)),
                        const SizedBox(height: 10),
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            LinkButton(label: 'Trip.com 가까운 순', url: tripComUrl(c), color: AppColors.trip),
                            LinkButton(label: '지도', url: kakaoStayUrl(c)),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

/// 사진 왼쪽 아래의 인증센터 이름 (웹 .stay-name)
class _NameTag extends StatelessWidget {
  const _NameTag(this.name);
  final String name;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
    decoration: BoxDecoration(
      color: AppColors.ink.withValues(alpha: 0.7),
      borderRadius: BorderRadius.circular(AppRadius.pill),
    ),
    child: Text(
      name,
      style: const TextStyle(color: AppColors.surface, fontWeight: FontWeight.w700, fontSize: 13),
    ),
  );
}

/// 맨 위 안내 한 덩어리. 숙소가 드문 곳은 카드의 빨간 ⚠ 표시로만 알립니다 (긴 안내 문단은 읽기 어려워 뺌, 웹과 같음).
class _Tip extends StatelessWidget {
  const _Tip();

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 4, 16, 0),
      padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(12),
        border: const Border(left: BorderSide(color: AppColors.primaryDark, width: 5)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            Brand.stayTipTitle,
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: AppColors.primaryDark),
          ),
          const SizedBox(height: 4),
          const Text(Brand.stayTipBody, style: TextStyle(height: 1.5)),
        ],
      ),
    );
  }
}
