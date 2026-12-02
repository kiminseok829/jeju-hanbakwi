import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../theme.dart';
import 'course_screen.dart';
import 'home_screen.dart';
import 'packing_screen.dart';
import 'spots_screen.dart';
import 'stay_screen.dart';

/// 탭 5개를 담는 틀. 웹 머리글 메뉴(준비물 · 코스·경사 · 쉼터 · 숙소)에 "홈" 을 더했습니다.
/// 좁은 화면은 하단 탭, 넓은 화면(크롬 등)은 왼쪽 메뉴. 순서는 app_scope.dart 의 Tabs 와 같아야 합니다.
class HomeShell extends StatelessWidget {
  const HomeShell({super.key});

  static const _tabs = [
    (icon: Icons.home_outlined, selected: Icons.home, label: '홈'),
    (icon: Icons.backpack_outlined, selected: Icons.backpack, label: '준비물'),
    (icon: Icons.terrain_outlined, selected: Icons.terrain, label: '코스·경사'),
    (icon: Icons.photo_camera_outlined, selected: Icons.photo_camera, label: '쉼터'),
    (icon: Icons.hotel_outlined, selected: Icons.hotel, label: '숙소'),
  ];

  @override
  Widget build(BuildContext context) {
    final shell = AppScope.of(context).shell;
    return ListenableBuilder(
      listenable: shell,
      builder: (context, _) {
        // IndexedStack: 탭을 바꿔도 각 화면이 상태(스크롤 위치, 고른 태그)를 유지합니다.
        final body = IndexedStack(
          index: shell.tab,
          children: const [HomeScreen(), PackingScreen(), CourseScreen(), SpotsScreen(), StayScreen()],
        );
        final wide = MediaQuery.sizeOf(context).width >= 768;
        if (wide) {
          return Scaffold(
            body: Row(
              children: [
                NavigationRail(
                  selectedIndex: shell.tab,
                  onDestinationSelected: shell.goTab,
                  labelType: NavigationRailLabelType.all,
                  backgroundColor: AppColors.surface,
                  leading: const Padding(
                    padding: EdgeInsets.symmetric(vertical: 16),
                    child: Text('🚲\n${Brand.name}',
                        textAlign: TextAlign.center,
                        style: TextStyle(fontWeight: FontWeight.w800, color: AppColors.primary)),
                  ),
                  destinations: [
                    for (final t in _tabs)
                      NavigationRailDestination(icon: Icon(t.icon), selectedIcon: Icon(t.selected), label: Text(t.label)),
                  ],
                ),
                const VerticalDivider(width: 1, color: AppColors.line),
                Expanded(child: body),
              ],
            ),
          );
        }
        return Scaffold(
          body: body,
          bottomNavigationBar: NavigationBar(
            selectedIndex: shell.tab,
            onDestinationSelected: shell.goTab,
            destinations: [
              for (final t in _tabs) NavigationDestination(icon: Icon(t.icon), selectedIcon: Icon(t.selected), label: t.label),
            ],
          ),
        );
      },
    );
  }
}
