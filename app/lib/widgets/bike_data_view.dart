import 'package:flutter/material.dart';

import '../app_scope.dart';
import '../controllers/bike_controller.dart';
import 'state_views.dart';

/// 자전거 자료를 기다렸다가 그립니다. 불러오는 중 · 오류(다시 시도) 상태를 모든 탭이 똑같이 보여 줍니다.
class BikeDataView extends StatelessWidget {
  const BikeDataView({super.key, required this.builder});
  final Widget Function(BuildContext context, BikeController bike) builder;

  @override
  Widget build(BuildContext context) {
    final bike = AppScope.of(context).bike;
    return ListenableBuilder(
      listenable: bike,
      builder: (context, _) {
        if (bike.error != null) return ErrorView(message: bike.error!, onRetry: bike.load);
        if (!bike.loaded) return const LoadingView(message: '자전거 일주 자료를 불러오는 중…');
        return builder(context, bike);
      },
    );
  }
}
