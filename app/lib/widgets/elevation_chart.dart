import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../bike_format.dart';
import '../models/bike.dart';
import '../theme.dart';

// 웹은 SVG 로 그린 고도 그래프를, 앱은 CustomPainter 로 같은 모양을 그립니다.
// 계산(구간 찾기, 경사 나누기)은 bike_format.dart 의 순수 함수가 맡고, 여기서는 그리기만 합니다.

const _upColor = Color(0xFFE2483D); // 오르막 (웹 --route-up)
const _downColor = Color(0xFF4FC3F7); // 내리막 (웹 --route-down)
const _flatColor = Color(0xFF2F6FE0); // 평지 (웹 --route-flat)

Color _slopeColor(Slope s) => switch (s) {
      Slope.up => _upColor,
      Slope.down => _downColor,
      Slope.flat => _flatColor,
    };

/// 일주 전체 고도 그래프. 구간마다 난이도 색으로 칠하고, 누르면 [onTap] 으로 구간 순서(0부터)를 알려 줍니다.
class LoopProfileChart extends StatelessWidget {
  const LoopProfileChart({super.key, required this.segments, this.selected, this.onTap, this.height = 180});
  final List<Segment> segments;
  final int? selected;
  final ValueChanged<int>? onTap;
  final double height;

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(
      builder: (context, box) => GestureDetector(
        onTapDown: onTap == null ? null : (d) => onTap!(segmentIndexAt(segments, d.localPosition.dx / box.maxWidth)),
        child: CustomPaint(size: Size(box.maxWidth, height), painter: _LoopPainter(segments, selected)),
      ),
    );
  }
}

class _LoopPainter extends CustomPainter {
  _LoopPainter(this.segments, this.selected);
  final List<Segment> segments;
  final int? selected;

  static const topMeters = 180.0; // 그래프 맨 위가 180m (가장 높은 곳 165m 가 잘리지 않게)

  @override
  void paint(Canvas canvas, Size size) {
    final base = size.height - 4;
    double y(num m) => base - (m / topMeters) * (base - 12);
    final total = cumulativeKm(segments, segments.length);
    if (total <= 0) return;

    // 50m 마다 가로 점선 눈금
    final grid = Paint()
      ..color = AppColors.line
      ..strokeWidth = 1;
    for (final m in [50, 100, 150]) {
      for (var x = 0.0; x < size.width; x += 8) {
        canvas.drawLine(Offset(x, y(m)), Offset(x + 4, y(m)), grid);
      }
      _text(canvas, '${m}m', Offset(2, y(m) - 14), 10, AppColors.muted);
    }

    var startKm = 0.0;
    for (var i = 0; i < segments.length; i++) {
      final seg = segments[i];
      final x0 = startKm / total * size.width;
      final x1 = (startKm + seg.km) / total * size.width;
      final p = seg.profile;
      final dim = selected != null && selected != i; // 고른 구간이 있으면 나머지는 흐리게
      if (p.length >= 2) {
        final path = Path()..moveTo(x0, base);
        for (var k = 0; k < p.length; k++) {
          path.lineTo(x0 + (x1 - x0) * k / (p.length - 1), y(p[k]));
        }
        path
          ..lineTo(x1, base)
          ..close();
        canvas.drawPath(path, Paint()..color = AppColors.level(seg.level).withValues(alpha: dim ? 0.35 : 1));
        // 가장 높은 곳이 40m 이상인 구간만 숫자를 붙입니다(평지마다 숫자가 붙으면 복잡해서).
        if (seg.maxHeight >= 40) {
          final top = p.reduce(math.max);
          final px = x0 + (x1 - x0) * p.indexOf(top) / (p.length - 1);
          _text(canvas, '${seg.maxHeight}m', Offset(px, y(top) - 16), 11, AppColors.level(seg.level), center: true);
        }
      }
      // 인증센터 위치 세로선
      canvas.drawLine(Offset(x0, 12), Offset(x0, base), Paint()..color = const Color(0xFFC9CED3));
      startKm += seg.km;
    }
    canvas.drawLine(Offset(0, base), Offset(size.width, base), Paint()..color = const Color(0xFF9AA3AB));
  }

