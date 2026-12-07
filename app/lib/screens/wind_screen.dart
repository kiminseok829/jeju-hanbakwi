import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';

import '../app_scope.dart';
import '../controllers/wind_controller.dart';
import '../models/wind.dart';
import '../theme.dart';
import '../wind_format.dart';
import '../widgets/wind_scene.dart';

/// 구간 바람 보기 열기 (첫 화면 3번 슬라이드 · 오늘 날씨 카드 · "구간 바람·날씨" 링크 — 웹 wind.html 과 같은 곳에서)
Future<void> openWind(BuildContext context) =>
    Navigator.of(context).push(MaterialPageRoute(builder: (_) => const WindScreen()));

/// 웹 bike/wind.html 과 같은 화면: 날짜·구간 고르기 → 날씨 장면 위 코스 지도(고른 구간 + 바람 입자 + 나침반) → 바람 말풍선.
/// 폰 웹처럼 말풍선은 지도 아래에 둡니다 (좁은 화면에서 지도를 가리지 않게).
/// 지도에서 구간을 누르면 바로 그 구간이 골라집니다 (웹: 마우스를 올리면, 폰은 누르면).
class WindScreen extends StatefulWidget {
  const WindScreen({super.key});

  @override
  State<WindScreen> createState() => _WindScreenState();
}

class _WindScreenState extends State<WindScreen> {
  late final WindController _wind = WindController(api: AppScope.of(context).api);
  bool _begun = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_begun) {
      _begun = true;
      _wind.begin();
    }
  }

  @override
  void dispose() {
    _wind.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final segments = AppScope.of(context).bike.segments;
    return Scaffold(
      appBar: AppBar(title: const Text('💨 구간 바람 보기')),
      body: ListenableBuilder(
        listenable: _wind,
        builder: (context, _) {
          final w = _wind.wind;
          return ListView(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
            children: [
              const Text(
                '맞바람은 타 보기 전엔 얼마나 힘든지 몰라요. 고른 날 고른 구간의 낮 바람을 미리 보고 대비하세요. 지도에서 구간을 누르면 바로 골라져요.',
                style: TextStyle(color: AppColors.muted, height: 1.5),
              ),
              const SizedBox(height: 12),
              // 날짜: 칩 한 줄 (옆으로 밀기)
              SizedBox(
                height: 40,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: _wind.dates.length,
                  separatorBuilder: (_, _) => const SizedBox(width: 6),
                  itemBuilder: (context, i) => ChoiceChip(
                    label: Text(_wind.dates[i].label),
                    selected: _wind.dateIndex == i,
                    onSelected: (_) => _wind.pickDate(i),
                  ),
                ),
              ),
              const SizedBox(height: 8),
              DropdownButtonFormField<int>(
                initialValue: _wind.segment,
                decoration: const InputDecoration(labelText: '구간', border: OutlineInputBorder(), isDense: true),
                items: [
                  for (final s in segments) DropdownMenuItem(value: s.id, child: Text('${s.id}. ${s.name}')),
                ],
                onChanged: (v) => v == null ? null : _wind.pickSegment(v),
                key: ValueKey(_wind.segment), // 지도에서 고르면 칸도 따라 바뀌게
              ),
              const SizedBox(height: 12),
              _WindMap(
                route: _wind.route,
                segment: _wind.segment,
                wind: w,
                onPick: _wind.pickSegment,
                names: {for (final s in segments) s.id: s.fromName}, // 구간 k 의 출발 = 인증센터 k
              ),
              if (_wind.routeError != null)
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Text('지도를 불러오지 못했어요: ${_wind.routeError}', style: const TextStyle(color: AppColors.muted, fontSize: 12)),
                ),
              const SizedBox(height: 12),
              if (_wind.loading)
                const Center(child: Padding(padding: EdgeInsets.all(16), child: CircularProgressIndicator()))
              else if (_wind.error != null)
                _ErrorBox(message: _wind.error!, onRetry: _wind.retry)
              else if (w != null)
                _Bubble(wind: w),
              if (w != null) ...[
                const SizedBox(height: 10),
                Text(sourceNote(w.source), style: const TextStyle(fontSize: 11, color: AppColors.muted)),
              ],
              if (_wind.route != null)
                Text('지도 ${_wind.route!.source}', style: const TextStyle(fontSize: 11, color: AppColors.muted)),
            ],
          );
        },
      ),
    );
  }
}

