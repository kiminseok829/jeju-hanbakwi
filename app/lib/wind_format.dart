// 구간 바람 보기의 계산 — 화면 없이 테스트하는 순수 함수만. 웹 bike/wind-core.js 와 같은 규칙·문구입니다.
// 말은 "일정을 바꾸라" 가 아니라 "대비하라" 로 씁니다 (바람 때문에 체크포인트를 바꾸기는 어려워서).

import 'dart:math' as math;
import 'dart:ui' show Offset, Rect, Size;

import 'models/wind.dart';

const _weekdays = ['월', '화', '수', '목', '금', '토', '일']; // DateTime.weekday 1=월
const windDays = 7; // 오늘 ~ 6일 뒤 (서버와 같은 범위)

/// 오늘(한국 시각)부터 7일: [(value: "2026-12-03", label: "12/3(목)"), …]
/// 폰 시계가 다른 나라 시간이어도 한국 날짜로 맞춥니다 (서버가 한국 날짜로 범위를 확인해서).
List<({String value, String label})> dateChoices(DateTime now) {
  final kst = now.toUtc().add(const Duration(hours: 9));
  final base = DateTime.utc(kst.year, kst.month, kst.day);
  String two(int v) => v.toString().padLeft(2, '0');
  return [
    for (var k = 0; k < windDays; k++)
      () {
        final d = base.add(Duration(days: k));
        return (value: '${d.year}-${two(d.month)}-${two(d.day)}', label: '${d.month}/${d.day}(${_weekdays[d.weekday - 1]})');
      }(),
  ];
}

const _advice = {
  '맞바람': '이 구간은 맞바람이에요 — 기어를 미리 낮추고 쉬는 시간을 넉넉히',
  '옆바람': '이 구간은 옆바람이에요 — 다리·해안도로에서 핸들을 단단히',
  '뒷바람': '이 구간은 뒷바람이에요 — 편하지만 내리막 속도 조심',
};

const skyIcon = {'맑음': '☀️', '구름': '⛅', '흐림': '☁️', '비': '🌧️', '눈': '❄️'};

String _n(double v) => v == v.roundToDouble() ? v.toStringAsFixed(0) : '$v';

/// 서버 응답 → 말풍선 네 줄. 돌풍 자료가 없으면 gust 는 "" (화면이 그 줄을 뺌)
({String head, String gust, String rel, String sub}) bubbleText(BikeWind w) {
  final rain = (w.rainMm ?? 0) > 0 ? ' ${_n(w.rainMm!)}mm' : '';
  return (
    head: '💨 ${w.directionName} ${_n(w.speedMs)}m/s',
    gust: w.gustMs == null ? '' : '순간 최대 ${_n(w.gustMs!)}m/s',
    rel: _advice[w.relative] ?? '',
    sub: '${w.hours} 평균 · ${w.strength}${w.sky == null ? '' : ' · ${skyIcon[w.sky] ?? ''} ${w.sky}$rain'}',
  );
}

/// 출처 한 줄. 서버가 KMA 값이 비어 기본 모델로 받으면 source 가 "open-meteo" 로 옵니다.
String sourceNote(String source) {
  final from = source == 'open-meteo-kma' ? '기상청 KMA 모델 예보(Open-Meteo)' : 'Open-Meteo 예보';
  return '$from · 공식 발표값 아님 · 구간 방향은 출발→도착 직선 기준';
}

/// 바람이 가는 쪽(0=북, 시계 방향). 서버의 direction_deg 는 "불어오는" 방향이라 반대로 돌립니다.
int windToDeg(int fromDeg) => (fromDeg + 180) % 360;

/// 지도 위 바람 입자가 한 프레임에 움직이는 걸음(px). 바람이 가는 쪽으로, 셀수록 빨리(0.4~2.2px).
/// 화면 좌표는 아래가 +y 라서 북쪽으로 가면 dy 가 음수.
({double dx, double dy}) flowVector(int fromDeg, double speedMs) {
  final v = math.min(2.2, math.max(0.4, 0.4 + speedMs * 0.12));
  final rad = windToDeg(fromDeg) * math.pi / 180;
  return (dx: math.sin(rad) * v, dy: -math.cos(rad) * v);
}

/// 첫 화면 "오늘 날씨" 카드 한 줄 (웹 카드: "맑음 14°C · 바람 6m/s")
String todayLine(BikeWind w) {
  final temp = w.tempC == null ? '' : ' ${w.tempC!.round()}°C';
  return '${w.sky ?? '날씨'}$temp · 바람 ${w.speedMs.round()}m/s';
}

/// 지도 위 한 점(화면 좌표)에서 가장 가까운 구간 번호. 손가락으로 누른 곳의 구간을 고를 때 씁니다.
/// [maxDist] 보다 멀면 null (빈 바다를 누르면 고르지 않음).
int? nearestSegment(Map<int, List<(double, double)>> xy, double x, double y, {double maxDist = 40}) {
  int? best;
  var bestD = maxDist;
  for (final e in xy.entries) {
    final pts = e.value;
    for (var i = 0; i + 1 < pts.length; i++) {
      final d = _distToLine(x, y, pts[i], pts[i + 1]);
      if (d < bestD) {
        bestD = d;
        best = e.key;
      }
    }
  }
  return best;
}

