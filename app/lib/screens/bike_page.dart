import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../brand.dart';
import '../controllers/bike_controller.dart';
import '../sections/course_section.dart';
import '../sections/home_section.dart';
import '../sections/packing_section.dart';
import '../sections/spots_section.dart';
import '../sections/stay_section.dart';
import '../theme.dart';
import '../widgets/ai_ask_sheet.dart';
import '../widgets/ai_bits.dart';
import '../widgets/bike_data_view.dart';
import '../widgets/bookmark.dart';
import '../widgets/quick_menu.dart';
import '../widgets/state_views.dart';

/// 앱의 첫 화면: 다섯 장짜리 책.
/// - 장마다 위아래로 끝까지 읽고, 옆으로 밀면(또는 장 끝의 "다음 장" 을 누르면) 다음 장이 펼쳐집니다.
/// - 아래 책갈피를 누르면 그 장으로 넘어가고, 지금 펼친 장의 책갈피에 리본이 내려옵니다.
/// - 오른쪽 아래 AI 버튼은 어느 장에서나 떠 있습니다.
///
/// 왜 한 장으로 길게 잇지 않았나: 준비물(20가지)처럼 긴 장이 있어 다음 내용까지 너무 멀고,
/// 장 표지·바로가기·책갈피가 겹쳐 복잡해 보였습니다 (2026-12-02). 장을 나누되 손으로 넘길 수 있게 했습니다.
class BikePage extends StatefulWidget {
  const BikePage({super.key});

  @override
  State<BikePage> createState() => _BikePageState();
}

class _BikePageState extends State<BikePage> {
  final _pages = PageController();
  ShellController? _shell;
  int _seenJump = 0;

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
    _pages.dispose();
    super.dispose();
  }

  /// 책갈피(또는 "쉬어 갈 곳 보기"·AI 답의 "보기") 가 새로 눌렸으면 그 장으로 넘깁니다.
  void _onShell() {
    final shell = _shell!;
    if (shell.jumpCount == _seenJump || !_pages.hasClients) return;
    _seenJump = shell.jumpCount;
    final from = _pages.page?.round() ?? 0;
    // 멀리 떨어진 장은 사이의 장을 모두 지나가며 넘기면 어지러워서 바로 펼칩니다.
    if ((shell.jumpTarget - from).abs() > 1) {
      _pages.jumpToPage(shell.jumpTarget);
    } else {
      _pages.animateToPage(shell.jumpTarget, duration: const Duration(milliseconds: 350), curve: Curves.easeOutCubic);
    }
  }

  @override
  Widget build(BuildContext context) {
    final shell = AppScope.of(context).shell;
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Stack(
          children: [
            BikeDataView(
              builder: (context, bike) => PageView(
                controller: _pages,
                onPageChanged: shell.reading,
                children: [
                  for (var i = 0; i < bookmarks.length; i++) _Chapter(index: i, child: _section(i, bike)),
                ],
              ),
            ),
            // 웹과 같은 오른쪽 위 "＋ QUICK MENU" (2026-12-07 — 앱도 웹과 같은 모양으로)
            Positioned(top: 8, right: 16, child: QuickMenu(onGo: shell.goTo, onTop: shell.scrollTop)),
          ],
        ),
      ),
      floatingActionButton: AiFab(onPressed: () => showAskSheet(context)),
      // 책갈피 막대만 다시 그립니다. (장의 긴 내용은 책갈피가 바뀔 때마다 다시 그리지 않음)
      bottomNavigationBar: ListenableBuilder(
        listenable: shell,
        builder: (context, _) => BookmarkBar(selected: shell.section, onTap: shell.goTo),
      ),
    );
  }

  Widget _section(int i, BikeController bike) => switch (i) {
        Sections.home => HomeSection(bike: bike),
        Sections.packing => PackingSection(bike: bike),
        Sections.course => CourseSection(bike: bike),
        Sections.spots => SpotsSection(bike: bike),
        _ => StaySection(bike: bike),
      };
}

/// 한 장: 위아래로 끝까지 읽고, 맨 끝에 "다음 장" 카드. 다른 장에 다녀와도 읽던 자리가 남게 합니다(keep alive).
class _Chapter extends StatefulWidget {
  const _Chapter({required this.index, required this.child});
  final int index;
  final Widget child;

  @override
  State<_Chapter> createState() => _ChapterState();
}

class _ChapterState extends State<_Chapter> with AutomaticKeepAliveClientMixin {
  @override
  bool get wantKeepAlive => true;

  final _scroll = ScrollController();
  ShellController? _shell;
  int _seenTop = 0;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final shell = AppScope.of(context).shell;
    if (_shell != shell) {
      _shell?.removeListener(_onShell);
      _shell = shell..addListener(_onShell);
      _seenTop = shell.topCount;
    }
  }

  @override
  void dispose() {
    _shell?.removeListener(_onShell);
    _scroll.dispose();
    super.dispose();
  }

  /// 퀵메뉴 "맨 위로" 는 지금 펼친 장만 올립니다.
  void _onShell() {
    final shell = _shell!;
    if (shell.topCount == _seenTop) return;
    _seenTop = shell.topCount;
    if (shell.section == widget.index && _scroll.hasClients) {
      _scroll.animateTo(0, duration: const Duration(milliseconds: 300), curve: Curves.easeOutCubic);
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final last = widget.index == bookmarks.length - 1;
    return SingleChildScrollView(
      controller: _scroll,
      // 아래 여백: 떠 있는 AI 버튼에 마지막 내용이 가리지 않게
      padding: const EdgeInsets.only(bottom: 88),
      child: CenteredBody(
        maxWidth: 860,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            widget.child,
            if (last) const _TheEnd() else _NextChapter(next: widget.index + 1),
          ],
        ),
      ),
    );
  }
}

/// 장 끝의 "다음 장" 카드: 끝까지 읽은 사람에게 이어서 볼 곳을 알려 줍니다. (옆으로 밀어도 넘어감)
class _NextChapter extends StatelessWidget {
  const _NextChapter({required this.next});
  final int next;

  @override
  Widget build(BuildContext context) {
    final b = bookmarks[next];
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 28, 16, 0),
      child: Card(
        child: InkWell(
          onTap: () => AppScope.of(context).shell.goTo(next),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 12, 14),
            child: Row(
              children: [
                Ribbon(width: 28, height: 36, child: Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Icon(b.icon, size: 16, color: Colors.white),
                )),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('다음 장', style: TextStyle(color: AppColors.muted, fontSize: 12)),
                      Text(b.label, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                    ],
                  ),
                ),
                const Text('옆으로 넘기기', style: TextStyle(color: AppColors.muted, fontSize: 12)),
                const Icon(Icons.chevron_right, color: AppColors.primary),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _TheEnd extends StatelessWidget {
  const _TheEnd();

  @override
  Widget build(BuildContext context) {
    return const Padding(
      padding: EdgeInsets.fromLTRB(16, 28, 16, 0),
      child: Column(
        children: [
          Text('— 끝 · 즐거운 일주 되세요 🚲 —', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted, fontWeight: FontWeight.w700)),
          SizedBox(height: 8),
          Text(Brand.footer, textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted, fontSize: 12)),
        ],
      ),
    );
  }
}