/// 지도 상자: 날씨 장면(뒤) → 바람 입자 → 코스 지도 → 나침반(오른쪽 위)
class _WindMap extends StatefulWidget {
  const _WindMap({required this.route, required this.segment, required this.wind, required this.onPick, this.names = const {}});
  final BikeRoute? route;
  final int segment;
  final BikeWind? wind;
  final ValueChanged<int> onPick;
  final Map<int, String> names; // 인증센터 id → 이름 (지도 글씨)

  @override
  State<_WindMap> createState() => _WindMapState();
}

class _WindMapState extends State<_WindMap> with SingleTickerProviderStateMixin {
  static const _top = 44.0; // 하늘 칸 (구름)
  static const _ground = 84.0; // 아래 장면 칸 (오름·길·사람)
  late final Ticker _ticker = createTicker(_tick);
  final _clock = ValueNotifier<double>(0); // 장면 시계 0~1 (12초에 한 바퀴)
  final _flow = _Flow();
  Duration _last = Duration.zero;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // 폰의 "애니메이션 줄이기" 를 켠 사람에게는 장면·입자가 움직이지 않습니다.
    if (MediaQuery.disableAnimationsOf(context)) {
      if (_ticker.isActive) _ticker.stop();
    } else if (!_ticker.isActive) {
      _ticker.start();
    }
  }

  void _tick(Duration now) {
    final dt = (now - _last).inMicroseconds / 1e6;
    _last = now;
    _clock.value = (_clock.value + dt / 12) % 1.0;
    _flow.step();
  }

  @override
  void dispose() {
    _ticker.dispose();
    _clock.dispose();
    _flow.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return LayoutBuilder(builder: (context, box) {
      final width = box.maxWidth;
      final mapH = width * 0.62;
      final height = _top + mapH + _ground;
      final xy = widget.route == null ? <int, List<(double, double)>>{} : projectRoute(widget.route!.segments, width - 20, mapH);
      final shifted = {
        for (final e in xy.entries) e.key: [for (final (x, y) in e.value) (x + 10, y + _top)],
      };
      final mid = _middle(shifted[widget.segment]);
      final w = widget.wind;
      _flow.aim(mid, w == null ? null : flowVector(w.directionDeg, w.speedMs), math.max(36, width * 0.07));
      return ClipRRect(
        borderRadius: BorderRadius.circular(AppRadius.card),
        child: SizedBox(
          height: height,
          child: GestureDetector(
            onTapUp: (d) {
              final id = nearestSegment(shifted, d.localPosition.dx, d.localPosition.dy);
              if (id != null) widget.onPick(id);
            },
            child: Stack(
              children: [
                Positioned.fill(
                  child: ValueListenableBuilder<double>(
                    valueListenable: _clock,
                    builder: (context, t, _) =>
                        CustomPaint(painter: WindScenePainter(sky: w?.sky, t: t, groundHeight: _ground)),
                  ),
                ),
                Positioned.fill(child: CustomPaint(painter: _FlowPainter(_flow))),
                Positioned.fill(
                  child: CustomPaint(painter: _MapPainter(xy: shifted, selected: widget.segment, mid: mid, wind: w, names: widget.names)),
                ),
                if (widget.route == null)
                  const Center(child: CircularProgressIndicator(color: AppColors.windIce)),
                if (w != null) Positioned(top: 8, right: 8, child: _Compass(wind: w)),
              ],
            ),
          ),
        ),
      );
    });
  }

  /// 구간 길의 가운데 점 (웹은 두 인증센터 가운데 점에 바람을 잼 — 길 위의 가운데가 지도에서 더 잘 보여서 이것을 씀)
  Offset? _middle(List<(double, double)>? pts) {
    if (pts == null || pts.isEmpty) return null;
    final p = pts[pts.length ~/ 2];
    return Offset(p.$1, p.$2);
  }
}

/// 바람 입자: 작은 점들이 바람이 가는 쪽으로 흐름. 고른 구간 가운데 둘레에만 (웹 1번 "입자 흐름", 은은하게)
class _Flow extends ChangeNotifier {
  final _rnd = math.Random(3);
  final List<({Offset p, int life})> _pts = [];
  Offset? _c;
  double _r = 40;
  ({double dx, double dy})? _v;

  void aim(Offset? center, ({double dx, double dy})? v, double r) {
    final moved = _c != center;
    _c = center;
    _v = v;
    _r = r;
    if (moved) _pts.clear();
  }

  ({Offset p, int life}) _spawn() {
    final a = _rnd.nextDouble() * math.pi * 2, d = math.sqrt(_rnd.nextDouble()) * _r;
    return (p: _c! + Offset(math.cos(a) * d, math.sin(a) * d), life: 25 + _rnd.nextInt(45));
  }

