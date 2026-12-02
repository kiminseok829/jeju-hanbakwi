import 'dart:async';

import 'package:flutter/material.dart';

import '../bike_format.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../screens/plan_screen.dart';
import '../theme.dart';
import '../widgets/ai_bits.dart';
import '../widgets/links.dart';
import '../widgets/section.dart';

/// 01 홈: 웹 첫 화면(bike/index.html)처럼 AI 검색창 · 큰 슬라이드 · 일주 요약 · "며칠 동안 달려 볼까요?"(AI로 일정 짜기) · 함께 쓰면 좋은 곳.
/// AI 검색창을 맨 위에 둔 것은, 앱을 켜자마자 궁금한 것을 바로 물을 수 있게 하려는 것입니다.
class HomeSection extends StatelessWidget {
  const HomeSection({super.key, required this.bike});
  final BikeController bike;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const Padding(
          padding: EdgeInsets.fromLTRB(16, 12, 16, 8),
          child: Text('🚲 ${Brand.name}', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
        ),
        const AiSearchBar(),
        const SizedBox(height: 12),
        const _Slides(),
        _SummaryRow(bike: bike),
        _DaysBanner(totalKm: bike.summary!.totalKm),
        const SectionHead(title: '함께 쓰면 좋은 곳'),
        const Padding(
          padding: EdgeInsets.symmetric(horizontal: 16),
          child: Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              LinkButton(
                label: '카카오맵',
                url: 'https://map.kakao.com/?q=%EC%A0%9C%EC%A3%BC%20%ED%99%98%EC%83%81%EC%9E%90%EC%A0%84%EA%B1%B0%EA%B8%B8',
              ),
              LinkButton(label: 'Trip.com', url: 'https://kr.trip.com/hotels/list?city=737'),
              LinkButton(label: '기상청', url: 'https://www.weather.go.kr/w/index.do'),
            ],
          ),
        ),
      ],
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
          height: 300, // 첫 슬라이드의 코스 안내도와 제목이 함께 들어가는 높이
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
                        if (s.map.isNotEmpty) ...[_CourseMap(asset: s.map), const SizedBox(height: 10)],
                        Text(s.title, style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 4),
                        Text(s.sub, style: const TextStyle(color: Colors.white)),
                      ],
                    ),
                  );
                },
              ),
              // 코스 안내도가 있는 슬라이드는 그림과 겹치지 않게 이모지를 숨깁니다.
              if (Brand.slides[_index].map.isEmpty)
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

/// "며칠 동안 달려 볼까요?" — 일정을 고르면 하루 평균 거리와 느낌을 알려 주고, "AI로 일정 짜기" 로 그 일정을 AI 에게 맡깁니다.
/// 버튼은 고르기 전에도 늘 보입니다(기본 2박 3일). 눌러야 나타나면 이 기능이 있는 줄 모르고 지나치기 쉬워서.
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
                  ChoiceChip(label: Text(tripName(d)), selected: _days == d, onSelected: (_) => setState(() => _days = d)),
              ],
            ),
            const SizedBox(height: 12),
            Text(dayPlanText(widget.totalKm, _days), style: const TextStyle(fontWeight: FontWeight.w700)),
            const SizedBox(height: 14),
            _AiPlanButton(days: _days),
          ],
        ),
      ),
    );
  }
}

/// 웹 배너의 "AI로 일정 짜기" 버튼: 흰 카드에 AI 딱지 · 고른 일정 · 화살표.
class _AiPlanButton extends StatelessWidget {
  const _AiPlanButton({required this.days});
  final int days;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(18),
      elevation: 3,
      shadowColor: AppColors.primary.withValues(alpha: 0.3),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => openPlan(context, days),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 12, 16, 12),
          child: Row(
            children: [
              const AiBadge(size: 40),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(Brand.aiPlanButton, style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                    Text('${tripName(days)} · 날마다 어디까지 갈지 AI 가 짜 줘요', style: const TextStyle(color: AppColors.muted, fontSize: 13)),
                  ],
                ),
              ),
              const Icon(Icons.arrow_forward, color: AppColors.primaryDark),
            ],
          ),
        ),
      ),
    );
  }
}

/// 첫 슬라이드의 코스 안내도: 234km 한 바퀴와 인증센터 10곳을 흰 카드에 한눈에. 출처는 그림 아래 작게.
class _CourseMap extends StatelessWidget {
  const _CourseMap({required this.asset});
  final String asset;

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.fromLTRB(6, 6, 6, 2),
        decoration: BoxDecoration(
          color: const Color(0xFFF2F4F3), // 안내도 바탕색과 같게
          borderRadius: BorderRadius.circular(14),
          boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 14, offset: Offset(0, 6))],
        ),
        child: Column(
          children: [
            Expanded(
              child: Image.asset(
                asset,
                fit: BoxFit.contain,
                semanticLabel: '제주 환상자전거길 코스 안내도 — 인증센터 10곳과 구간별 거리',
              ),
            ),
            const Align(
              alignment: Alignment.centerRight,
              child: Text(Brand.courseMapCredit, style: TextStyle(fontSize: 10, color: AppColors.muted)),
            ),
          ],
        ),
      ),
    );
  }
}
