import 'package:flutter/material.dart';

import '../bike_format.dart';
import '../models/bike.dart';
import '../theme.dart';
import 'section.dart';

/// 구간별 오르막 표 — 웹 첫 화면의 "한눈에 보는 오르막" 표(climb-table)와 같은 일곱 칸.
/// 폰 화면에는 넓어서 옆으로 밀어 봅니다. 줄을 누르면 그 구간 카드로 갑니다(웹과 같음).
class ClimbTable extends StatelessWidget {
  const ClimbTable({super.key, required this.segments, this.selected, required this.onTap});
  final List<Segment> segments;
  final int? selected;
  final ValueChanged<int> onTap;

  static const _head = ['구간', '거리', '예상 시간', '최고 고도', '오르는 높이 합', '가장 가파른 곳', '난이도'];

  @override
  Widget build(BuildContext context) {
    const headStyle = TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: AppColors.muted);
    const cellStyle = TextStyle(fontSize: 13);
    Widget cell(Widget child) => Padding(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9), child: child);
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Table(
        defaultColumnWidth: const IntrinsicColumnWidth(),
        defaultVerticalAlignment: TableCellVerticalAlignment.middle,
        border: const TableBorder(horizontalInside: BorderSide(color: AppColors.line)),
        children: [
          TableRow(children: [for (final h in _head) cell(Text(h, style: headStyle))]),
          for (var i = 0; i < segments.length; i++)
            TableRow(
              decoration: BoxDecoration(color: selected == i ? AppColors.primary.withValues(alpha: 0.08) : null),
              children: [
                for (final w in [
                  Text(segments[i].name, style: cellStyle),
                  Text('${kmText(segments[i].km)}km', style: cellStyle),
                  Text(durationText(segments[i].minutes), style: cellStyle),
                  Text('${segments[i].maxHeight}m', style: cellStyle.copyWith(fontWeight: FontWeight.w700)),
                  Text('약 ${segments[i].climb}m', style: cellStyle),
                  Text(steepText(segments[i].steepest), style: cellStyle),
                  LevelBadge(segments[i].level),
                ])
                  // 줄 전체를 누를 수 있게 칸마다 같은 동작을 붙임 (Table 은 줄 단위 누르기가 없어서)
                  TableRowInkWell(onTap: () => onTap(i), child: cell(w)),
              ],
            ),
        ],
      ),
    );
  }
}
