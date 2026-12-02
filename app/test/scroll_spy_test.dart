import 'package:flutter_test/flutter_test.dart';
import 'package:jeju_hanbakwi/scroll_spy.dart';

/// 책갈피: 지금 어느 구역을 읽고 있나.
void main() {
  // 구역 다섯 개가 0 · 1000 · 1800 · 4000 · 5200 에서 시작, 화면 높이 800, 가장 많이 내릴 수 있는 곳 5600.
  const tops = <double?>[0, 1000, 1800, 4000, 5200];
  int at(double offset) => currentSection(tops, offset: offset, viewport: 800, maxExtent: 5600);

  test('맨 위는 첫 구역', () {
    expect(at(0), 0);
  });

  test('구역 제목이 화면 위 30% 선을 넘으면 그 구역 (꼭대기에 닿기 전에 바뀜)', () {
    expect(at(1000 - 800 * readingLine - 1), 0);
    expect(at(1000 - 800 * readingLine), 1);
    expect(at(1900), 2);
    expect(at(4100), 3);
  });

  test('맨 끝까지 내리면 마지막 구역 — 짧은 마지막 구역도 책갈피가 올라오게', () {
    expect(at(5600), 4);
    expect(at(5597), 4);
  });

  test('아직 그려지지 않은 구역(null)은 건너뛴다', () {
    expect(currentSection(const [0, null, 1800], offset: 1900, viewport: 800, maxExtent: 9000), 2);
    expect(currentSection(const [0, 1000, null], offset: 9000, viewport: 800, maxExtent: 9000), 1);
  });

  test('구역이 없으면 0', () {
    expect(currentSection(const [], offset: 100, viewport: 800, maxExtent: 1000), 0);
  });
}
