import 'package:flutter/material.dart';

import '../theme.dart';

// 책갈피 감성: 한 권의 책처럼 위에서 아래로 이어 읽고, 아래 막대의 책갈피로 원하는 장을 펼칩니다.
// 고른 책갈피는 위에서 리본이 내려오고, 구역마다 같은 리본 표지가 붙어 "지금 몇 장인지" 알려 줍니다.

/// 책갈피 다섯 개. 순서는 app_scope.dart 의 Sections 와 같습니다.
const bookmarks = [
  (icon: Icons.home_rounded, label: '홈'),
  (icon: Icons.backpack_rounded, label: '준비물'),
  (icon: Icons.terrain_rounded, label: '코스·경사'),
  (icon: Icons.photo_camera_rounded, label: '쉼터'),
  (icon: Icons.hotel_rounded, label: '숙소'),
];

/// 아래쪽 끝이 V 자로 파인 리본 모양.
class _RibbonClipper extends CustomClipper<Path> {
  const _RibbonClipper();

  @override
  Path getClip(Size size) {
    final notch = size.height < 12 ? size.height * 0.3 : 8.0;
    return Path()
      ..moveTo(0, 0)
      ..lineTo(size.width, 0)
      ..lineTo(size.width, size.height)
      ..lineTo(size.width / 2, size.height - notch)
      ..lineTo(0, size.height)
      ..close();
  }

  @override
  bool shouldReclip(_RibbonClipper oldClipper) => false;
}

/// 리본 하나. [height] 가 바뀌면 부드럽게 내려오거나 올라갑니다.
class Ribbon extends StatelessWidget {
  const Ribbon({super.key, required this.width, required this.height, this.color = AppColors.primary, this.child});
  final double width;
  final double height;
  final Color color;
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    return ClipPath(
      clipper: const _RibbonClipper(),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 260),
        curve: Curves.easeOutBack,
        width: width,
        height: height,
        color: color,
        alignment: Alignment.topCenter,
        child: child,
      ),
    );
  }
}

/// 아래 책갈피 막대. 고른 칸은 리본이 위에서 내려오고, 나머지는 회색 아이콘만.
class BookmarkBar extends StatelessWidget {
  const BookmarkBar({super.key, required this.selected, required this.onTap});
  final int selected;
  final ValueChanged<int> onTap;

  static const double height = 68;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      elevation: 8,
      shadowColor: Colors.black26,
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: height,
          // stretch: 칸마다 막대 높이를 다 채웁니다. 안 그러면 리본이 접힌 칸은 높이가 0이 되어 누를 자리가 없어집니다.
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              for (var i = 0; i < bookmarks.length; i++)
                Expanded(child: _BookmarkItem(index: i, on: i == selected, onTap: () => onTap(i))),
            ],
          ),
        ),
      ),
    );
  }
}

class _BookmarkItem extends StatelessWidget {
  const _BookmarkItem({required this.index, required this.on, required this.onTap});
  final int index;
  final bool on;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final b = bookmarks[index];
    return Semantics(
      button: true,
      selected: on,
      label: '${b.label} 책갈피',
      excludeSemantics: true,
      child: InkWell(
        onTap: onTap,
        child: Stack(
          alignment: Alignment.topCenter,
          children: [
            Ribbon(width: 40, height: on ? 44 : 0),
            Positioned(
              top: 10,
              child: Icon(b.icon, size: 22, color: on ? Colors.white : AppColors.muted),
            ),
            Positioned(
              bottom: 6,
              child: Text(
                b.label,
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: on ? FontWeight.w700 : FontWeight.w400,
                  color: on ? AppColors.primary : AppColors.muted,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// 구역 맨 위의 리본 표지: "02 · 준비물". 아래 책갈피와 같은 모양이라 어느 장인지 이어서 느껴집니다.
class BookmarkTag extends StatelessWidget {
  const BookmarkTag({super.key, required this.index});
  final int index;

  @override
  Widget build(BuildContext context) {
    final b = bookmarks[index];
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 32, 16, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // 장이 바뀌는 곳: 책의 쪽 경계처럼 옅은 선
          const Divider(height: 1, color: AppColors.line),
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Ribbon(
                width: 28,
                height: 36,
                child: Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Icon(b.icon, size: 16, color: Colors.white),
                ),
              ),
              const SizedBox(width: 8),
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(
                  '${(index + 1).toString().padLeft(2, '0')} · ${b.label}',
                  style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: AppColors.primary),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
