import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../brand.dart';
import '../theme.dart';

/// 첫 화면 슬라이드의 위쪽을 꽉 채우는 그림. 웹 bike/images/ 의 그림과 같습니다.
/// - map: 코스 안내도(제주특별자치도) · plan: AI 일정 예시 지도 — 밝은 바탕에 그림을 꽉 차게
/// - wind: 맞바람 애니메이션(코드로 그림) · tangerine: 귤 그림이 둥실거림
/// [clock] 은 슬라이드 묶음이 가진 시계(0→1 반복). "애니메이션 줄이기" 면 멈춰 있습니다.
class SlideArt extends StatelessWidget {
  const SlideArt({super.key, required this.kind, required this.clock});
  final String kind;
  final Animation<double> clock;

  // 지도 그림의 바탕색과 같은 색 (남는 곳이 그림과 이어져 보이게)
  static const mapBackground = Color(0xFFF2F4F3);

  /// 밝은 지도 그림인지. 이런 슬라이드는 지도 색이 아래 제목 칸 색으로 천천히 물들게 칠해
  /// 그림과 제목 사이가 끊기지 않게 합니다 (웹과 같은 방식, 2026-12-03 사용자 요청).
  static bool isLight(String kind) => kind == 'map' || kind == 'plan';

  @override
  Widget build(BuildContext context) {
    return switch (kind) {
      'map' => _Light(
        asset: 'assets/course_map.png',
        label: '제주 환상자전거길 코스 안내도 — 인증센터 10곳과 구간별 거리',
        credit: Brand.courseMapCredit,
      ),
      'plan' => const _Light(asset: 'assets/slide_plan_example.png', label: 'AI 일정 예시 — 3박 4일을 날마다 다른 색으로 나눈 지도'),
      'wind' => _Wind(clock: clock),
      'tangerine' => _Tangerine(clock: clock),
      _ => const SizedBox.shrink(),
    };
  }
}

class _Light extends StatelessWidget {
  const _Light({required this.asset, required this.label, this.credit});
  final String asset;
  final String label;
  final String? credit;

  @override
  Widget build(BuildContext context) {
    // 바탕은 슬라이드가 칠합니다(지도 색 → 아래 제목 칸 색으로 물듦). 그림도 아래쪽이 흐려지게 해
    // 그림 테두리에서 끊겨 보이지 않게 합니다. (웹 bike/style.css 의 .slide.light 와 같은 방식)
    return Padding(
      padding: const EdgeInsets.fromLTRB(6, 6, 6, 4),
      child: Stack(
        children: [
          Positioned.fill(
            child: ShaderMask(
              blendMode: BlendMode.dstIn,
              shaderCallback: (rect) => const LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [Colors.black, Colors.black, Colors.transparent],
                stops: [0, 0.8, 1],
              ).createShader(rect),
              child: Image.asset(asset, fit: BoxFit.contain, semanticLabel: label),
            ),
          ),
          if (credit != null)
            Positioned(
              right: 2,
              bottom: 0,
              child: Text(credit!, style: const TextStyle(fontSize: 10, color: AppColors.muted)),
            ),
        ],
      ),
    );
  }
}

/// 귤 그림(웹 tangerine.svg 를 멈춘 모습으로 바꾼 PNG)이 살짝 둥실거림.
class _Tangerine extends StatelessWidget {
  const _Tangerine({required this.clock});
  final Animation<double> clock;

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: clock,
      builder: (context, child) =>
          Transform.translate(offset: Offset(0, -4 * math.sin(clock.value * 2 * math.pi)), child: child),
      child: Image.asset(
        'assets/slide_tangerine.png',
        fit: BoxFit.cover,
        semanticLabel: '껍질을 깐 귤과 통귤 — 수분과 당을 채워 주는 천연 에너지젤',
      ),
    );
  }
}

/// 맞바람: 오른쪽에서 불어오는 바람 줄기, 펄럭이는 바람자루, 몸을 숙인 자전거. (웹 wind.svg 와 같은 장면)
class _Wind extends StatelessWidget {
  const _Wind({required this.clock});
  final Animation<double> clock;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '맞바람을 뚫고 달리는 자전거와 펄럭이는 바람자루',
      child: Stack(
        children: [
          Positioned.fill(child: CustomPaint(painter: _WindPainter(clock))),
          _FloatTag(
            clock: clock,
            phase: 0,
            left: null,
            right: 12,
            top: 14,
            text: '💨 맞바람 날은 짧게',
            color: Color(0xFF2D6E7E),
          ),
          _FloatTag(
            clock: clock,
            phase: 0.5,
            left: 12,
            right: null,
            top: 62,
            text: '🧭 출발 전 풍향 확인',
            color: AppColors.primary,
          ),
        ],
      ),
    );
  }
}

