import 'dart:convert';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../file_share.dart';
import '../trip_export.dart';
import '../bike_format.dart';
import '../controllers/trip_controller.dart';
import '../models/ai.dart';
import '../theme.dart';
import '../wind_format.dart';
import '../widgets/state_views.dart';

/// "이 일정으로 도전!" → 전체 루트 지도 (웹 bike/trip.html 의 폰 모양: 제목 → 섬 지도 → 날짜별 상자)
Future<void> openTrip(BuildContext context, {required int start, required List<PlanDay> days, DateTime? date}) =>
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => TripScreen(start: start, days: days, date: date),
      ),
    );

class TripScreen extends StatefulWidget {
  const TripScreen({super.key, required this.start, required this.days, this.date, this.sharer = const PhoneSharer()});
  final int start; // 출발 인증센터 id (1~10)
  final List<PlanDay> days;
  final DateTime? date;
  final FileSharer sharer; // 저장한 파일을 내보내는 곳 (테스트에서는 가짜)

  @override
  State<TripScreen> createState() => _TripScreenState();
}

class _TripScreenState extends State<TripScreen> {
  late final TripController _trip = TripController(api: AppScope.of(context).api);
  bool _begun = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!_begun) {
      _begun = true;
      _trip.load();
    }
  }

  @override
  void dispose() {
    _trip.dispose();
    super.dispose();
  }

  // ---- 저장 (웹 trip.js 의 이미지·PDF·GPX 와 같은 일, 내려받기 대신 폰 공유창으로) ----
  bool _busy = false;
  String _note = '';

  String get _title => '제주환상자전거길 · ${tripName(widget.days.length)}';

  Future<void> _share(Uint8List bytes, String ext, String mime, String done) async {
    setState(() => _busy = true);
    final ok = await widget.sharer.share(bytes, '${tripFileBase(widget.days.length)}.$ext', mime);
    if (!mounted) return;
    setState(() {
      _busy = false;
      _note = ok ? done : '공유창을 열지 못했어요. 잠시 뒤 다시 해 주세요.';
    });
  }

  final _sheetKey = GlobalKey();

  /// 화면의 "한 장"(제목·지도·날짜별 상자)을 PNG 로. 글자가 또렷하게 화면보다 3배 크게 찍습니다.
  /// 못 찍으면(화면이 아직 안 그려짐) null.
  Future<Uint8List?> _sheetPng() async {
    try {
      final box = _sheetKey.currentContext?.findRenderObject() as RenderRepaintBoundary?;
      if (box == null) return null;
      final image = await box.toImage(pixelRatio: 3);
      final data = await image.toByteData(format: ui.ImageByteFormat.png);
      image.dispose();
      return data?.buffer.asUint8List();
    } catch (_) {
      return null;
    }
  }

  Future<void> _savePng() async {
    final png = await _sheetPng();
    if (!mounted) return;
    if (png == null) {
      setState(() => _note = '이미지를 만들지 못했어요. 지도가 다 그려진 뒤 다시 눌러 주세요.');
      return;
    }
    await _share(png, 'png', 'image/png', '🖼️ 이미지를 만들었어요. 공유창에서 사진·파일로 저장하거나 바로 보내 보세요.');
  }

  Future<void> _savePdf() async {
    final png = await _sheetPng();
    if (!mounted) return;
    if (png == null) {
      setState(() => _note = 'PDF 를 만들지 못했어요. 지도가 다 그려진 뒤 다시 눌러 주세요.');
      return;
    }
    setState(() => _busy = true);
    final pdf = await tripPdf(png, title: _title);
    if (!mounted) return;
    await _share(pdf, 'pdf', 'application/pdf', '📄 PDF 를 만들었어요. (A4 한 장) 공유창에서 파일로 저장하거나 인쇄해 보세요.');
  }

  Future<void> _saveGpx() async {
    final route = _trip.route;
    if (route == null) {
      setState(() => _note = '지도 자료를 아직 못 받아서 GPX 를 만들 수 없어요. "다시 시도" 를 눌러 주세요.');
      return;
    }
    final gpx = tripGpx(widget.days, route.segments, _title);
    await _share(
      Uint8List.fromList(utf8.encode(gpx)),
      'gpx',
      'application/gpx+xml',
      "🧭 GPX 파일을 만들었어요. 자전거 내비나 운동 앱에서 '경로 가져오기' 로 열어 보세요.",
    );
  }

  @override
  Widget build(BuildContext context) {
    final days = widget.days;
    final total = days.fold<double>(0, (a, d) => a + d.km).round();
    final startName = days.isEmpty ? '' : days.first.fromName;
    final dates = widget.date == null
        ? ''
        : ' · ${planDayLabel(0, widget.date).split(' · ').last}${days.length > 1 ? ' ~ ${planDayLabel(days.length - 1, widget.date).split(' · ').last}' : ''}';
    return Scaffold(
      appBar: AppBar(title: const Text('제주환상자전거길')),
      body: ListView(
        // 가로 여백 16 = 바깥 4 + "한 장" 안쪽 12 (저장한 그림에도 가장자리 여백이 남게)
        padding: const EdgeInsets.fromLTRB(4, 0, 4, 32),
        children: [
          // 이미지·PDF 로 저장하는 "한 장": 제목 → 지도 → 날짜별 상자 → 출처 (웹도 화면에 보이는 한 장 그대로 저장)
          RepaintBoundary(
            key: _sheetKey,
            child: ColoredBox(
              color: AppColors.sand,
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      '제주환상자전거길 · ${tripName(days.length)}',
                      style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800),
                    ),
                    Text('${total}km · $startName 출발$dates', style: const TextStyle(color: AppColors.muted)),
                    const SizedBox(height: 12),
                    ListenableBuilder(
                      listenable: _trip,
                      builder: (context, _) {
                        if (_trip.loading && _trip.route == null) {
                          return const SizedBox(height: 220, child: LoadingView(message: '지도를 그리는 중…'));
                        }
                        if (_trip.route == null) {
                          return Column(
                            children: [
                              EmptyView(message: _trip.error ?? '지도를 불러오지 못했어요.', icon: Icons.cloud_off),
                              OutlinedButton(onPressed: _trip.load, child: const Text('다시 시도')),
                            ],
                          );
                        }
                        return Card(
                          clipBehavior: Clip.antiAlias,
                          child: AspectRatio(
                            aspectRatio: 1.6,
                            child: LayoutBuilder(
                              builder: (context, box) => CustomPaint(
                                painter: _TripPainter(
                                  // 서버가 날마다 길(points)을 주면 구간 키(1~10) 옆에 -(n+1) 키로 같이 맞춰 그림 (쉼터에서 끝나는 날도)
                                  xy: projectRoute(
                                    {
                                      ..._trip.route!.segments,
                                      for (var n = 0; n < days.length; n++)
                                        if (days[n].points.length >= 2) -(n + 1): days[n].points,
                                    },
                                    box.maxWidth - 40,
                                    box.maxHeight - 40,
                                  ),
                                  days: days,
                                  start: widget.start,
                                ),
                              ),
                            ),
                          ),
                        );
                      },
                    ),
                    const SizedBox(height: 12),
                    for (var n = 0; n < days.length; n++)
                      _DayBox(n: n, day: days[n], label: planDayLabel(n, widget.date)),
                    const SizedBox(height: 4),
                    const Text(
                      '${Brand.name} · 지도 © OpenStreetMap 기여자 · 거리는 공식 코스 안내 기준',
                      style: TextStyle(fontSize: 11, color: AppColors.muted),
                    ),
                  ],
                ),
              ),
            ),
          ),
          // 저장: 만든 파일을 폰 공유창으로 ("파일에 저장" · 드라이브 · 자전거 앱)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('💾 저장하기', style: TextStyle(fontWeight: FontWeight.w700)),
                const SizedBox(height: 6),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    OutlinedButton(onPressed: _busy ? null : _savePng, child: const Text('🖼️ 이미지')),
                    OutlinedButton(onPressed: _busy ? null : _savePdf, child: const Text('📄 PDF')),
              OutlinedButton(onPressed: _busy ? null : _saveGpx, child: const Text('🧭 GPX')),
                  ],
                ),
                if (_note.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: 6),
                    child: Text(_note, style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// 날짜별 상자 (웹 trip 의 상자: 왼쪽 색 막대 · 날짜 · 구간 · 거리·최고 고도·난이도 · 한마디)
class _DayBox extends StatelessWidget {
  const _DayBox({required this.n, required this.day, required this.label});
  final int n;
  final PlanDay day;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Card(
      clipBehavior: Clip.antiAlias,
      child: IntrinsicHeight(
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(width: 8, color: AppColors.day(n)),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      label,
                      style: TextStyle(color: AppColors.day(n), fontWeight: FontWeight.w700),
                    ),
                    Text(
                      '${day.fromName} → ${day.toName}',
                      style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                    ),
                    Text(
                      '${kmText(day.km)}km · 최고 ${day.maxHeight}m · ${day.level}',
                      style: const TextStyle(color: AppColors.muted),
                    ),
                    if (day.tip.isNotEmpty) ...[
                      const SizedBox(height: 4),
                      Text(day.tip, style: const TextStyle(fontSize: 13, height: 1.4)),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 섬 지도: 섬 모양 → 날짜별 색 길(흰 테두리) → 묵는 곳 번호 → 출발·도착 깃발
class _TripPainter extends CustomPainter {
  _TripPainter({required this.xy, required this.days, required this.start});
  final Map<int, List<(double, double)>> xy;
  final List<PlanDay> days;
  final int start;

  static const _pad = 20.0;

  Offset _o((double, double) p) => Offset(p.$1 + _pad, p.$2 + _pad);

  Path _path(List<(double, double)> pts) {
    final p = Path();
    for (var i = 0; i < pts.length; i++) {
      final o = _o(pts[i]);
      i == 0 ? p.moveTo(o.dx, o.dy) : p.lineTo(o.dx, o.dy);
    }
    return p;
  }

  void _label(Canvas canvas, String text, Offset at, {Color color = AppColors.ink, double size = 11, Color? bg}) {
    final tp = TextPainter(
      text: TextSpan(
        text: text,
        style: TextStyle(color: color, fontSize: size, fontWeight: FontWeight.w800),
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    final o = at - Offset(tp.width / 2, tp.height / 2);
    if (bg != null) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(o.dx - 6, o.dy - 2, tp.width + 12, tp.height + 4),
          const Radius.circular(10),
        ),
        Paint()..color = bg,
      );
    } else {
      // 흰 테두리 글씨처럼 보이게 바탕을 살짝
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(o.dx - 3, o.dy - 1, tp.width + 6, tp.height + 2),
          const Radius.circular(6),
        ),
        Paint()..color = const Color(0xCCFFFFFF),
      );
    }
    tp.paint(canvas, o);
  }

  @override
  void paint(Canvas canvas, Size size) {
    if (xy.isEmpty) return;
    final keys = xy.keys.where((k) => k > 0).toList()..sort(); // 구간만 (음수 키는 날마다 길)
    final island = _path([for (final k in keys) ...xy[k]!])..close();
    canvas.drawPath(island, Paint()..color = const Color(0xFFF6F3EA));
    canvas.drawPath(
      island,
      Paint()
        ..color = const Color(0xFFD9D3C2)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.5,
    );
    final all = [for (final k in keys) ...xy[k]!.map(_o)];
    final center = all.fold(Offset.zero, (a, b) => a + b) / all.length.toDouble();

    final stroke = Paint()
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;
    for (var n = 0; n < days.length; n++) {
      final pts = xy[-(n + 1)] ?? [for (final s in daySegments(days[n].fromId, days[n].toId)) ...?xy[s]];
      if (pts.isEmpty) continue;
      final path = _path(pts);
      canvas.drawPath(
        path,
        stroke
          ..color = Colors.white
          ..strokeWidth = 7,
      );
      canvas.drawPath(
        path,
        stroke
          ..color = AppColors.day(n)
          ..strokeWidth = 4,
      );
      // 날짜 이름표: 그날 길 가운데에서 섬 바깥쪽으로 조금 띄움 (웹과 같은 방법). 날이 많으면 뺌
      if (days.length <= 8) {
        final m = _o(pts[pts.length ~/ 2]);
        final d = m - center;
        final raw = d.distance == 0 ? m : m + d / d.distance * 22;
        // 이름표가 지도 밖으로 잘리지 않게 (웹 clampX 와 같은 뜻)
        final out = Offset(raw.dx.clamp(46, size.width - 46), raw.dy.clamp(12, size.height - 12));
        _label(canvas, '${n + 1}일차 ${kmText(days[n].km)}km', out, color: Colors.white, size: 10, bg: AppColors.day(n));
      }
    }
    // 묵는 곳 (그날 길의 끝 점, 없으면 끝나는 인증센터 = 그 번호 구간의 첫 점)
    for (var n = 0; n < days.length - 1; n++) {
      final id = days[n].toId.startsWith('C') ? int.tryParse(days[n].toId.substring(1)) : null;
      final first = xy[-(n + 1)]?.last ?? (id == null ? null : xy[id]?.first);
      if (first == null) continue;
      final o = _o(first);
      canvas.drawCircle(o, 8, Paint()..color = Colors.white);
      canvas.drawCircle(
        o,
        8,
        Paint()
          ..color = AppColors.day(n)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3,
      );
      _label(canvas, '${n + 1}', o, size: 9, bg: Colors.white);
    }
    final s = xy[start]?.first;
    if (s != null) {
      final o = _o(s);
      canvas.drawCircle(o, 9, Paint()..color = AppColors.ink);
      canvas.drawCircle(
        o,
        9,
        Paint()
          ..color = Colors.white
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
      final startName = days.isEmpty ? '' : days.first.fromName;
      _label(canvas, '🏁 출발·도착 $startName', o + const Offset(0, -20));
    }
  }

  @override
  bool shouldRepaint(_TripPainter old) => old.xy != xy || old.days != days || old.start != start;
}
