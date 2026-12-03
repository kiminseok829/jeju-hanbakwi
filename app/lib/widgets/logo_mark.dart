import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../theme.dart';

/// "자전거 탄 제주" 로고: 두 바퀴가 제주 귤인 자전거. 웹 bike/logo.svg 를 그대로 옮겨 그립니다.
/// 그림 파일 대신 직접 그리는 까닭: SVG 를 읽으려면 패키지(flutter_svg)를 더 써야 해서.
class LogoMark extends StatelessWidget {
  const LogoMark({super.key, this.size = 32});
  final double size;

  @override
  Widget build(BuildContext context) => Container(
        width: size,
        height: size,
        padding: EdgeInsets.all(size * 0.07),
        decoration: const BoxDecoration(
          color: AppColors.surface,
          shape: BoxShape.circle,
          boxShadow: [BoxShadow(color: Color(0x2E000000), blurRadius: 4, offset: Offset(0, 1))],
        ),
        child: const CustomPaint(painter: _LogoPainter()),
      );
}

class _LogoPainter extends CustomPainter {
  const _LogoPainter();

  @override
  void paint(Canvas canvas, Size size) {
    // SVG 와 같은 64×64 좌표로 그리고, 위로 4 만큼 올립니다 (SVG 의 translate(0 -4)).
    final s = size.width / 64;
    canvas.scale(s);
    canvas.translate(0, -4);

    final peel = Paint()..color = AppColors.logoPeel;
    final rim = Paint()
      ..color = AppColors.logoRim
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;
    final pulp = Paint()
      ..color = AppColors.logoPulp
      ..strokeWidth = 1.3
      ..strokeCap = StrokeCap.round;
    for (final cx in [17.0, 47.0]) {
      final c = Offset(cx, 40);
      canvas.drawCircle(c, 11.5, peel);
      canvas.drawCircle(c, 11.5, rim);
      // 귤 속 조각 = 바큇살
      canvas.drawLine(Offset(cx, 30.5), Offset(cx, 49.5), pulp);
      canvas.drawLine(Offset(cx - 8.2, 35.2), Offset(cx + 8.2, 44.8), pulp);
      canvas.drawLine(Offset(cx - 8.2, 44.8), Offset(cx + 8.2, 35.2), pulp);
    }

    // 귤 꼭지 잎
    final leaf = Paint()..color = AppColors.logoLeaf;
    void drawLeaf(double x, double y, double deg) {
      canvas.save();
      canvas.translate(x, y);
      canvas.rotate(deg * math.pi / 180);
      canvas.drawOval(const Rect.fromLTWH(-3.6, -1.8, 7.2, 3.6), leaf);
      canvas.restore();
    }

    drawLeaf(11.5, 28.6, -30);
    drawLeaf(52.5, 28.6, 30);

    // 자전거 뼈대
    final frame = Paint()
      ..color = AppColors.logoInk
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.6
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    canvas.drawPath(
      Path()
        ..moveTo(17, 40)
        ..lineTo(30.1, 40)
        ..lineTo(24.3, 24.5)
        ..close()
        ..moveTo(24.3, 24.5)
        ..lineTo(42.7, 23.5)
        ..lineTo(30.1, 40)
        ..moveTo(42.7, 23.5)
        ..lineTo(47, 40)
        ..moveTo(42.7, 23.5)
        ..lineTo(41.7, 18.7)
        ..lineTo(45.1, 17.7)
        ..moveTo(21.4, 23.5)
        ..lineTo(27.2, 23.5),
      frame,
    );
    final hub = Paint()..color = AppColors.logoInk;
    canvas.drawCircle(const Offset(17, 40), 1.6, hub);
    canvas.drawCircle(const Offset(47, 40), 1.6, hub);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
