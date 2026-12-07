import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../bike_format.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../models/bike.dart';
import '../theme.dart';
import '../widgets/elevation_chart.dart';
import '../widgets/links.dart';
import '../widgets/section.dart';

/// 03 코스·경사: 전체 그래프 + 구간 카드 한 장 (옆으로 밀거나 번호를 눌러 넘김).
/// 폰에서는 7칸 표가 글만 많아 보여서 뺐고, 같은 값(시간·최고·오르는 높이·가장 가파른 곳)은 카드에 있습니다.
class CourseSection extends StatefulWidget {
  const CourseSection({super.key, required this.bike});
  final BikeController bike;

  @override
  State<CourseSection> createState() => _CourseSectionState();
}

class _CourseSectionState extends State<CourseSection> {
  int? _selected; // 그래프·번호로 고른 구간(0부터). 고르기 전에는 1구간 카드를 보여 줌
  int _dir = 1; // 넘기는 방향 (카드가 들어오는 쪽)
  final _cardKey = GlobalKey();

  /// 그래프를 누르면 그 구간 카드로 바꾸고, 카드가 보이게 내려갑니다.
  void _select(int i, {bool scroll = true}) {
    setState(() {
      _dir = i >= (_selected ?? 0) ? 1 : -1;
      _selected = i;
    });
    if (!scroll) return;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final ctx = _cardKey.currentContext;
      if (ctx != null) Scrollable.ensureVisible(ctx, duration: const Duration(milliseconds: 300), alignment: 0.1);
    });
  }

  /// 이전·다음 (옆으로 밀기도 같음). 끝에서는 그대로.
  void _step(int delta) {
    final next = (_selected ?? 0) + delta;
    if (next >= 0 && next < widget.bike.segments.length) _select(next, scroll: false);
  }

  @override
  Widget build(BuildContext context) {
    final bike = widget.bike;
    if (bike.segments.isEmpty) {
      return const Padding(
        padding: EdgeInsets.all(24),
        child: Text('구간 자료가 없어요.', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted)),
      );
    }
    final picked = _selected == null ? null : bike.segments[_selected!];
    final shown = _selected ?? 0;
    return Column(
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
                        ? '그래프를 누르면 아래 카드가 그 구간으로 바뀌어요'
                        : '${picked.name} · ${kmText(picked.km)}km · 최고 ${picked.maxHeight}m',
                    style: const TextStyle(fontSize: 13, color: AppColors.muted),
                  ),
                ],
              ),
            ),
          ),
        ),
        const SectionHead(title: Brand.courseTitle, note: Brand.courseNote),
        const Padding(padding: EdgeInsets.symmetric(horizontal: 16), child: LevelLegend(slopes: true)),
        _SegmentPicker(segments: bike.segments, selected: shown, onTap: (i) => _select(i, scroll: false)),
        Padding(
          key: _cardKey,
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 0),
          child: GestureDetector(
            // 카드 높이가 구간마다 달라서 PageView(높이 고정) 대신 밀기 동작만 받아 한 장씩 바꿉니다.
            onHorizontalDragEnd: (d) {
              final v = d.primaryVelocity ?? 0;
              if (v.abs() > 200) _step(v < 0 ? 1 : -1);
            },
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              transitionBuilder: (child, anim) {
                final incoming = child.key == ValueKey(shown);
                final from = Offset((incoming ? 0.15 : -0.15) * _dir, 0);
                return FadeTransition(
                  opacity: anim,
                  child: SlideTransition(position: Tween(begin: from, end: Offset.zero).animate(anim), child: child),
                );
              },
              layoutBuilder: (current, previous) =>
                  Stack(alignment: Alignment.topCenter, children: [...previous, if (current != null) current]),
              child: _SegmentCard(key: ValueKey(shown), bike: bike, index: shown),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(8, 4, 8, 0),
          child: Row(
            children: [
              TextButton(onPressed: shown > 0 ? () => _step(-1) : null, child: const Text('◀ 이전')),
              Expanded(
                child: Text('${shown + 1} / ${bike.segments.length} · 옆으로 밀어도 넘어가요',
                    textAlign: TextAlign.center, style: const TextStyle(color: AppColors.muted, fontSize: 12)),
              ),
              TextButton(
                  onPressed: shown < bike.segments.length - 1 ? () => _step(1) : null, child: const Text('다음 ▶')),
            ],
          ),
        ),
        const SourceNote(
          '거리는 공식 코스 안내도, 시간·고도는 카카오맵 자전거 길찾기("자전거 도로우선", 평속 20km/h 기준) 값입니다. '
          '"오르는 높이 합"과 "가장 가파른 곳"은 고도 그래프를 약 0.5km 간격으로 읽어 계산해서, 실제 짧은 급경사는 이보다 가파를 수 있어요.',
        ),
      ],
    );
  }
}

