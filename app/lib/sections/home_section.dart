import 'dart:async';

import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../bike_format.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../controllers/wind_controller.dart';
import '../screens/admin_screen.dart';
import '../screens/plan_screen.dart';
import '../screens/wind_screen.dart';
import '../theme.dart';
import '../widgets/ai_bits.dart';
import '../widgets/slide_art.dart';
import '../widgets/links.dart';
import '../widgets/logo_mark.dart';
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
          child: Row(
            children: [
              LogoMark(size: 34),
              SizedBox(width: 8),
              Text(Brand.name, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            ],
          ),
        ),
        const AiSearchBar(),
        const SizedBox(height: 12),
        const _Slides(),
        const _TodayWeather(),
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
                url:
                    'https://map.kakao.com/?q=%EC%A0%9C%EC%A3%BC%20%ED%99%98%EC%83%81%EC%9E%90%EC%A0%84%EA%B1%B0%EA%B8%B8',
              ),
              LinkButton(label: 'Trip.com', url: 'https://kr.trip.com/hotels/list?city=737'),
              // 웹처럼 날씨 이야기는 구간 바람 보기 한 곳에서 (2026-12-07)
              _WindButton(),
            ],
          ),
        ),
        // 관리자 들어가는 곳 (웹 첫 화면 바닥글 오른쪽 아래와 같음). 보여도 괜찮은 까닭: 아이디·비밀번호 확인은 서버가 함
        Align(
          alignment: Alignment.centerRight,
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 16, 8, 0),
            child: TextButton(
              onPressed: () => openAdmin(context),
              style: TextButton.styleFrom(foregroundColor: AppColors.muted, textStyle: const TextStyle(fontSize: 12)),
              child: const Text('🔒 관리자'),
            ),
          ),
        ),
      ],
    );
  }
}

/// 큰 슬라이드. 5초마다 넘어가고, 손으로 넘기면 시계를 처음부터 다시 셉니다. (웹과 같음)
/// 위쪽은 그림(SlideArt)이 꽉 채우고, 아래쪽에 제목. 누르면 그 내용이 있는 곳으로 갑니다.
class _Slides extends StatefulWidget {
  const _Slides();

  @override
  State<_Slides> createState() => _SlidesState();
}

class _SlidesState extends State<_Slides> with SingleTickerProviderStateMixin {
  static const _interval = Duration(seconds: 5);
  final _page = PageController();
  // 바람·귤 그림이 함께 쓰는 시계 (4초에 한 바퀴)
  late final AnimationController _clock = AnimationController(vsync: this, duration: const Duration(seconds: 4));
  Timer? _timer;
  int _index = 0;
  bool _auto = true;

  @override
  void initState() {
    super.initState();
    _restart();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // 폰의 "애니메이션 줄이기" 를 켠 사람에게는 그림이 움직이지 않습니다.
    if (MediaQuery.disableAnimationsOf(context)) {
      _clock.stop();
    } else if (!_clock.isAnimating) {
      _clock.repeat();
    }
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
    _clock.dispose();
    _page.dispose();
    super.dispose();
  }

  /// 슬라이드를 누르면: 코스 → 코스·경사 장, AI 일정 → 그 날 수로 AI 일정 창, 귤 → 준비물 장.
  void _open(String go) {
    final shell = AppScope.of(context).shell;
    switch (go) {
      case 'course':
        shell.goTo(Sections.course);
      case 'packing':
        shell.goTo(Sections.packing);
      case 'plan4':
        openPlan(context, 4);
      case 'plan3':
        openPlan(context, 3);
      case 'wind':
        openWind(context);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.card),
        child: SizedBox(
          height: 320,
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
                  final light = SlideArt.isLight(s.art);
                  final bottom = Color(s.sky[2]);
                  return GestureDetector(
                    onTap: () => _open(s.go),
                    child: Container(
                      // 밝은 지도: 제목 칸은 아래 색(sky 마지막) 한 가지, 나머지는 하늘 그라데이션
                      decoration: light
                          ? BoxDecoration(color: bottom)
                          : BoxDecoration(
                              gradient: LinearGradient(
                                begin: Alignment.topCenter,
                                end: Alignment.bottomCenter,
                                colors: [for (final c in s.sky) Color(c)],
                              ),
                            ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          // 위쪽: 그림이 가장자리까지 꽉 차게
                          Expanded(
                            child: light
                                // 그림 "위에" 투명 → 아래 색 그라데이션을 덮어, 지도와 바탕이 같은 비율로 물들게 합니다.
                                // (바탕만 물들이면 지도 그림의 회색 네모 테두리가 드러나 보였음)
                                ? Stack(
                                    fit: StackFit.expand,
                                    children: [
                                      SlideArt(kind: s.art, clock: _clock),
                                      IgnorePointer(
                                        child: DecoratedBox(
                                          decoration: BoxDecoration(
                                            gradient: LinearGradient(
                                              begin: Alignment.topCenter,
                                              end: Alignment.bottomCenter,
                                              colors: [bottom.withAlpha(0), bottom.withAlpha(0), bottom],
                                              stops: const [0, 0.6, 1],
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  )
                                : SlideArt(kind: s.art, clock: _clock),
                          ),
                          Padding(
                            padding: const EdgeInsets.fromLTRB(20, 10, 20, 44),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  s.title,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 21,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(height: 3),
                                Text(
                                  s.sub,
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(color: Colors.white, fontSize: 13, height: 1.35),
                                ),
                                // 코스 안내도 출처: 그림 아래쪽은 물들어 안 보여서 제목 칸에 적습니다
                                if (s.art == 'map')
                                  const Text(Brand.courseMapCredit, style: TextStyle(color: Colors.white70, fontSize: 10)),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
              Positioned(
                left: 20,
                right: 8,
                bottom: 2,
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

/// "함께 쓰면 좋은 곳" 의 구간 바람·날씨 버튼 (웹: 기상청 링크 자리를 바람 창으로 바꿈)
class _WindButton extends StatelessWidget {
  const _WindButton();

  @override
  Widget build(BuildContext context) =>
      OutlinedButton(onPressed: () => openWind(context), child: const Text('☀ 구간 바람·날씨'));
}

/// 오늘 날씨 카드 (웹 첫 화면 "오늘 제주시" 카드). 누르면 구간 바람 보기. 못 받아도 화면은 그대로.
class _TodayWeather extends StatefulWidget {
  const _TodayWeather();

  @override
  State<_TodayWeather> createState() => _TodayWeatherState();
}

class _TodayWeatherState extends State<_TodayWeather> {
  late final TodayWeatherController _today = TodayWeatherController(api: AppScope.of(context).api);
  bool _begun = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_begun) {
      _begun = true;
      _today.load();
    }
  }

  @override
  void dispose() {
    _today.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      child: Card(
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          onTap: () => openWind(context),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: ListenableBuilder(
              listenable: _today,
              builder: (context, _) => Row(
                children: [
                  Text(_today.icon, style: const TextStyle(fontSize: 28)),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text('오늘 제주시', style: TextStyle(fontSize: 12, color: AppColors.muted)),
                        Text(_today.line, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                      ],
                    ),
                  ),
                  const Text('구간 바람 보기 ›', style: TextStyle(fontSize: 13, color: AppColors.secondary)),
                ],
              ),
            ),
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
            const Text(
              Brand.daysSmall,
              style: TextStyle(color: AppColors.primary, fontWeight: FontWeight.w700),
            ),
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
                    Text(
                      '${tripName(days)} · 날마다 어디까지 갈지 AI 가 짜 줘요',
                      style: const TextStyle(color: AppColors.muted, fontSize: 13),
                    ),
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