  void step() {
    if (_c == null || _v == null) {
      if (_pts.isNotEmpty) {
        _pts.clear();
        notifyListeners();
      }
      return;
    }
    while (_pts.length < 30) {
      _pts.add(_spawn());
    }
    for (var i = 0; i < _pts.length; i++) {
      final q = _pts[i];
      final p = q.p + Offset(_v!.dx, _v!.dy);
      _pts[i] = (q.life <= 0 || (p - _c!).distance > _r * 1.5) ? _spawn() : (p: p, life: q.life - 1);
    }
    notifyListeners();
  }

  List<({Offset p, int life})> get points => _pts;
  ({double dx, double dy})? get v => _v;
}

class _FlowPainter extends CustomPainter {
  _FlowPainter(this.flow) : super(repaint: flow);
  final _Flow flow;

  @override
  void paint(Canvas canvas, Size size) {
    final v = flow.v;
    if (v == null) return;
    final paint = Paint()
      ..color = const Color(0x99EBF4FF)
      ..strokeWidth = 1.2
      ..strokeCap = StrokeCap.round;
    for (final q in flow.points) {
      // 짧은 꼬리: 지나온 쪽으로 몇 걸음
      canvas.drawLine(q.p, q.p - Offset(v.dx * 6, v.dy * 6), paint);
    }
  }

  @override
  bool shouldRepaint(_FlowPainter old) => false;
}

class _MapPainter extends CustomPainter {
  _MapPainter({required this.xy, required this.selected, required this.mid, required this.wind, this.names = const {}});
  final Map<int, List<(double, double)>> xy;
  final int selected;
  final Offset? mid;
  final BikeWind? wind;
  final Map<int, String> names;

  Path _path(List<(double, double)> pts) {
    final p = Path();
    for (var i = 0; i < pts.length; i++) {
      i == 0 ? p.moveTo(pts[i].$1, pts[i].$2) : p.lineTo(pts[i].$1, pts[i].$2);
    }
    return p;
  }

  @override
  void paint(Canvas canvas, Size size) {
    if (xy.isEmpty) return;
    final keys = xy.keys.toList()..sort();
    // 섬: 일주 길을 이어 만든 모양을 옅게 채움
    final island = _path([for (final k in keys) ...xy[k]!])..close();
    canvas.drawPath(island, Paint()..color = const Color(0x2ECFE4FF));
    final line = Paint()
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    for (final k in keys) {
      canvas.drawPath(_path(xy[k]!), line..color = const Color(0x99CFE4FF)..strokeWidth = 2.5);
    }
    final on = xy[selected];
    if (on != null) {
      final path = _path(on);
      canvas.drawPath(
          path,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeCap = StrokeCap.round
            ..color = AppColors.windGlow.withValues(alpha: 0.3)
            ..strokeWidth = 14
            ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 3));
      canvas.drawPath(path, line..color = AppColors.windGlow..strokeWidth = 5);
    }
    final m = mid, w = wind;
    if (m != null && w != null) {
      // 바람 화살표: 바람이 가는 쪽으로
      final rad = windToDeg(w.directionDeg) * math.pi / 180;
      final dir = Offset(math.sin(rad), -math.cos(rad));
      final a = m - dir * 16, b = m + dir * 16;
      final arrow = Paint()
        ..color = Colors.white
        ..strokeWidth = 3
        ..strokeCap = StrokeCap.round;
      canvas.drawLine(a, b, arrow);
      final side = Offset(-dir.dy, dir.dx);
      canvas.drawLine(b, b - dir * 7 + side * 5, arrow);
      canvas.drawLine(b, b - dir * 7 - side * 5, arrow);
    }
    _checkpoints(canvas, size, keys);
  }

  /// 인증센터 점(구간 k 의 첫 점 = 인증센터 k) + 고른 구간 양 끝 이름표 (웹 wind.js drawMap 과 같은 내용)
  void _checkpoints(Canvas canvas, Size size, List<int> keys) {
    final next = keys.contains(selected + 1) ? selected + 1 : keys.first; // 10 다음은 1
    final all = [for (final k in keys) xy[k]!.first];
    final center = Offset(all.fold(0.0, (a, p) => a + p.$1) / all.length, all.fold(0.0, (a, p) => a + p.$2) / all.length);
    final tags = <(Offset, TextPainter)>[];
    for (final k in keys) {
      final p = xy[k]!.first;
      final o = Offset(p.$1, p.$2);
      final on = k == selected || k == next;
      canvas.drawCircle(o, on ? 6 : 4, Paint()..color = on ? Colors.white : AppColors.windNight);
      canvas.drawCircle(
          o,
          on ? 6 : 4,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = on ? 2.5 : 1.5
            ..color = on ? AppColors.windGlow : AppColors.windIce.withValues(alpha: 0.6));
      final name = names[k];
      if (on && name != null && name.isNotEmpty) tags.add((o, _text(name)));
    }
    // 이름표 자리: 섬 바깥쪽으로 띄우고, 가까운 두 곳(예: 함덕·김녕)은 겹치지 않게 벌림
    const padX = 10.0, padY = 5.0;
    final rects = placeLabels(
      [for (final (o, tp) in tags) (o, Size(tp.width + padX * 2, tp.height + padY * 2))],
      center,
      size,
      top: _WindMapState._top + 6, // 하늘 칸·나침반 자리는 비움
    );
    for (var i = 0; i < tags.length; i++) {
      final (o, tp) = tags[i];
      final r = rects[i];
      // 점 → 이름표 가는 선 (이름표가 점에서 떨어져 있어도 어느 점인지 알게)
      canvas.drawLine(o, r.center, Paint()
        ..color = AppColors.windIce.withValues(alpha: 0.45)
        ..strokeWidth = 1);
      final pill = RRect.fromRectAndRadius(r, Radius.circular(r.height / 2));
      canvas.drawRRect(pill, Paint()..color = AppColors.windNight.withValues(alpha: 0.82));
      canvas.drawRRect(pill, Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1
        ..color = AppColors.windGlow.withValues(alpha: 0.6));
      tp.paint(canvas, Offset(r.left + padX, r.top + padY));
    }
  }

  /// 이름표 글씨: 앱 글꼴(Pretendard)을 직접 지정 — CustomPainter 는 테마 글꼴을 물려받지 않음
  TextPainter _text(String text) => TextPainter(
        text: TextSpan(
          text: text,
          style: const TextStyle(
            fontFamily: 'Pretendard',
            fontSize: 12.5,
            fontWeight: FontWeight.w600,
            letterSpacing: 0.2,
            height: 1.2,
            color: Colors.white,
          ),
        ),
        textDirection: TextDirection.ltr,
      )..layout();

  @override
  bool shouldRepaint(_MapPainter old) => old.xy != xy || old.selected != selected || old.wind != wind || old.mid != mid || old.names != names;
}

