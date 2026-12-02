// 한 장으로 이어진 화면에서 "지금 어느 구역을 읽고 있나" 를 정하는 순수 함수.
// 화면 없이 test/scroll_spy_test.dart 에서 시험합니다.

/// 화면 위에서 이만큼(비율) 내려온 선을 "읽는 줄" 로 봅니다. 구역 제목이 이 줄을 넘으면 그 구역을 읽는 중.
/// 맨 위(0)로 잡으면 제목이 화면 꼭대기에 닿아야 바뀌어서 늦게 느껴집니다.
const double readingLine = 0.3;

/// [tops]: 구역마다 "그 구역 맨 위가 화면 맨 위에 오는 스크롤 위치". 아직 그려지지 않은 구역은 null.
/// [offset]: 지금 스크롤 위치, [viewport]: 화면 높이, [maxExtent]: 가장 많이 내릴 수 있는 위치.
///
/// 맨 끝까지 내렸으면 마지막 구역입니다. 마지막 구역(숙소)이 짧으면 읽는 줄에 닿지 못하기 때문입니다.
int currentSection(List<double?> tops, {required double offset, required double viewport, required double maxExtent}) {
  if (tops.isEmpty) return 0;
  if (maxExtent > 0 && offset >= maxExtent - 4) {
    for (var i = tops.length - 1; i >= 0; i--) {
      if (tops[i] != null) return i;
    }
  }
  final line = offset + viewport * readingLine;
  var current = 0;
  for (var i = 0; i < tops.length; i++) {
    final top = tops[i];
    if (top != null && top <= line) current = i;
  }
  return current;
}