class _FloatTag extends StatelessWidget {
  const _FloatTag({
    required this.clock,
    required this.phase,
    required this.left,
    required this.right,
    required this.top,
    required this.text,
    required this.color,
  });
  final Animation<double> clock;
  final double phase;
  final double? left;
  final double? right;
  final double top;
  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Positioned(
      left: left,
      right: right,
      top: top,
      child: AnimatedBuilder(
        animation: clock,
        builder: (context, child) =>
            Transform.translate(offset: Offset(0, -4 * math.sin((clock.value + phase) * 2 * math.pi)), child: child),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(AppRadius.pill)),
          child: Text(
            text,
            style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: color),
          ),
        ),
      ),
    );
  }
}

class _WindPainter extends CustomPainter {
  _WindPainter(this.clock) : super(repaint: clock);
  final Animation<double> clock;

  @override
  void paint(Canvas canvas, Size size) {
    final w = size.width, h = size.height, t = clock.value;
    final ground = h * 0.80;

    // 바람 줄기: 오른쪽에서 왼쪽으로 흘러갑니다. 줄마다 시작 시점을 달리해 끊임없이 부는 느낌.
    for (var i = 0; i < 7; i++) {
      final y = h * (0.14 + 0.085 * i);
      final p = (t * 2 + i * 0.37) % 1.0; // 한 바퀴에 두 번 지나감
      final head = w * 1.25 - p * w * 1.6; // 오른쪽 밖 → 왼쪽 밖
      final len = w * (i.isEven ? 0.32 : 0.22);
      final path = Path();
      for (var k = 0; k <= 20; k++) {
        final x = head + len * k / 20;
        final yy = y + 5 * math.sin(x / w * 2 * math.pi * 1.5 + i);
        k == 0 ? path.moveTo(x, yy) : path.lineTo(x, yy);
      }
      canvas.drawPath(
        path,
        Paint()
          ..color = Colors.white.withValues(alpha: i.isEven ? 0.85 : 0.55)
          ..style = PaintingStyle.stroke
          ..strokeWidth = i.isEven ? 3 : 2
          ..strokeCap = StrokeCap.round,
      );
    }

    // 땅과 길
    canvas.drawRect(Rect.fromLTWH(0, ground, w, h - ground), Paint()..color = const Color(0x8C1F4E5A));
    final dash = Paint()
      ..color = Colors.white.withValues(alpha: 0.5)
      ..strokeWidth = 3;
    for (var x = -((t * w * 0.5) % 36); x < w; x += 36) {
      canvas.drawLine(Offset(x, ground + (h - ground) * 0.55), Offset(x + 20, ground + (h - ground) * 0.55), dash);
    }

    // 바람자루: 바람 쪽(왼쪽)으로 누워 펄럭임
    final poleX = w * 0.16, poleTop = h * 0.30;
    canvas.drawRect(Rect.fromLTWH(poleX - 2, poleTop, 4, ground - poleTop), Paint()..color = const Color(0xFF2B2F38));
    final flap = math.sin(t * 2 * math.pi * 6) * 3;
    final sock = Path()
      ..moveTo(poleX, poleTop)
      ..lineTo(poleX - w * 0.11, poleTop + 6 + flap)
      ..lineTo(poleX - w * 0.11, poleTop + 16 + flap)
      ..lineTo(poleX, poleTop + 20)
      ..close();
    canvas.drawPath(sock, Paint()..color = const Color(0xFFE2483D));
    canvas.drawRect(
      Rect.fromLTWH(poleX - w * 0.06, poleTop + 3 + flap * 0.5, w * 0.025, 16),
      Paint()..color = Colors.white,
    );

    // 자전거 탄 사람: 몸을 앞으로 숙이고 페달을 밟음 (살짝 들썩임)
    final r = h * 0.085, bx = w * 0.58, by = ground - r - 2 + math.sin(t * 2 * math.pi * 4) * 1.5;
    final line = Paint()
      ..color = const Color(0xFF1B1B1B)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    final back = Offset(bx, by), front = Offset(bx + r * 3.4, by);
    canvas.drawCircle(back, r, line);
    canvas.drawCircle(front, r, line);
    final seat = Offset(bx + r * 1.3, by - r * 1.5),
        bar = Offset(bx + r * 2.8, by - r * 1.5),
        crank = Offset(bx + r * 1.8, by);
    canvas.drawPath(
      Path()
        ..moveTo(back.dx, back.dy)
        ..lineTo(seat.dx, seat.dy)
        ..lineTo(bar.dx, bar.dy)
        ..lineTo(front.dx, front.dy)
        ..moveTo(seat.dx, seat.dy)
        ..lineTo(crank.dx, crank.dy)
        ..lineTo(bar.dx, bar.dy),
      line,
    );
    final shoulder = Offset(bx + r * 2.6, by - r * 2.5);
    canvas.drawLine(Offset(seat.dx + 2, seat.dy - 4), shoulder, line);
    canvas.drawLine(shoulder, Offset(bar.dx + 4, bar.dy - 2), line);
    canvas.drawCircle(
      Offset(shoulder.dx + r * 0.45, shoulder.dy - r * 0.45),
      r * 0.36,
      Paint()..color = const Color(0xFF1B1B1B),
    );
  }

  @override
  bool shouldRepaint(_WindPainter old) => false; // 시계(repaint)가 다시 그리게 합니다
}