/// 오른쪽 위 바람 나침반: 바늘은 바람이 가는 쪽, 글은 "남동풍 8m/s"
class _Compass extends StatelessWidget {
  const _Compass({required this.wind});
  final BikeWind wind;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(4, 4, 10, 4),
      decoration: BoxDecoration(color: AppColors.windNight.withValues(alpha: 0.7), borderRadius: BorderRadius.circular(AppRadius.pill)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: AppColors.windIce.withValues(alpha: 0.6))),
            child: Transform.rotate(
              angle: windToDeg(wind.directionDeg) * math.pi / 180,
              child: const Icon(Icons.arrow_upward_rounded, size: 18, color: AppColors.windIce),
            ),
          ),
          const SizedBox(width: 6),
          Text('${wind.directionName} ${wind.speedMs.round()}m/s',
              style: const TextStyle(color: AppColors.windIce, fontSize: 12, fontWeight: FontWeight.w700)),
        ],
      ),
    );
  }
}

/// 바람 말풍선 (웹 .wind-bubble 네 줄)
class _Bubble extends StatelessWidget {
  const _Bubble({required this.wind});
  final BikeWind wind;

  @override
  Widget build(BuildContext context) {
    final b = bubbleText(wind);
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        border: Border.all(color: AppColors.windIce),
        borderRadius: BorderRadius.circular(AppRadius.card),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('${wind.fromName} → ${wind.toName}', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
          const SizedBox(height: 2),
          Text(b.head, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          if (b.gust.isNotEmpty) Text(b.gust, style: const TextStyle(color: AppColors.muted)),
          if (b.rel.isNotEmpty) ...[
            const SizedBox(height: 4),
            Text(b.rel, style: const TextStyle(fontWeight: FontWeight.w700, color: AppColors.windDeep)),
          ],
          const SizedBox(height: 4),
          Text(b.sub, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
        ],
      ),
    );
  }
}

class _ErrorBox extends StatelessWidget {
  const _ErrorBox({required this.message, required this.onRetry});
  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) => Column(
        children: [
          Text(message, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.muted)),
          const SizedBox(height: 8),
          OutlinedButton(onPressed: onRetry, child: const Text('다시 시도')),
        ],
      );
}
