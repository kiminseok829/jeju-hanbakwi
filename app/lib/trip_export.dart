// 전체 루트 저장 — 화면 없이 테스트하는 순수 함수. 웹 bike/plan-core.js 의 makeGpx · trip.js 의 파일 이름과 같은 규칙.

import 'dart:typed_data';

import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;

import 'bike_format.dart';
import 'brand.dart';
import 'models/ai.dart';

/// 저장 파일 이름 (확장자 빼고): "자전거 탄 제주_2박3일" 의 빈칸을 없앤 것 (웹 fileBase 와 같음)
String tripFileBase(int days) => '${Brand.name}_${tripName(days)}'.replaceAll(RegExp(r'\s'), '');

/// 그날 달리는 길 (위도, 경도). 서버가 날마다 길을 주면 그것을, 아니면 그날 지나는 구간 길을 이어 붙임.
List<(double, double)> dayPath(PlanDay day, Map<int, List<(double, double)>> segments) => day.points.length >= 2
    ? day.points
    : [for (final s in daySegments(day.fromId, day.toId)) ...?segments[s]];

String _esc(Object t) => '$t'.replaceAllMapped(
    RegExp('[&<>"\']'), (m) => const {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'}[m[0]]!);

/// GPX (자전거 내비·운동 앱에 넣는 경로 파일): 날마다 출발 지점(wpt) 하나 + 그날 길(trk) 하나.
/// 길이 없는 날(자료가 아직 안 옴)은 그 날만 빼고 만듭니다.
String tripGpx(List<PlanDay> days, Map<int, List<(double, double)>> segments, String title) {
  String pt(String tag, (double, double) p, [String inner = '']) =>
      '<$tag lat="${p.$1.toStringAsFixed(5)}" lon="${p.$2.toStringAsFixed(5)}">$inner</$tag>';
  final paths = [for (final d in days) dayPath(d, segments)];
  final wpts = [
    for (var n = 0; n < days.length; n++)
      if (paths[n].isNotEmpty) '  ${pt('wpt', paths[n].first, '<name>${_esc('${days[n].day}일차 출발 · ${days[n].fromName}')}</name>')}',
  ];
  final trks = [
    for (var n = 0; n < days.length; n++)
      if (paths[n].isNotEmpty)
        [
          '  <trk><name>${_esc('${days[n].day}일차 ${days[n].fromName} → ${days[n].toName} (${kmText(days[n].km)}km)')}</name><trkseg>',
          for (final p in paths[n]) '    ${pt('trkpt', p)}',
          '  </trkseg></trk>',
        ].join('\n'),
  ];
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<gpx version="1.1" creator="${Brand.name}" xmlns="http://www.topografix.com/GPX/1/1">',
    '  <metadata><name>${_esc(title)}</name></metadata>',
    ...wpts,
    ...trks,
    '</gpx>',
    '',
  ].join('\n');
}

/// PDF: 화면의 "한 장" 그림(PNG)을 A4 세로 한 쪽에 꽉 차게 (여백 1cm).
/// 웹은 브라우저 인쇄 창의 "PDF로 저장" 을 쓰지만, 앱에는 그 창이 없어 직접 만듭니다.
/// 글자를 PDF 글꼴로 다시 쓰지 않고 그림으로 넣어서, 한글 글꼴을 따로 넣지 않아도 화면과 똑같이 보입니다.
Future<Uint8List> tripPdf(Uint8List sheetPng, {String title = ''}) {
  final doc = pw.Document(title: title, author: Brand.name, creator: Brand.name);
  doc.addPage(pw.Page(
    pageFormat: PdfPageFormat.a4,
    margin: const pw.EdgeInsets.all(PdfPageFormat.cm),
    build: (_) => pw.Center(child: pw.Image(pw.MemoryImage(sheetPng), fit: pw.BoxFit.contain)),
  ));
  return doc.save();
}
