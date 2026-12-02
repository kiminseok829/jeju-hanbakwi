import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../bike_format.dart';
import '../models/bike.dart';

/// 준비물 그림. 웹의 .c-art 처럼 줄 끝에서 살짝 둥실거리고, 챙긴 것은 흐리게 멈춥니다.
/// [clock] 은 준비물 장 하나가 가진 시계(0→1 반복)라서, 그림 20개가 시계 하나를 함께 씁니다.
/// 그림마다 [PackingItem.id] 로 시작 시점을 달리해 물결처럼 보이게 합니다.
class PackingArt extends StatelessWidget {
  const PackingArt({super.key, required this.item, required this.clock, this.done = false, this.size = 44});
  final PackingItem item;
  final Animation<double> clock;
  final bool done;
  final double size;

  @override
  Widget build(BuildContext context) {
    final asset = packingArtAsset(item.id);
    // 그림이 없는 준비물(새로 더한 것 등)은 분류 아이콘(이모지)으로.
    final fallback = SizedBox(
      width: size,
      height: size,
      child: Center(child: Text(item.icon, style: TextStyle(fontSize: size * 0.6))),
    );
    final picture = asset == null
        ? fallback
        : Image.asset(asset, width: size, height: size, errorBuilder: (_, _, _) => fallback);
    if (done) {
      return Opacity(
        opacity: 0.4,
        child: ColorFiltered(
          // 흑백: 챙긴 것은 "끝났다" 는 느낌으로 색을 뺍니다.
          colorFilter: const ColorFilter.matrix([
            0.33, 0.33, 0.33, 0, 0, //
            0.33, 0.33, 0.33, 0, 0, //
            0.33, 0.33, 0.33, 0, 0, //
            0, 0, 0, 1, 0,
          ]),
          child: picture,
        ),
      );
    }
    final phase = item.id * 0.37;
    return AnimatedBuilder(
      animation: clock,
      child: picture,
      builder: (context, child) {
        final t = (clock.value + phase) % 1.0 * 2 * math.pi;
        return Transform.translate(
          offset: Offset(0, -1.5 - 1.5 * math.sin(t)), // 위아래로 0~3px
          child: Transform.rotate(angle: 0.07 * math.sin(t * 2), alignment: const Alignment(0, 0.8), child: child),
        );
      },
    );
  }
}
