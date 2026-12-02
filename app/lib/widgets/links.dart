import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

/// 안드로이드·아이폰 앱으로 실행 중인지. (크롬에서 연 앱이나 컴퓨터 앱이면 false)
bool get isPhoneApp =>
    !kIsWeb && (defaultTargetPlatform == TargetPlatform.android || defaultTargetPlatform == TargetPlatform.iOS);

/// 바깥 주소(카카오맵 · Trip.com 등)를 엽니다.
/// [fallback] 이 있으면 먼저 [url](예: 카카오맵 앱)을 열어 보고, 안 열리면 [fallback](웹)을 엽니다.
/// 둘 다 안 열리면 앱이 죽지 않고 아래에 안내만 띄웁니다.
Future<void> openLink(BuildContext context, String url, {String? fallback}) async {
  final messenger = ScaffoldMessenger.of(context);
  for (final u in [url, ?fallback]) {
    try {
      if (await launchUrl(Uri.parse(u), mode: LaunchMode.externalApplication)) return;
    } catch (_) {
      // 앱이 없거나 주소를 열 수 없는 경우 → 다음 주소로
    }
  }
  messenger.showSnackBar(const SnackBar(content: Text('주소를 열 수 없어요.')));
}

/// 글자 버튼 모양의 바깥 링크.
class LinkButton extends StatelessWidget {
  const LinkButton({super.key, required this.label, required this.url, this.fallback, this.color, this.textColor});
  final String label;
  final String url;
  final String? fallback;
  final Color? color;
  final Color? textColor;

  @override
  Widget build(BuildContext context) {
    void onTap() => openLink(context, url, fallback: fallback);
    if (color == null) return OutlinedButton(onPressed: onTap, child: Text(label));
    return FilledButton(
      style: FilledButton.styleFrom(backgroundColor: color, foregroundColor: textColor ?? Colors.white),
      onPressed: onTap,
      child: Text(label),
    );
  }
}
