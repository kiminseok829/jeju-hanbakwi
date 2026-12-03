import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../controllers/spot_pick_controller.dart';
import '../theme.dart';
import '../widgets/section.dart';
import '../widgets/spot_card.dart';

/// 04 달리다 쉬어 가기 좋은 곳. 한꺼번에 59곳을 늘어놓으면 복잡해서(웹과 같이) 구간을 고르면 랜드마크 하나 + "더보기".
/// 랜드마크는 고정하지 않고 매번 무작위로 뽑습니다. 늘 같은 곳, 특히 카페 한 곳을 내세우면
/// "광고 받았나?" 하고 오히려 믿지 않게 되기 때문입니다(2026-12-02). AI 는 들를 이유와 둘러볼 순서만 정합니다.
class SpotsSection extends StatefulWidget {
  const SpotsSection({super.key, required this.bike});
  final BikeController bike;

  @override
  State<SpotsSection> createState() => _SpotsSectionState();
}

class _SpotsSectionState extends State<SpotsSection> {
  late final SpotPickController _picks = SpotPickController(api: AppScope.of(context).api);
  bool _more = false; // "더보기" 를 펼쳤는지
  int? _lastSegment;

  @override
  void dispose() {
    _picks.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bike = widget.bike;
    final shell = AppScope.of(context).shell;
    return ListenableBuilder(
      listenable: Listenable.merge([shell, _picks]),
      builder: (context, _) {
        final segId = shell.spotSegment;
        final list = bike.spotsOf(segId);
        // 다른 구간을 고르면(코스 장에서 넘어온 경우 포함) 접힌 상태로 시작하고, 추천을 받아 옵니다.
        if (_lastSegment != segId) {
          _lastSegment = segId;
          _more = false;
          WidgetsBinding.instance.addPostFrameCallback((_) => _picks.ensure(segId, list));
        }
        final seg = bike.segments.where((s) => s.id == segId).firstOrNull;
        final segName = seg?.name ?? '';
        final pick = _picks.pickOf(segId);
        final loading = _picks.isLoading(segId) || (pick == null && list.isNotEmpty);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            SectionHead(
              title: Brand.spotsTitle,
              note: '$segName · ${list.length}곳 · 전체 ${bike.spots.length}곳 (공공데이터 + 샘플)',
            ),
            // 구간 고르기: 한 줄로 두고 넘치면 옆으로 밉니다.
            SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: [
                  for (final s in bike.segments)
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      child: ChoiceChip(
                        label: Text('${s.name} ${bike.spotsOf(s.id).length}'),
                        selected: s.id == segId,
                        onSelected: bike.spotsOf(s.id).isEmpty ? null : (_) => shell.pickSpotSegment(s.id),
                      ),
                    ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            if (list.isEmpty)
              const Padding(
                padding: EdgeInsets.all(24),
                child: Text(
                  '이 구간에는 아직 등록된 곳이 없어요.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: AppColors.muted),
                ),
              )
            else ...[
              _PickHead(
                fromAi: pick?.fromAi,
                loading: loading,
                onReroll: () {
                  setState(() => _more = false);
                  _picks.reroll(segId, list);
                },
              ),
              if (loading)
                const _PickLoading()
              else ...[
                if (pick?.notice != null) // AI 사용량 한도에 걸린 까닭
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
                    child: Text(
                      pick!.notice!,
                      style: const TextStyle(fontSize: 13, color: AppColors.primaryDark, fontWeight: FontWeight.w700),
                    ),
                  ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                  child: BikeSpotCard(
                    spot: pick!.landmark!.spot,
                    segmentName: segName,
                    big: true,
                    aiReason: pick.fromAi ? pick.landmark!.reason : null,
                  ),
                ),
                if (pick.more.isNotEmpty)
                  Center(
                    child: TextButton(
                      onPressed: () => setState(() => _more = !_more),
                      child: Text(
                        _more ? '접기 ▴' : '이 구간 명소 ${pick.more.length}곳 더보기 ▾',
                        style: const TextStyle(color: AppColors.primary, fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                if (_more)
                  for (final m in pick.more)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                      child: BikeSpotCard(spot: m.spot, segmentName: segName, aiReason: pick.fromAi ? m.reason : null),
                    ),
              ],
            ],
            const SourceNote(Brand.spotsSource),
          ],
        );
      },
    );
  }
}

/// "🎲 이 구간 랜드마크 [AI 추천|자동 추천]  ↻ 다른 곳 추천받기" + 왜 무작위인지 한 줄.
class _PickHead extends StatelessWidget {
  const _PickHead({required this.fromAi, required this.loading, required this.onReroll});
  final bool? fromAi;
  final bool loading;
  final VoidCallback onReroll;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              // 좁은 폰에서는 제목과 표시가 두 줄로 접히게 (버튼 자리를 남겨 둠)
              Expanded(
                child: Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  children: [
                    const Text('🎲 이 구간 랜드마크', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                    if (!loading && fromAi != null)
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          gradient: fromAi! ? const LinearGradient(colors: [AppColors.primary, AppColors.aiEnd]) : null,
                          color: fromAi! ? null : AppColors.line,
                          borderRadius: BorderRadius.circular(AppRadius.pill),
                        ),
                        child: Text(
                          fromAi! ? 'AI 추천' : '자동 추천',
                          style: TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                            color: fromAi! ? Colors.white : AppColors.muted,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              TextButton.icon(
                onPressed: loading ? null : onReroll,
                icon: const Icon(Icons.refresh, size: 18),
                label: const Text('다른 곳 추천받기'),
              ),
            ],
          ),
          const Text(Brand.spotsPickNote, style: TextStyle(color: AppColors.muted, fontSize: 12)),
        ],
      ),
    );
  }
}

class _PickLoading extends StatelessWidget {
  const _PickLoading();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      child: Container(
        height: 180,
        decoration: BoxDecoration(
          border: Border.all(color: AppColors.line),
          borderRadius: BorderRadius.circular(AppRadius.card),
        ),
        child: const Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2)),
            SizedBox(height: 10),
            Text('AI 가 이 구간에서 들를 곳을 고르는 중…', style: TextStyle(color: AppColors.muted)),
          ],
        ),
      ),
    );
  }
}
