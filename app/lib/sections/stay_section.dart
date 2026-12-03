import 'package:flutter/material.dart';

import '../bike_format.dart';
import '../brand.dart';
import '../app_scope.dart';
import '../controllers/bike_controller.dart';
import '../controllers/stays_controller.dart';
import '../models/bike.dart';
import '../theme.dart';
import '../widgets/links.dart';
import '../widgets/section.dart';

/// 05 인증센터 근처에서 묵기. 인증센터마다 가장 가까운 숙소까지 몇 m 인지(TourAPI)와 숙소가 드문 곳을 알려 주고,
/// Trip.com · 카카오맵으로 숙소를 찾습니다. (예전 해시태그 거르기는 도움이 안 되어 뺌 — 2026-12-03)
class StaySection extends StatefulWidget {
  const StaySection({super.key, required this.bike});
  final BikeController bike;

  @override
  State<StaySection> createState() => _StaySectionState();
}

class _StaySectionState extends State<StaySection> {
  late final StaysController _stays = StaysController(api: AppScope.of(context).api)..ensure();

  @override
  void dispose() {
    _stays.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bike = widget.bike;
    return ListenableBuilder(listenable: _stays, builder: (context, _) => _build(bike));
  }

  Widget _build(BikeController bike) {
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
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      stayDayText(bike.segments, i),
                      style: const TextStyle(fontSize: 12, color: AppColors.primary, fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 2),
                    Text('${c.name} 인증센터', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                    const SizedBox(height: 8),
                    _Nearby(info: _stays.stays[c.id], loading: _stays.loading, failed: _stays.failed),
                    const SizedBox(height: 8),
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
            ),
          ),
      ],
    );
  }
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

/// 카드 안: 숙소까지 거리(두 줄). 숙소 이름 목록은 각자 찾으면 되어 뺌 (웹과 같음, 2026-12-03).
/// 못 받았으면 "없다" 가 아니라 "불러오지 못했다".
class _Nearby extends StatelessWidget {
  const _Nearby({required this.info, required this.loading, required this.failed});
  final CheckpointStays? info;
  final bool loading;
  final bool failed;

  @override
  Widget build(BuildContext context) {
    const muted = TextStyle(color: AppColors.muted, fontSize: 13);
    if (loading) return const Text('가까운 숙소를 찾는 중…', style: muted);
    if (failed) return const Text('가까운 숙소 목록을 불러오지 못했어요. Trip.com 가까운 순으로 찾아보세요.', style: muted);
    final s = info;
    if (s == null) return const SizedBox.shrink();
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: s.scarce ? const Color(0xFFFDECEA) : const Color(0xFFE6F6EE),
        borderRadius: BorderRadius.circular(10),
      ),
      child: Text(
        stayBadgeText(s),
        style: TextStyle(
          fontSize: 13,
          height: 1.6,
          fontWeight: FontWeight.w700,
          color: s.scarce ? AppColors.hard : AppColors.easy,
        ),
      ),
    );
  }
}