double _distToLine(double x, double y, (double, double) a, (double, double) b) {
  final dx = b.$1 - a.$1, dy = b.$2 - a.$2;
  final len2 = dx * dx + dy * dy;
  final t = len2 == 0 ? 0.0 : (((x - a.$1) * dx + (y - a.$2) * dy) / len2).clamp(0.0, 1.0);
  final px = a.$1 + t * dx, py = a.$2 + t * dy;
  return math.sqrt((x - px) * (x - px) + (y - py) * (y - py));
}

/// (위도, 경도) 길 → 상자([width]×[height]) 안 화면 좌표. 섬 모양이 찌그러지지 않게 가로·세로 같은 비율로 맞추고 가운데 둡니다.
/// 제주 위도(약 33.4°)에서는 경도 1도가 위도 1도보다 짧아서 cos 를 곱합니다.
Map<int, List<(double, double)>> projectRoute(Map<int, List<(double, double)>> segs, double width, double height) {
  final all = [for (final s in segs.values) ...s];
  if (all.isEmpty || width <= 0 || height <= 0) return {};
  final k = math.cos(33.4 * math.pi / 180);
  var minX = double.infinity, maxX = -double.infinity, minY = double.infinity, maxY = -double.infinity;
  for (final (lat, lng) in all) {
    minX = math.min(minX, lng * k);
    maxX = math.max(maxX, lng * k);
    minY = math.min(minY, lat);
    maxY = math.max(maxY, lat);
  }
  final scale = math.min(width / (maxX - minX), height / (maxY - minY));
  final ox = (width - (maxX - minX) * scale) / 2, oy = (height - (maxY - minY) * scale) / 2;
  return {
    for (final e in segs.entries)
      e.key: [for (final (lat, lng) in e.value) (ox + (lng * k - minX) * scale, oy + (maxY - lat) * scale)],
  };
}

/// 지도 이름표 자리: 점에서 섬 바깥쪽(center 반대쪽)으로 띄우고, 지도 안에 붙잡고, 서로 겹치면 밀어 냄.
/// (함덕·김녕처럼 가까운 인증센터 이름이 겹치지 않게) 돌려주는 값은 이름표 사각형, [labels] 와 같은 순서.
/// [top] 위쪽은 비워 둠(하늘·나침반 자리). 바깥쪽이 그 자리에 걸리면 섬 안쪽으로 뒤집어 붙임.
List<Rect> placeLabels(List<(Offset, Size)> labels, Offset center, Size bounds,
    {double gap = 12, double margin = 4, double top = 0}) {
  final minTop = math.max(margin, top);
  Rect clampIn(Rect r) => r.shift(Offset(
        (r.left < margin ? margin - r.left : 0) + (r.right > bounds.width - margin ? bounds.width - margin - r.right : 0),
        (r.top < minTop ? minTop - r.top : 0) + (r.bottom > bounds.height - margin ? bounds.height - margin - r.bottom : 0),
      ));
  final rects = [
    for (final (p, size) in labels)
      () {
        final d = p - center;
        final dir = d.distance < 1e-6 ? const Offset(0, -1) : d / d.distance;
        Rect at(Offset dir) => Rect.fromCenter(
            center: p + Offset(dir.dx * (size.width / 2 + gap), dir.dy * (size.height / 2 + gap)),
            width: size.width,
            height: size.height);
        final out = at(dir);
        return clampIn(out.top < minTop ? at(-dir) : out);
      }(),
  ];
  // 겹치면 둘을 반씩 벌림: 점이 옆으로 나란하면 좌우로, 아래위로 놓였으면 위아래로
  // (몇 번 되풀이: 벌린 뒤 가장자리에 붙잡히면 다시 겹칠 수 있어서)
  for (var round = 0; round < 6; round++) {
    var moved = false;
    for (var i = 0; i < rects.length; i++) {
      for (var j = i + 1; j < rects.length; j++) {
        final a = rects[i].inflate(2), b = rects[j].inflate(2);
        if (!a.overlaps(b)) continue;
        final d = labels[j].$1 - labels[i].$1;
        if (d.dx.abs() >= d.dy.abs()) {
          final left = d.dx >= 0; // i 의 점이 왼쪽이면 i 이름표를 왼쪽으로
          final push = (left ? a.right - b.left : b.right - a.left) / 2 + 1;
          rects[i] = clampIn(rects[i].shift(Offset(left ? -push : push, 0)));
          rects[j] = clampIn(rects[j].shift(Offset(left ? push : -push, 0)));
        } else {
          final up = d.dy >= 0; // i 의 점이 위면 i 이름표를 위로
          final push = (up ? a.bottom - b.top : b.bottom - a.top) / 2 + 1;
          rects[i] = clampIn(rects[i].shift(Offset(0, up ? -push : push)));
          rects[j] = clampIn(rects[j].shift(Offset(0, up ? push : -push)));
        }
        moved = true;
      }
    }
    if (!moved) break;
  }
  return rects;
}
