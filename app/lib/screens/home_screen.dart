import 'dart:async';

import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../bike_format.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../theme.dart';
import '../widgets/bike_data_view.dart';
import '../widgets/links.dart';
import '../widgets/section.dart';

/// 홈: 웹 첫 화면(bike/index.html)의 큰 슬라이드 · 일주 요약 · "며칠 동안 달려 볼까요?" · 바로가기 · 함께 쓰면 좋은 곳.
class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: BikeDataView(
          builder: (context, bike) => ListView(
            padding: const EdgeInsets.only(bottom: 24),
            children: [
              const Padding(
                padding: EdgeInsets.fromLTRB(16, 12, 16, 8),
                child: Text('🚲 ${Brand.name}', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              ),
              const _Slides(),
              _SummaryRow(bike: bike),
              _DaysBanner(totalKm: bike.summary!.totalKm),
              const _QuickMenu(),
              const SectionHead(title: '함께 쓰면 좋은 곳'),
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 16),
                child: Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    LinkButton(label: '카카오맵', url: 'https://map.kakao.com/?q=%EC%A0%9C%EC%A3%BC%20%ED%99%98%EC%83%81%EC%9E%90%EC%A0%84%EA%B1%B0%EA%B8%B8'),
                    LinkButton(label: 'Trip.com', url: 'https://kr.trip.com/hotels/list?city=737'),
                    LinkButton(label: '기상청', url: 'https://www.weather.go.kr/w/index.do'),
                  ],
                ),
              ),
              const SourceNote(Brand.footer),
            ],
          ),
        ),
      ),
    );
  }
}

/// 큰 슬라이드. 5초마다 넘어가고, 손으로 넘기면 시계를 처음부터 다시 셉니다. (웹과 같음)
class _Slides extends StatefulWidget {
  const _Slides();

  @override
  State<_Slides> createState() => _SlidesState();
}

class _SlidesState extends State<_Slides> {
  static const _interval = Duration(seconds: 5);
  final _page = PageController();
  Timer? _timer;
  int _index = 0;
  bool _auto = true;

  @override
  void initState() {
    super.initState();
    _restart();
  }

  void _restart() {
    _timer?.cancel();
    if (!_auto) return;
    _timer = Timer.periodic(_interval, (_) {
      if (!_page.hasClients) return;
      final next = (_index + 1) % Brand.slides.length;
      _page.animateToPage(next, duration: const Duration(milliseconds: 400), curve: Curves.easeOut);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _page.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.card),
        child: SizedBox(
          height: 220,
          child: Stack(
            children: [
              PageView.builder(
                controller: _page,
                itemCount: Brand.slides.length,
                onPageChanged: (i) {
                  setState(() => _index = i);
                  _restart();
                },
                itemBuilder: (context, i) {
                  final s = Brand.slides[i];
                  return Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [for (final c in s.sky) Color(c)],
                      ),
                    ),
                    padding: const EdgeInsets.fromLTRB(20, 20, 20, 44),
                    alignment: Alignment.bottomLeft,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(s.title,
                            style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 4),
                        Text(s.sub, style: const TextStyle(color: Colors.white)),
                      ],
                    ),
                  );
                },
              ),
              const Positioned(right: 20, top: 16, child: Text('🚴‍♀️🍊', style: TextStyle(fontSize: 40))),
              Positioned(
                left: 20,
                right: 8,
                bottom: 6,
                child: Row(
                  children: [
                    Text('${_index + 1}/${Brand.slides.length}', style: const TextStyle(color: Colors.white)),
                    const Spacer(),
                    IconButton(
                      tooltip: _auto ? '자동 넘김 멈춤' : '자동 넘김 켜기',
                      color: Colors.white,
                      icon: Icon(_auto ? Icons.pause : Icons.play_arrow),
                      onPressed: () {
                        setState(() => _auto = !_auto);
                        _restart();
                      },
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// 일주 요약 숫자 네 개 (서버 /bike/summary).
class _SummaryRow extends StatelessWidget {
  const _SummaryRow({required this.bike});
  final BikeController bike;

  @override
  Widget build(BuildContext context) {
    final s = bike.summary!;
    final highest = bike.segments.where((x) => x.id == s.highestSegmentId).firstOrNull;
    final cards = [
      StatCard(label: '전체 거리', value: '${kmText(s.totalKm)}km', sub: '인증센터 ${s.checkpoints}곳 · ${s.segments}구간'),
      StatCard(label: '가장 높은 곳', value: '${s.highestMeters}m', sub: highest?.name ?? ''),
      StatCard(label: '평지 구간', value: '${s.flatPercent}%', sub: '최고 고도 40m 미만 ${kmText(s.flatKm)}km'),
      StatCard(label: '달리는 시간', value: '약 ${durationText(s.ridingMinutes)}', sub: '평속 20km/h, 쉬는 시간 제외'),
    ];
    // 한 줄에 둘(넓은 화면은 넷). 상자 높이는 글 길이에 맞추고, 같은 줄끼리는 높이를 맞춥니다.
    // (높이를 고정하면 작은 폰이나 큰 글씨 설정에서 글이 넘칩니다)
    final perRow = MediaQuery.sizeOf(context).width >= 700 ? 4 : 2;
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      child: Column(
        children: [
          for (var r = 0; r < cards.length; r += perRow)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: IntrinsicHeight(
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    for (var i = r; i < r + perRow && i < cards.length; i++) ...[
                      if (i > r) const SizedBox(width: 8),
                      Expanded(child: cards[i]),
                    ],
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }
}

/// "며칠 동안 달려 볼까요?" — 일정을 고르면 하루 평균 거리와 느낌을 알려 줍니다.
class _DaysBanner extends StatefulWidget {
  const _DaysBanner({required this.totalKm});
  final double totalKm;

  @override
  State<_DaysBanner> createState() => _DaysBannerState();
}

class _DaysBannerState extends State<_DaysBanner> {
  int _days = 3;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          color: const Color(0xFFFFF1E4), // 웹 --orange-soft
          borderRadius: BorderRadius.circular(AppRadius.card),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(Brand.daysSmall, style: TextStyle(color: AppColors.primary, fontWeight: FontWeight.w700)),
            const SizedBox(height: 4),
            const Text(Brand.daysTitle, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final d in const [2, 3, 4, 5])
                  ChoiceChip(
                    label: Text(tripName(d)),
                    selected: _days == d,
                    onSelected: (_) => setState(() => _days = d),
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Text(dayPlanText(widget.totalKm, _days), style: const TextStyle(fontWeight: FontWeight.w700)),
          ],
        ),
      ),
    );
  }
}

/// 웹의 떠 있는 "QUICK MENU" 자리: 앱은 탭으로 바로 갑니다.
class _QuickMenu extends StatelessWidget {
  const _QuickMenu();

  @override
  Widget build(BuildContext context) {
    final shell = AppScope.of(context).shell;
    const items = [
      ('🎒', '준비물', Tabs.packing),
      ('⛰️', '코스·경사', Tabs.course),
      ('📸', '쉼터', Tabs.spots),
      ('🏨', '숙소', Tabs.stay),
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
      child: Row(
        children: [
          for (final (icon, label, tab) in items)
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 4),
                child: Card(
                  child: InkWell(
                    onTap: () => shell.goTab(tab),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      child: Column(
                        children: [
                          Text(icon, style: const TextStyle(fontSize: 24)),
                          const SizedBox(height: 4),
                          Text(label, style: const TextStyle(fontSize: 13)),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
