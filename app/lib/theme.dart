import 'package:flutter/material.dart';

/// 디자인 토큰(docs/design.md). 이 값 몇 개만 바꾸면 브랜드 색이 통째로 바뀝니다.
class AppColors {
  static const primary = Color(0xFFF26B1D); // 감귤 오렌지: 주요 버튼, 선택된 칩
  static const primaryDark = Color(0xFFD4560F); // 눌림
  static const aiEnd = Color(0xFFF5A623); // AI 딱지·버튼 그라데이션 끝 (웹 .ai-badge 와 같음)
  static const secondary = Color(0xFF0F766E); // 바다 틸: 태그, 링크
  static const ink = Color(0xFF1F2430); // 본문 글자
  static const muted = Color(0xFF6B7280); // 보조 글자
  static const line = Color(0xFFE7E2DA); // 테두리
  static const sand = Color(0xFFFAF7F2); // 페이지 바탕
  static const surface = Color(0xFFFFFFFF); // 카드 바탕

  // 자전거 일주 난이도 색 (웹 bike/style.css 의 --easy · --mid · --hard 와 같음)
  static const easy = Color(0xFF3BB273); // 평지
  static const mid = Color(0xFFF2B01D); // 언덕
  static const hard = Color(0xFFE2483D); // 오르막
  static const kakao = Color(0xFFFEE500); // 카카오맵 버튼
  static const trip = Color(0xFF287DFA); // Trip.com 버튼

  // 로고 "귤 바퀴" (웹 bike/logo.svg 와 같은 값)
  static const logoPeel = Color(0xFFF39A2B); // 귤 껍질
  static const logoRim = Color(0xFFD9781A); // 귤 테두리
  static const logoPulp = Color(0xFFFFD08A); // 귤 속 조각(바큇살)
  static const logoLeaf = Color(0xFF4E8F3A); // 귤 잎
  static const logoInk = Color(0xFF1D2329); // 자전거 뼈대

  // 구간 바람 보기 (웹 style.css 의 --wind-* 와 같은 값)
  static const windNight = Color(0xFF0B1F3A); // 밤바다 바탕
  static const windDeep = Color(0xFF14315C);
  static const windGlow = Color(0xFF5FB0FF); // 고른 구간
  static const windIce = Color(0xFFCFE4FF); // 길·글자

  /// 전체 루트 지도의 날짜별 색 (웹 style.css --day-1 ~ --day-7). 8일째부터는 색상환을 황금각씩 돌림 (웹과 같음).
  static const _days = [
    Color(0xFFF47A20), Color(0xFF2F7CF6), Color(0xFF1D9E75), Color(0xFF8E5BD9),
    Color(0xFFE2483D), Color(0xFFD4A106), Color(0xFF0097A7),
  ];
  static Color day(int n) => n < _days.length
      ? _days[n]
      : HSLColor.fromAHSL(1, (n * 137.5 + 20) % 360, 0.62, 0.45).toColor();

  /// 하늘(서버 sky) → 지도 배경 그라데이션 위→아래 (웹 .sky-* 와 같은 색). 모르면 밤바다.
  static List<Color> windSky(String? sky) => switch (sky) {
        '맑음' => const [Color(0xFF2C6CB0), Color(0xFF4F8FD0), Color(0xFF86BBE6)],
        '구름' => const [Color(0xFF3D6797), Color(0xFF5F86B4), Color(0xFF8EABCD)],
        '흐림' => const [Color(0xFF34445C), Color(0xFF4F5F78), Color(0xFF74849B)],
        '비' => const [Color(0xFF0F1C2E), Color(0xFF1C2E47), Color(0xFF2C405B)],
        '눈' => const [Color(0xFF2C3D58), Color(0xFF53698B), Color(0xFF8A9FBD)],
        _ => const [windDeep, windNight, windNight],
      };

  /// 서버가 주는 난이도 이름(평지 · 언덕 · 오르막) → 색.
  static Color level(String level) => switch (level) {
        '오르막' => hard,
        '언덕' => mid,
        _ => easy,
      };
}

class AppRadius {
  static const double card = 16;
  static const double pill = 999;
}

ThemeData buildTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: AppColors.primary,
    brightness: Brightness.light,
  ).copyWith(
    primary: AppColors.primary,
    secondary: AppColors.secondary,
    surface: AppColors.surface,
    onSurface: AppColors.ink,
    outline: AppColors.line,
  );
  const pill = StadiumBorder();
  return ThemeData(
    useMaterial3: true,
    colorScheme: scheme,
    scaffoldBackgroundColor: AppColors.sand,
    // 글꼴은 앱에 함께 넣은 Pretendard 를 씁니다. (pubspec.yaml 의 fonts)
    fontFamily: 'Pretendard',
    // textTheme 은 따로 주지 않습니다. (기본 글자색은 위 colorScheme 의 onSurface 에서 옵니다)
    // Typography.xxx 를 넣으면 그 안의 Roboto 글꼴이 fontFamily 를 덮어써 한글 너비가 틀어집니다.
    appBarTheme: const AppBarTheme(
      backgroundColor: AppColors.sand,
      foregroundColor: AppColors.ink,
      elevation: 0,
      scrolledUnderElevation: 0,
    ),
    cardTheme: CardThemeData(
      color: AppColors.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(AppRadius.card),
        side: const BorderSide(color: AppColors.line),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: ButtonStyle(
        shape: const WidgetStatePropertyAll(pill),
        backgroundColor: WidgetStateProperty.resolveWith(
          (s) => s.contains(WidgetState.pressed) ? AppColors.primaryDark : AppColors.primary,
        ),
        foregroundColor: const WidgetStatePropertyAll(Colors.white),
        padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 20, vertical: 14)),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: ButtonStyle(
        shape: const WidgetStatePropertyAll(pill),
        side: const WidgetStatePropertyAll(BorderSide(color: AppColors.line)),
        foregroundColor: const WidgetStatePropertyAll(AppColors.ink),
        padding: const WidgetStatePropertyAll(EdgeInsets.symmetric(horizontal: 20, vertical: 14)),
      ),
    ),
    chipTheme: ChipThemeData(
      shape: const StadiumBorder(side: BorderSide(color: AppColors.line)),
      backgroundColor: AppColors.surface,
      selectedColor: AppColors.primary,
      // 칩 글자 스타일에는 글꼴과 크기를 꼭 함께 적습니다.
      // 색만 적으면 칩이 기본 글꼴로 너비를 재서, 웹 실행에서 한글이 잘려 보입니다.
      labelStyle: const TextStyle(fontFamily: 'Pretendard', fontSize: 14, color: AppColors.ink),
      secondaryLabelStyle: const TextStyle(fontFamily: 'Pretendard', fontSize: 14, color: Colors.white),
      checkmarkColor: Colors.white,
      showCheckmark: false,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: AppColors.surface,
      contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        borderSide: const BorderSide(color: AppColors.line),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        borderSide: const BorderSide(color: AppColors.line),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(AppRadius.pill),
        borderSide: const BorderSide(color: AppColors.primary, width: 2),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: AppColors.surface,
      indicatorColor: AppColors.primary.withValues(alpha: 0.15),
    ),
  );
}