  @override
  bool shouldRepaint(_LoopPainter old) => old.segments != segments || old.selected != selected;
}

/// 구간 하나의 고도선. 오르막 빨강 · 내리막 하늘 · 평지 파랑, 가장 높은 곳에 숫자.
class SegmentProfileChart extends StatelessWidget {
  const SegmentProfileChart({super.key, required this.segment, this.height = 90});
  final Segment segment;
  final double height;

  @override
  Widget build(BuildContext context) => CustomPaint(size: Size(double.infinity, height), painter: _SegmentPainter(segment));
}

class _SegmentPainter extends CustomPainter {
  _SegmentPainter(this.seg);
  final Segment seg;

  static const minTop = 80.0; // 평지가 산처럼 보이지 않게, 맨 위는 최소 80m

  @override
  void paint(Canvas canvas, Size size) {
    final p = seg.profile;
    if (p.length < 2) return;
    final hi = p.reduce(math.max);
    final top = math.max(minTop, hi * 1.2);
    final base = size.height - 16;
    double x(int k) => k / (p.length - 1) * size.width;
    double y(num h) => base - (h / top) * (base - 14);

    final kinds = slopeKinds(p, seg.km);
    for (var k = 0; k < kinds.length; k++) {
      final path = Path()
        ..moveTo(x(k), base)
        ..lineTo(x(k), y(p[k]))
        ..lineTo(x(k + 1), y(p[k + 1]))
        ..lineTo(x(k + 1), base)
        ..close();
      canvas.drawPath(path, Paint()..color = _slopeColor(kinds[k]).withValues(alpha: 0.7));
    }
    final line = Path()..moveTo(x(0), y(p[0]));
    for (var k = 1; k < p.length; k++) {
      line.lineTo(x(k), y(p[k]));
    }
    canvas.drawPath(
      line,
      Paint()
        ..color = AppColors.ink
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5,
    );
    canvas.drawLine(Offset(0, base), Offset(size.width, base), Paint()..color = const Color(0xFFB4B2A9));

    final hx = x(p.indexOf(hi)).clamp(20.0, size.width - 20);
    _text(canvas, '${hi}m', Offset(hx, y(hi) - 16), 11, AppColors.ink, center: true);
    _text(canvas, '0', Offset(0, base + 2), 10, AppColors.muted);
    _text(canvas, '${kmText(seg.km)}km', Offset(size.width, base + 2), 10, AppColors.muted, right: true);
  }

  @override
  bool shouldRepaint(_SegmentPainter old) => old.seg != seg;
}

/// 그래프 위에 작은 글자를 씁니다. [center] 면 x 를 가운데로, [right] 면 오른쪽 끝으로 맞춥니다.
void _text(Canvas canvas, String text, Offset at, double size, Color color, {bool center = false, bool right = false}) {
  final tp = TextPainter(
    text: TextSpan(
      text: text,
      style: TextStyle(fontFamily: 'Pretendard', fontSize: size, color: color, fontWeight: FontWeight.w700),
    ),
    textDirection: TextDirection.ltr,
  )..layout();
  final dx = center ? at.dx - tp.width / 2 : (right ? at.dx - tp.width : at.dx);
  tp.paint(canvas, Offset(dx, at.dy));
}

/// 그래프 아래 색 설명.
class LevelLegend extends StatelessWidget {
  const LevelLegend({super.key, this.slopes = false});

  /// true 면 오르막·내리막·평지(구간 고도선), false 면 난이도(일주 전체 그래프).
  final bool slopes;

  @override
  Widget build(BuildContext context) {
    final items = slopes
        ? const [(_upColor, '오르막'), (_downColor, '내리막'), (_flatColor, '평지')]
        : const [(AppColors.easy, '평지 (최고 40m 미만)'), (AppColors.mid, '언덕 (40~79m)'), (AppColors.hard, '오르막 (80m 이상)')];
    return Wrap(
      spacing: 12,
      runSpacing: 4,
      children: [
        for (final (color, label) in items)
          Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(width: 10, height: 10, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
              const SizedBox(width: 4),
              Text(label, style: const TextStyle(fontSize: 12, color: AppColors.muted)),
            ],
          ),
      ],
    );
  }
}
