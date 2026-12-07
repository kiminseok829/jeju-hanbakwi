import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme.dart';

/// 구간 바람 지도 뒤의 날씨 장면 (웹 wind.html .wind-sky 와 같은 구성).
/// 위: 하늘(해·구름·비·눈). 아래: 자전거 타는 사람 뒤로 오름·길이 흘러감. 지도는 그 사이 칸이라 가리지 않습니다.
/// [t] 는 0~1 을 도는 시계 값 (애니메이션 줄이기면 멈춘 채 0).
class WindScenePainter extends CustomPainter {
  WindScenePainter({required this.sky, required this.t, required this.groundHeight}) : super();

  final String? sky;
  final double t;
  final double groundHeight; // 아래 장면(오름·길·사람) 높이

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    canvas.drawRect(
      rect,
      Paint()
        ..shader = LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: AppColors.windSky(sky))
            .createShader(rect),
    );
    if (sky == '맑음') _sun(canvas, size);
    _clouds(canvas, size);
    if (sky == '비') _fall(canvas, size, snow: false);
    if (sky == '눈') _fall(canvas, size, snow: true);
    _ground(canvas, size);
  }

  void _sun(Canvas canvas, Size size) {
    final c = Offset(size.width * 0.12, 26);
    canvas.drawCircle(c, 46, Paint()..color = const Color(0x33FFE9A8));
    canvas.drawCircle(c, 30, Paint()..color = const Color(0x66FFE9A8));
    canvas.drawCircle(c, 18, Paint()..color = const Color(0xFFFFE08A));
  }

  void _clouds(Canvas canvas, Size size) {
    final color = switch (sky) {
      '비' => const Color(0xF2465468),
      '흐림' => const Color(0xE6C9D2DE),
      null => const Color(0x80364D6B),
      _ => const Color(0xEEFFFFFF),
    };
    final count = sky == '맑음' ? 2 : 4;
    final paint = Paint()..color = color;
    for (var i = 0; i < count; i++) {
      // 구름마다 다른 빠르기로 오른쪽으로 흘러가다 왼쪽에서 다시 나옴
      final speed = 0.6 + i * 0.25;
      final w = 70.0 + (i % 2) * 30;
      final x = ((t * speed + i * 0.27) % 1.0) * (size.width + w) - w;
      final y = 10.0 + (i % 3) * 12;
      _cloud(canvas, Offset(x, y), w, paint);
    }
  }

  void _cloud(Canvas canvas, Offset o, double w, Paint paint) {
    final h = w * 0.32;
    canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(o.dx, o.dy + h * 0.4, w, h * 0.6), Radius.circular(h)), paint);
    canvas.drawCircle(Offset(o.dx + w * 0.35, o.dy + h * 0.45), h * 0.45, paint);
    canvas.drawCircle(Offset(o.dx + w * 0.62, o.dy + h * 0.4), h * 0.55, paint);
  }

  /// 비·눈: 작고 옅게 — "비가 온다" 는 느낌만 (웹에서 과하다는 말을 듣고 줄인 것과 같게)
  void _fall(Canvas canvas, Size size, {required bool snow}) {
    final top = size.height - groundHeight;
    final paint = Paint()
      ..color = snow ? const Color(0xCCFFFFFF) : const Color(0x66CFE4FF)
      ..strokeWidth = 1
      ..strokeCap = StrokeCap.round;
    final rnd = math.Random(7);
    for (var i = 0; i < 40; i++) {
      final x0 = rnd.nextDouble() * size.width;
      final phase = rnd.nextDouble();
      final y = ((t * (snow ? 1.5 : 4) + phase) % 1.0) * top;
      if (snow) {
        canvas.drawCircle(Offset(x0 + math.sin((t + phase) * 6.28) * 4, y), 1.4, paint);
      } else {
        canvas.drawLine(Offset(x0, y), Offset(x0 - 1.5, y + 6), paint);
      }
    }
  }

  void _ground(Canvas canvas, Size size) {
    final base = size.height;
    final top = base - groundHeight;
    final night = sky == null || sky == '비';
    // 먼 오름 (천천히)
    _hills(canvas, size, top + groundHeight * 0.2, groundHeight * 0.45, shift: t * 0.25,
        color: night ? const Color(0xFF1B3554) : const Color(0xFF5E8F7A), bumps: 3);
    // 가까운 들 (조금 빨리)
    _hills(canvas, size, top + groundHeight * 0.45, groundHeight * 0.3, shift: t * 0.6,
        color: night ? const Color(0xFF16304A) : const Color(0xFF4C7D5F), bumps: 5);
    // 길
    final roadTop = base - groundHeight * 0.32;
    canvas.drawRect(Rect.fromLTRB(0, roadTop, size.width, base), Paint()..color = const Color(0xFF2E4152));
    final dash = Paint()
      ..color = const Color(0x99FFFFFF)
      ..strokeWidth = 2;
    final y = roadTop + groundHeight * 0.16;
    final off = (t * 3 % 1.0) * 40;
    for (var x = -off; x < size.width; x += 40) {
      canvas.drawLine(Offset(x, y), Offset(x + 20, y), dash);
    }
    _rider(canvas, Offset(size.width * 0.5, roadTop + 2), groundHeight * 0.5);
  }

  void _hills(Canvas canvas, Size size, double top, double h,
      {required double shift, required Color color, required int bumps}) {
    final path = Path()..moveTo(0, size.height);
    final w = size.width / bumps;
    final off = (shift % 1.0) * w;
    for (var i = -1; i <= bumps + 1; i++) {
      final x = i * w - off;
      path.lineTo(x, top + h * 0.6);
      path.quadraticBezierTo(x + w / 2, top - h * 0.2, x + w, top + h * 0.6);
    }
    path
      ..lineTo(size.width, size.height)
      ..close();
    canvas.drawPath(path, Paint()..color = color);
  }

  /// 자전거 타는 사람 (오른쪽으로 달림). 바퀴 위에 서 있도록 [ground] 는 길 윗선.
  void _rider(Canvas canvas, Offset ground, double h) {
    final r = h * 0.22; // 바퀴
    final ink = Paint()
      ..color = const Color(0xFF14202C)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2
      ..strokeCap = StrokeCap.round;
    final back = Offset(ground.dx - r * 1.4, ground.dy - r);
    final front = Offset(ground.dx + r * 1.4, ground.dy - r);
    canvas.drawCircle(back, r, ink);
    canvas.drawCircle(front, r, ink);
    final seat = Offset(ground.dx - r * 0.5, ground.dy - r * 2.3);
    final bar = Offset(ground.dx + r * 1.1, ground.dy - r * 2.5);
    final crank = Offset(ground.dx, ground.dy - r);
    canvas.drawLine(back, crank, ink);
    canvas.drawLine(crank, seat, ink);
    canvas.drawLine(seat, back, ink);
    canvas.drawLine(crank, bar, ink);
    canvas.drawLine(bar, front, ink);
    // 몸·머리
    final shoulder = Offset(ground.dx + r * 0.5, ground.dy - r * 3.6);
    final body = Paint()
      ..color = AppColors.primary
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3.5
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(seat, shoulder, body);
    canvas.drawLine(shoulder, bar, ink);
    canvas.drawCircle(Offset(shoulder.dx + r * 0.35, shoulder.dy - r * 0.6), r * 0.42, Paint()..color = const Color(0xFF14202C));
    // 페달 밟는 다리 (시계에 맞춰 돎)
    final a = t * math.pi * 2 * 6;
    final foot = Offset(crank.dx + math.cos(a) * r * 0.5, crank.dy + math.sin(a) * r * 0.5);
    final knee = Offset((seat.dx + foot.dx) / 2 + r * 0.5, (seat.dy + foot.dy) / 2 - r * 0.2);
    canvas.drawLine(seat, knee, ink);
    canvas.drawLine(knee, foot, ink);
  }

  @override
  bool shouldRepaint(WindScenePainter old) => old.t != t || old.sky != sky || old.groundHeight != groundHeight;
}
