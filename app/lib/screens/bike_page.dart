import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../scroll_spy.dart';
import '../sections/course_section.dart';
import '../sections/home_section.dart';
import '../sections/packing_section.dart';
import '../sections/spots_section.dart';
import '../sections/stay_section.dart';
import '../theme.dart';
import '../widgets/bike_data_view.dart';
import '../widgets/bookmark.dart';
import '../widgets/state_views.dart';

/// 앱의 한 장짜리 화면. 홈 → 준비물 → 코스·경사 → 쉼터 → 숙소를 한 권의 책처럼 위에서 아래로 이어 붙였습니다.
/// - 손으로 넘기면 끝까지 다 읽을 수 있고, 지금 읽는 구역의 책갈피가 아래에서 올라옵니다.
/// - 아래 책갈피를 누르면 그 구역으로 넘어갑니다.
class BikePage extends StatefulWidget {
  const BikePage({super.key});

  @override
  State<BikePage> createState() => _BikePageState();
}

class _BikePageState extends State<BikePage> {
  final _scroll = ScrollController();
  final _keys = List.generate(bookmarks.length, (_) => GlobalKey());
  ShellController? _shell;
  int _seenJump = 0;

  /// 책갈피를 눌러 넘어가는 동안은 "지금 읽는 구역" 을 다시 계산하지 않습니다.
  /// (넘어가는 길에 지나치는 구역의 책갈피가 깜빡이며 올라오지 않게)
  bool _jumping = false;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(_onScroll);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final shell = AppScope.of(context).shell;
    if (_shell != shell) {
      _shell?.removeListener(_onShell);
      _shell = shell..addListener(_onShell);
      _seenJump = shell.jumpCount;
    }
  }

  @override
  void dispose() {
    _shell?.removeListener(_onShell);
    _scroll.dispose();
    super.dispose();
  }

  /// 책갈피(또는 "쉬어 갈 곳 보기" 같은 버튼)가 새로 눌렸으면 그 구역으로 넘깁니다.
  void _onShell() {
    final shell = _shell!;
    if (shell.jumpCount == _seenJump) return;
    _seenJump = shell.jumpCount;
    _jumpTo(shell.jumpTarget);
  }

  /// 구역 맨 위가 화면 맨 위에 오는 스크롤 위치. 아직 그려지지 않았으면 null.
  double? _topOf(int i) {
    final box = _keys[i].currentContext?.findRenderObject();
    if (box == null || !box.attached) return null;
    return RenderAbstractViewport.of(box).getOffsetToReveal(box, 0).offset;
  }

  Future<void> _jumpTo(int i) async {
    final top = _topOf(i);
    if (top == null || !_scroll.hasClients) return;
    final pos = _scroll.position;
    _jumping = true;
    try {
      await _scroll.animateTo(
        top.clamp(pos.minScrollExtent, pos.maxScrollExtent),
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeInOutCubic,
      );
    } finally {
      _jumping = false;
    }
  }

  void _onScroll() {
    if (_jumping || !_scroll.hasClients) return;
    final pos = _scroll.position;
    _shell?.reading(currentSection(
      [for (var i = 0; i < _keys.length; i++) _topOf(i)],
      offset: pos.pixels,
      viewport: pos.viewportDimension,
      maxExtent: pos.maxScrollExtent,
    ));
  }

  @override
  Widget build(BuildContext context) {
    final shell = AppScope.of(context).shell;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: BikeDataView(
          builder: (context, bike) => SingleChildScrollView(
            controller: _scroll,
            padding: const EdgeInsets.only(bottom: 24),
            child: CenteredBody(maxWidth: 860, child: _book(bike)),
          ),
        ),
      ),
      // 책갈피 막대만 다시 그립니다. (위의 긴 내용은 책갈피가 바뀔 때마다 다시 그리지 않음)
      bottomNavigationBar: ListenableBuilder(
        listenable: shell,
        builder: (context, _) => BookmarkBar(selected: shell.section, onTap: shell.goTo),
      ),
    );
  }

  /// 구역 다섯 개를 차례로. 구역마다 맨 위에 책갈피 표지(02 · 준비물 …)를 붙입니다.
  Widget _book(BikeController bike) {
    Widget chapter(int i, Widget body) => Column(
          key: _keys[i],
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [if (i > 0) BookmarkTag(index: i), body],
        );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        chapter(Sections.home, HomeSection(bike: bike)),
        chapter(Sections.packing, PackingSection(bike: bike)),
        chapter(Sections.course, CourseSection(bike: bike)),
        chapter(Sections.spots, SpotsSection(bike: bike)),
        chapter(Sections.stay, StaySection(bike: bike)),
        const Padding(
          padding: EdgeInsets.fromLTRB(16, 24, 16, 0),
          child: Text('— 끝 · 즐거운 일주 되세요 🚲 —',
              textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted, fontWeight: FontWeight.w700)),
        ),
        const Padding(
          padding: EdgeInsets.fromLTRB(16, 8, 16, 0),
          child: Text(Brand.footer, textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted, fontSize: 12)),
        ),
      ],
    );
  }
}
