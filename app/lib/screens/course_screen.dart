import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../bike_format.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../models/bike.dart';
import '../theme.dart';
import '../widgets/bike_data_view.dart';
import '../widgets/elevation_chart.dart';
import '../widgets/links.dart';
import '../widgets/section.dart';
import '../widgets/state_views.dart';

/// 코스·경사: 웹의 "한눈에 보는 오르막"(전체 그래프 + 표)과 "구간별 코스 이야기"(카드)를 한 화면에.
/// 좁은 폰 화면에서는 7칸짜리 표가 읽기 어려워서, 표의 값(오르는 높이·가장 가파른 곳)을 구간 카드 안에 넣었습니다.
class CourseScreen extends StatefulWidget {
  const CourseScreen({super.key});

  @override
  State<CourseScreen> createState() => _CourseScreenState();
}

class _CourseScreenState extends State<CourseScreen> {
  int? _selected; // 그래프에서 고른 구간(0부터)
  final _cardKeys = <int, GlobalKey>{};

  GlobalKey _keyOf(int i) => _cardKeys.putIfAbsent(i, GlobalKey.new);

  /// 그래프를 누르면 그 구간 카드로 내려갑니다. (웹: 그래프를 누르면 표·카드에서 그 구간을 보여 줌)
  void _select(int i) {
    setState(() => _selected = i);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final ctx = _keyOf(i).currentContext;
      if (ctx != null) Scrollable.ensureVisible(ctx, duration: const Duration(milliseconds: 300), alignment: 0.1);
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: BikeDataView(
          builder: (context, bike) {
            if (bike.segments.isEmpty) return const EmptyView(message: '구간 자료가 없어요.');
            final picked = _selected == null ? null : bike.segments[_selected!];
            return CenteredBody(
              maxWidth: 760,
              // 카드 10장을 한 번에 만들어 둡니다(SingleChildScrollView). 그래프를 눌러 먼 카드로 바로 내려가려면
              // 그 카드가 이미 만들어져 있어야 하기 때문입니다.
              child: SingleChildScrollView(
                padding: const EdgeInsets.only(bottom: 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const SectionHead(title: Brand.profileTitle, note: Brand.profileNote),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      child: Card(
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const LevelLegend(),
                              const SizedBox(height: 8),
                              LoopProfileChart(segments: bike.segments, selected: _selected, onTap: _select),
                              const SizedBox(height: 6),
                              Text(
                                picked == null
                                    ? '그래프를 누르면 그 구간 카드로 가요'
                                    : '${picked.name} · ${kmText(picked.km)}km · 최고 ${picked.maxHeight}m',
                                style: const TextStyle(fontSize: 13, color: AppColors.muted),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    const SectionHead(title: Brand.courseTitle, note: Brand.courseNote),
                    const Padding(
                      padding: EdgeInsets.symmetric(horizontal: 16),
                      child: LevelLegend(slopes: true),
                    ),
                    for (var i = 0; i < bike.segments.length; i++)
                      Padding(
                        key: _keyOf(i),
                        padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
                        child: _SegmentCard(bike: bike, index: i, active: _selected == i),
                      ),
                    const SourceNote(
                      '거리는 공식 코스 안내도, 시간·고도는 카카오맵 자전거 길찾기("자전거 도로우선", 평속 20km/h 기준) 값입니다. '
                      '"오르는 높이 합"과 "가장 가파른 곳"은 고도 그래프를 약 0.5km 간격으로 읽어 계산해서, 실제 짧은 급경사는 이보다 가파를 수 있어요.',
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ),
    );
  }
}

class _SegmentCard extends StatelessWidget {
  const _SegmentCard({required this.bike, required this.index, required this.active});
  final BikeController bike;
  final int index;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final Segment seg = bike.segments[index];
    final spots = bike.spotsOf(seg.id).length;
    final ends = bike.endsOf(seg);
    final hard = seg.level != '평지';
    return Card(
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.card),
        side: BorderSide(color: active ? AppColors.primary : AppColors.line, width: active ? 2 : 1),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                LevelBadge(seg.level),
                const SizedBox(width: 8),
                Text('${seg.id}구간 · ${kmText(seg.km)}km', style: const TextStyle(color: AppColors.muted)),
              ],
            ),
            const SizedBox(height: 6),
            Text(seg.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            SegmentProfileChart(segment: seg),
            const SizedBox(height: 8),
            Text(
              '누적 ${kmText(cumulativeKm(bike.segments, index + 1))}km · 약 ${durationText(seg.minutes)} · 최고 ${seg.maxHeight}m · 오르는 높이 합 약 ${seg.climb}m',
              style: const TextStyle(color: AppColors.muted, fontSize: 13),
            ),
            const SizedBox(height: 6),
            Text(seg.note, style: const TextStyle(height: 1.5)),
            if (hard) ...[
              const SizedBox(height: 6),
              Text('⚠️ 가장 가파른 곳: ${steepText(seg.steepest)}',
                  style: const TextStyle(color: AppColors.hard, fontWeight: FontWeight.w700, fontSize: 13)),
            ],
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                if (spots > 0)
                  OutlinedButton(
                    onPressed: () => AppScope.of(context).shell.goSpots(seg.id),
                    child: Text('📸 쉬어 갈 곳 $spots곳 보기'),
                  ),
                if (ends != null)
                  // 폰: 카카오맵 앱을 자전거 길찾기로 바로 엽니다. 앱이 없으면 카카오맵 웹으로.
                  // 크롬·컴퓨터: 앱 주소(kakaomap://)는 열 곳이 없으니 처음부터 웹으로.
                  LinkButton(
                    label: '카카오맵 자전거 길찾기',
                    url: isPhoneApp ? kakaoBikeAppUrl(ends.$1, ends.$2) : kakaoBikeWebUrl(ends.$1, ends.$2),
                    fallback: isPhoneApp ? kakaoBikeWebUrl(ends.$1, ends.$2) : null,
                    color: AppColors.kakao,
                    textColor: AppColors.ink,
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
