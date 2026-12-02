import 'package:flutter/material.dart';

import '../bike_format.dart';
import '../brand.dart';
import '../theme.dart';
import '../widgets/bike_data_view.dart';
import '../widgets/links.dart';
import '../widgets/section.dart';
import '../widgets/state_views.dart';

/// 인증센터 근처에서 묵기. 해시태그를 고르면 맞는 인증센터만, Trip.com · 카카오맵으로 숙소를 찾습니다.
class StayScreen extends StatefulWidget {
  const StayScreen({super.key});

  @override
  State<StayScreen> createState() => _StayScreenState();
}

class _StayScreenState extends State<StayScreen> {
  String _tag = '전체';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: BikeDataView(
          builder: (context, bike) {
            final list = filterStays(bike.checkpoints, _tag);
            return CenteredBody(
              maxWidth: 760,
              child: ListView(
                padding: const EdgeInsets.only(bottom: 24),
                children: [
                  const SectionHead(title: Brand.stayTitle, note: Brand.stayBody),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        for (final t in stayTags(bike.checkpoints))
                          ChoiceChip(label: Text('#$t'), selected: _tag == t, onSelected: (_) => setState(() => _tag = t)),
                      ],
                    ),
                  ),
                  const SourceNote(Brand.stayAsk),
                  if (list.isEmpty)
                    const EmptyView(message: '조건에 맞는 곳이 없어요. 다른 것을 골라 보세요.', icon: Icons.hotel_outlined),
                  for (final (i, c) in list)
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                      child: Card(
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(stayDayText(bike.segments, i),
                                  style: const TextStyle(fontSize: 12, color: AppColors.primary, fontWeight: FontWeight.w700)),
                              const SizedBox(height: 2),
                              Text('${c.name} 인증센터', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
                              const SizedBox(height: 6),
                              Wrap(
                                spacing: 6,
                                runSpacing: 4,
                                children: [
                                  for (final t in c.tags)
                                    Text('#$t', style: const TextStyle(color: AppColors.secondary, fontSize: 13)),
                                ],
                              ),
                              const SizedBox(height: 6),
                              Text(c.stayNote, style: const TextStyle(height: 1.5)),
                              const SizedBox(height: 10),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: [
                                  LinkButton(label: 'Trip.com', url: tripComUrl(c), color: AppColors.trip),
                                  LinkButton(label: '지도', url: kakaoStayUrl(c)),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}
