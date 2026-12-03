import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/bike_format.dart';
import 'package:jeju_hanbakwi/models/bike.dart';

import 'support.dart';

/// 화면 글과 주소를 만드는 순수 함수. 웹(bike/app.js)과 같은 글이 나오는지 봅니다.
void main() {
  test('kmText: 소수점 0 은 떼고, 아니면 한 자리', () {
    expect(kmText(234.0), '234');
    expect(kmText(12.5), '12.5');
  });

  test('durationText: 시간·분', () {
    expect(durationText(80), '1시간 20분');
    expect(durationText(45), '45분');
    expect(durationText(120), '2시간');
    expect(durationText(801), '13시간 21분');
  });

  test('withComma: 세 자리마다 쉼표', () {
    expect(withComma(963), '963');
    expect(withComma(1234567), '1,234,567');
  });

  test('tripName: 1일은 당일 일주, 나머지는 n박 n일', () {
    expect(tripName(1), '당일 일주');
    expect(tripName(3), '2박 3일');
  });

  test('dayPlanText: 하루 거리로 느낌을 고른다 (웹과 같은 기준)', () {
    expect(dayPlanText(234, 2), '하루 평균 약 117km — 자전거에 익숙한 사람에게 맞아요.');
    expect(dayPlanText(234, 3), '하루 평균 약 78km — 하루 5~6시간, 보통 속도예요.');
    expect(dayPlanText(234, 5), '하루 평균 약 47km — 사진 찍고 쉬어 가며 여유 있게.');
  });

  test('steepText: 없으면 "뚜렷한 오르막 없음"', () {
    expect(steepText(null), '뚜렷한 오르막 없음');
    expect(steepText(segments[1].steepest), '4~5km 지점 +26m (평균 3.5%)');
  });

  test('cumulativeKm · stayDayText: 누적 거리와 숙소 카드 한 줄', () {
    expect(cumulativeKm(segments, 2), 51);
    expect(stayDayText(segments, 0), '출발·도착 · 0 / 234km');
    expect(stayDayText(segments, 2), '다락쉼터 → 송악산 · 누적 51km');
    expect(stayDayText(segments, 9), ''); // 구간보다 많은 번호는 빈 글
  });

  test('숙소 거리 글: 1km 안 수·가장 가까운 거리, 1.5km 안에 없으면 ⚠, 드문 인증센터 이름', () {
    expect(metersText(683), '683m');
    expect(metersText(2190), '2.2km');
    const near = CheckpointStays(checkpointId: 2, nearCount: 6, nearestM: 191, scarce: false);
    const far = CheckpointStays(checkpointId: 3, nearCount: 0, nearestM: 2190, scarce: true);
    const none = CheckpointStays(checkpointId: 1, nearCount: 0, scarce: true);
    expect(stayBadgeText(near), '1km 안 숙소 6곳 · 가장 가까운 191m');
    expect(stayBadgeText(far), '⚠ 1.5km 안 등록 숙소 없음 · 가장 가까운 2.2km');
    expect(stayBadgeText(none), '⚠ 1.5km 안 등록 숙소 없음');
    expect(scarceStayNames(checkpoints, {2: near, 3: far}), ['송악산']); // 인증센터 순서대로, 자료 없는 곳은 빼고
    expect(kakaoPointUrl('a b', 33.5, 126.5), 'https://map.kakao.com/link/map/a%20b,33.5,126.5');
  });

  test('packingGroups: 분류별로 묶고, 의외로만 거른다', () {
    final all = packingGroups(packing);
    expect(all.map((g) => g.$1), ['먹을 것', '고칠 것']);
    expect(all.first.$3.length, 2);
    final surprise = packingGroups(packing, onlySurprise: true);
    expect(surprise.expand((g) => g.$3).map((i) => i.name), ['귤 3~4개', '예비 튜브']);
  });

  test('자동 추천: 가게는 랜드마크로 뽑지 않고 맨 뒤, 방금 본 곳은 빼고, 이유는 라이더 한마디', () {
    final cafe = BikeSpot.fromJson({...spotJson('S009', 1, '카페 바당'), 'kind': '카페'});
    final list = [...spots.where((s) => s.segmentId == 1), cafe];
    expect(isShop(cafe), isTrue);
    expect(isShop(list.first), isFalse);
    final seen = <String>{};
    for (var seed = 0; seed < 30; seed++) {
      final p = localSpotPick(list, Random(seed));
      seen.add(p.landmark!.spot.id);
      expect(p.fromAi, isFalse);
      expect(p.more.last.spot.id, 'S009'); // 가게는 맨 뒤
      expect(p.more.length, 3);
      expect(p.landmark!.reason, p.landmark!.spot.riderTip);
    }
    expect(seen, {'S001', 'S002', 'S003'}); // 카페는 한 번도 안 뽑히고, 셋 다 뽑힘
    for (var seed = 0; seed < 10; seed++) {
      expect(localSpotPick(list, Random(seed), exclude: 'S002').landmark!.spot.id, isNot('S002'));
    }
    expect(localSpotPick(const [], Random(0)).landmark, isNull);
  });

  test('바깥 주소: 카카오맵 자전거 길찾기 · 장소 · Trip.com', () {
    final a = checkpoints[0], b = checkpoints[1];
    expect(kakaoBikeAppUrl(a, b), 'kakaomap://route?sp=${a.lat},${a.lng}&ep=${b.lat},${b.lng}&by=BICYCLE');
    final web = Uri.decodeFull(kakaoBikeWebUrl(a, b));
    expect(web, startsWith('https://map.kakao.com/link/by/bicycle/용두암 인증센터,'));
    expect(web, contains('/다락쉼터 인증센터,'));
    expect(Uri.decodeFull(kakaoPlaceUrl(spots[0])), 'https://map.kakao.com/link/map/이호테우해변,33.4,126.2');
    final trip = Uri.parse(tripComUrl(a));
    expect(trip.host, 'kr.trip.com');
    expect(trip.queryParameters['destName'], '용두암');
    expect(trip.queryParameters['listFilters'], '17~5*17*5'); // 가까운 순
  });

  group('slopeKinds (웹 bike/map.test.js 와 같은 시험)', () {
    test('평평하면 모두 평지', () {
      expect(slopeKinds(List.filled(40, 10), 1).toSet(), {Slope.flat});
    });
    test('오르다 내려가면 앞은 오르막, 뒤는 내리막', () {
      final upDown = [for (var k = 0; k < 20; k++) k * 10, for (var k = 0; k < 20; k++) 190 - k * 10];
      final kinds = slopeKinds(upDown, 1);
      expect(kinds.length, 39);
      expect(kinds[5], Slope.up);
      expect(kinds[30], Slope.down);
    });
    test('칸이 하나뿐이면 빈 목록', () {
      expect(slopeKinds([10], 1), isEmpty);
    });
  });

  test('segmentIndexAt: 거리 비율로 구간을 찾는다', () {
    // 21 · 30 · 183km → 전체 234km
    expect(segmentIndexAt(segments, 0), 0);
    expect(segmentIndexAt(segments, 20 / 234), 0);
    expect(segmentIndexAt(segments, 30 / 234), 1);
    expect(segmentIndexAt(segments, 0.9), 2);
    expect(segmentIndexAt(segments, 1.5), 2); // 넘쳐도 마지막 구간
    expect(segmentIndexAt(const [], 0.5), 0);
  });

  test('준비물 그림 파일: 서버 준비물 id 1~20, 그 밖은 없음', () {
    expect(packingArtAsset(1), 'assets/packing/P01.png');
    expect(packingArtAsset(20), 'assets/packing/P20.png');
    expect(packingArtAsset(21), isNull);
    expect(packingArtAsset(0), isNull);
  });
}
