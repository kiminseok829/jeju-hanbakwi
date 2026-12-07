import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/widgets/climb_table.dart';

import 'support.dart';

void main() {
  testWidgets('오르막 표: 웹과 같은 일곱 칸, 줄을 누르면 그 구간 번호를 알린다', (tester) async {
    int? tapped;
    await tester.pumpWidget(MaterialApp(
      home: Scaffold(body: ClimbTable(segments: segments, onTap: (i) => tapped = i)),
    ));
    for (final h in ['구간', '거리', '예상 시간', '최고 고도', '오르는 높이 합', '가장 가파른 곳', '난이도']) {
      expect(find.text(h), findsOneWidget);
    }
    expect(find.text('다락쉼터 → 송악산'), findsOneWidget);
    await tester.tap(find.text('다락쉼터 → 송악산'));
    expect(tapped, 1);
  });
}
