import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../bike_format.dart';
import '../brand.dart';
import '../theme.dart';
import '../widgets/bike_data_view.dart';
import '../widgets/section.dart';
import '../widgets/spot_card.dart';
import '../widgets/state_views.dart';

/// 달리다 쉬어 가기 좋은 곳. 한꺼번에 59곳을 늘어놓으면 복잡해서(웹과 같이) 구간을 고르면 대표 한 곳 + "더보기".
class SpotsScreen extends StatefulWidget {
  const SpotsScreen({super.key});

  @override
  State<SpotsScreen> createState() => _SpotsScreenState();
}

class _SpotsScreenState extends State<SpotsScreen> {
  bool _more = false; // "더보기" 를 펼쳤는지
  int? _lastSegment;

  @override
  Widget build(BuildContext context) {
    final shell = AppScope.of(context).shell;
    return Scaffold(
      body: SafeArea(
        child: BikeDataView(
          builder: (context, bike) => ListenableBuilder(
            listenable: shell,
            builder: (context, _) {
              final segId = shell.spotSegment;
              // 다른 구간을 고르면(코스 탭에서 넘어온 경우 포함) 접힌 상태로 시작합니다.
              if (_lastSegment != segId) {
                _lastSegment = segId;
                _more = false;
              }
              final seg = bike.segments.where((s) => s.id == segId).firstOrNull;
              final list = bike.spotsOf(segId);
              final top = featuredOf(list);
              final rest = list.where((s) => s != top).toList();
              final segName = seg?.name ?? '';
              return CenteredBody(
                maxWidth: 760,
                child: ListView(
                  padding: const EdgeInsets.only(bottom: 24),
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
                    if (top == null)
                      const Padding(
                        padding: EdgeInsets.only(top: 40),
                        child: EmptyView(message: '이 구간에는 아직 등록된 곳이 없어요.', icon: Icons.photo_camera_outlined),
                      )
                    else
                      Padding(
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                        child: BikeSpotCard(spot: top, segmentName: segName, big: true),
                      ),
                    if (rest.isNotEmpty)
                      Center(
                        child: TextButton(
                          onPressed: () => setState(() => _more = !_more),
                          child: Text(_more ? '접기 ▴' : '이 구간 명소 ${rest.length}곳 더보기 ▾',
                              style: const TextStyle(color: AppColors.primary, fontWeight: FontWeight.w700)),
                        ),
                      ),
                    if (_more)
                      for (final s in rest)
                        Padding(
                          padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                          child: BikeSpotCard(spot: s, segmentName: segName),
                        ),
                    const SourceNote(Brand.spotsSource),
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
