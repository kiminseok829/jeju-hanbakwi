import 'package:flutter/material.dart';

import 'api/api_client.dart';
import 'app_scope.dart';
import 'brand.dart';
import 'controllers/bike_controller.dart';
import 'controllers/packing_controller.dart';
import 'screens/home_shell.dart';
import 'theme.dart';

/// 앱의 뿌리. api 를 밖에서 받으므로 테스트에서 가짜 서버를 넣을 수 있습니다.
class BikeApp extends StatefulWidget {
  const BikeApp({super.key, required this.api});
  final ApiClient api;

  @override
  State<BikeApp> createState() => _BikeAppState();
}

class _BikeAppState extends State<BikeApp> {
  late final ShellController _shell = ShellController();
  late final PackingController _packing = PackingController();
  late final BikeController _bike = BikeController(api: widget.api)..load();

  @override
  void dispose() {
    _bike.dispose();
    _packing.dispose();
    _shell.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AppScope(
      bike: _bike,
      packing: _packing,
      shell: _shell,
      child: MaterialApp(
        title: Brand.name,
        debugShowCheckedModeBanner: false,
        theme: buildTheme(),
        home: const HomeShell(),
      ),
    );
  }
}