class _SegmentCard extends StatelessWidget {
  const _SegmentCard({super.key, required this.bike, required this.index});
  final BikeController bike;
  final int index;

  @override
  Widget build(BuildContext context) {
    final Segment seg = bike.segments[index];
    final spots = bike.spotsOf(seg.id).length;
    final ends = bike.endsOf(seg);
    final hard = seg.level != '평지';
    return Card(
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
            // 숫자는 긴 한 줄 대신 작은 칸 네 개로 (한눈에 보기 쉽게)
            Row(
              children: [
                _Stat('시간', '약 ${durationText(seg.minutes)}'),
                _Stat('최고', '${seg.maxHeight}m'),
                _Stat('오르는 높이', '약 ${seg.climb}m'),
                _Stat('누적', '${kmText(cumulativeKm(bike.segments, index + 1))}km'),
              ],
            ),
            const SizedBox(height: 6),
            Text(seg.note, style: const TextStyle(height: 1.5)),
            if (hard) ...[
              const SizedBox(height: 6),
              Text(
                '⚠️ 가장 가파른 곳: ${steepText(seg.steepest)}',
                style: const TextStyle(color: AppColors.hard, fontWeight: FontWeight.w700, fontSize: 13),
              ),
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

/// 카드 안의 작은 숫자 칸 (이름 위, 값 아래)
class _Stat extends StatelessWidget {
  const _Stat(this.label, this.value);
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: const TextStyle(color: AppColors.muted, fontSize: 11)),
            const SizedBox(height: 2),
            Text(value,
                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13),
                maxLines: 1,
                overflow: TextOverflow.ellipsis),
          ],
        ),
      );
}

/// 구간 번호 줄: 1~10 동그라미 (테두리 색 = 난이도, 채워진 것 = 지금 카드). 누르면 그 구간 카드로.
class _SegmentPicker extends StatelessWidget {
  const _SegmentPicker({required this.segments, required this.selected, required this.onTap});
  final List<Segment> segments;
  final int selected;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) => SizedBox(
        height: 52,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
          itemCount: segments.length,
          separatorBuilder: (_, _) => const SizedBox(width: 4),
          itemBuilder: (_, i) {
            final on = i == selected;
            final color = AppColors.level(segments[i].level);
            return Semantics(
              button: true,
              selected: on,
              label: '${segments[i].id}구간',
              child: InkWell(
                key: ValueKey('구간번호 ${segments[i].id}'), // 테스트에서 찾기 쉽게
                customBorder: const CircleBorder(),
                onTap: () => onTap(i),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  width: 32, // 폰 폭(약 400)에 1~10 이 한 줄로 다 보이게
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: on ? color : Colors.white,
                    border: Border.all(color: color, width: 2),
                  ),
                  child: Text('${segments[i].id}',
                      style: TextStyle(fontWeight: FontWeight.w700, color: on ? Colors.white : AppColors.ink)),
                ),
              ),
            );
          },
        ),
      );
}
