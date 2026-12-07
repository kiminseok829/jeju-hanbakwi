import 'dart:typed_data';

import 'package:share_plus/share_plus.dart';

/// 앱에서 만든 파일(이미지·PDF·GPX)을 폰 밖으로 내보내는 곳.
/// 안드로이드는 앱이 다운로드 폴더에 마음대로 쓰지 못하게 해서, 폰 공유창("파일에 저장" · 드라이브 · 자전거 앱)으로 넘깁니다.
/// 테스트에서는 가짜로 바꿔 끼웁니다.
abstract class FileSharer {
  /// 돌려주는 값: 공유창을 띄웠는지 (못 띄우면 false — 화면이 안내 글을 보여 줌)
  Future<bool> share(Uint8List bytes, String name, String mime);
}

class PhoneSharer implements FileSharer {
  const PhoneSharer();

  @override
  Future<bool> share(Uint8List bytes, String name, String mime) async {
    try {
      final r = await SharePlus.instance.share(ShareParams(
        files: [XFile.fromData(bytes, mimeType: mime, name: name)],
        fileNameOverrides: [name],
      ));
      return r.status != ShareResultStatus.unavailable;
    } catch (_) {
      return false;
    }
  }
}
