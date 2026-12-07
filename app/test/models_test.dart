import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/models/ai.dart';
import 'package:jeju_hanbakwi/models/bike.dart';

import 'support.dart';

void main() {
  test('Segment: 이름은 "출발 → 도착", 가장 가파른 곳이 없으면 null', () {
    final s = Segment.fromJson(segmentJson(1, '용두암', '다락쉼터'));
    expect(s.name, '용두암 → 다락쉼터');
    expect(s.profile.length, 40);
    expect(s.steepest, isNull);
    expect(segments[1].steepest!.rise, 26);
  });

  test('BikeSummary: 가장 높은 곳이 없어도 죽지 않는다', () {
    final s = BikeSummary.fromJson({...summaryJson(), 'highest': null});
    expect(s.highestSegmentId, isNull);
    expect(s.highestMeters, 0);
    expect(s.totalKm, 234);
  });

  test('빠진 값은 빈 값으로 채운다', () {
    final c = Checkpoint.fromJson({'id': 1, 'name': '용두암'});
    expect(c.tags, isEmpty);
    expect(c.stayNote, '');
    expect(c.imageUrl, isNull); // 사진이 없어도 카드는 보임
    expect(c.photoNote, isNull);
    final spot = BikeSpot.fromJson({'id': 'S1', 'segment_id': 1, 'name': '곳', 'kind': '해변', 'detour': '길가', 'stay_min': 10});
    expect(spot.imageUrl, isNull);
    expect(spot.featured, false);
    expect(spot.lat, isNull);
  });

  test('AI 응답의 notice: 한도에 걸리면 까닭 글, 아니면 null (docs/api.md)', () {
    expect(AskAnswer.fromJson({'answer': 'a', 'source': 'local', 'notice': '1분 뒤 다시'}).notice, '1분 뒤 다시');
    expect(AskAnswer.fromJson({'answer': 'a', 'source': 'ai', 'notice': null}).notice, isNull);
    expect(SpotPick.fromJson({'source': 'local', 'notice': '오늘은 끝'}).notice, '오늘은 끝');
    expect(SpotPick.fromJson({'source': 'ai'}).notice, isNull);
  });
}
