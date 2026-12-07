import 'package:flutter/material.dart';

import '../bike_format.dart';
import '../models/bike.dart';
import '../theme.dart';
import 'ai_bits.dart';
import 'links.dart';

/// 쉬어 가기 좋은 곳 카드. [big] 이면 "이번 랜드마크" 로 사진을 크게.
/// [aiReason] 이 있으면 AI 가 쓴 들를 이유를 이름 아래에 보여 줍니다.
class BikeSpotCard extends StatelessWidget {
  const BikeSpotCard({super.key, required this.spot, required this.segmentName, this.big = false, this.aiReason});
  final BikeSpot spot;
  final String segmentName;
  final bool big;
  final String? aiReason;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Stack(
            children: [
              NetPhoto(url: spot.imageUrl, height: big ? 200 : 150),
              Positioned(left: 10, top: 10, child: _Tag(spot.kind, AppColors.secondary)),
              if (big) const Positioned(right: 10, top: 10, child: _Tag('🎲 이번 랜드마크', AppColors.primary)),
            ],
          ),
          // 사진 출처는 사진 아래에 반드시 보여 줍니다(docs/api.md). 원본 주소가 있으면 누르면 열립니다.
          if (spot.imageCredit != null && spot.imageCredit!.isNotEmpty)
            InkWell(
              onTap: spot.imageSourceUrl == null ? null : () => openLink(context, spot.imageSourceUrl!),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 6, 12, 0),
                child: Text(
                  '사진: ${spot.imageCredit}',
                  style: const TextStyle(fontSize: 11, color: AppColors.muted, decoration: TextDecoration.underline),
                ),
              ),
            ),
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(segmentName, style: const TextStyle(fontSize: 12, color: AppColors.primary, fontWeight: FontWeight.w700)),
                const SizedBox(height: 2),
                Text(spot.name, style: TextStyle(fontSize: big ? 20 : 17, fontWeight: FontWeight.w700)),
                if (aiReason != null && aiReason!.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(color: const Color(0xFFFFF1E4), borderRadius: BorderRadius.circular(10)),
                    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      const AiBadge(size: 20),
                      const SizedBox(width: 8),
                      Expanded(child: Text(aiReason!, style: const TextStyle(fontWeight: FontWeight.w600, height: 1.45))),
                    ]),
                  ),
                ],
                const SizedBox(height: 6),
                Text(spot.description, style: const TextStyle(height: 1.5)),
                if (spot.riderTip.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(color: AppColors.sand, borderRadius: BorderRadius.circular(10)),
                    child: Text('💬 ${spot.riderTip}', style: const TextStyle(fontSize: 13, height: 1.5)),
                  ),
                ],
                const SizedBox(height: 8),
                Wrap(
                  spacing: 12,
                  children: [
                    Text('⏱ 쉬어 가기 약 ${spot.stayMin}분', style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                    Text('📍 ${spot.detour}', style: const TextStyle(fontSize: 13, color: AppColors.muted)),
                  ],
                ),
                if (spot.lat != null && spot.lng != null) ...[
                  const SizedBox(height: 10),
                  LinkButton(label: '지도에서 보기', url: kakaoPlaceUrl(spot)),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// 사진. 없거나 불러오기에 실패하면 바다색 대체 그림을 보여 줍니다.
/// 인터넷 사진 한 장. 없거나 못 불러오면 자전거 그림 바탕으로 대신합니다. (쉼터·숙소 카드가 함께 씀)
class NetPhoto extends StatelessWidget {
  const NetPhoto({super.key, required this.url, required this.height});
  final String? url;
  final double height;

  @override
  Widget build(BuildContext context) {
    final fallback = Container(
      height: height,
      width: double.infinity,
      decoration: const BoxDecoration(
        gradient: LinearGradient(colors: [Color(0xFFCCEFEA), Color(0xFF7CC8BF)]),
      ),
      child: Icon(Icons.directions_bike, size: 40, color: AppColors.ink.withValues(alpha: 0.35)),
    );
    if (url == null || url!.isEmpty) return fallback;
    return SizedBox(
      height: height,
      width: double.infinity,
      child: Image.network(
        url!,
        fit: BoxFit.cover,
        // 크롬에서 다른 사이트 사진이 막히면(CORS) <img> 로 대신 보여 줍니다.
        webHtmlElementStrategy: WebHtmlElementStrategy.fallback,
        loadingBuilder: (context, child, progress) => progress == null ? child : fallback,
        errorBuilder: (context, error, stack) => fallback,
      ),
    );
  }
}

class _Tag extends StatelessWidget {
  const _Tag(this.text, this.color);
  final String text;
  final Color color;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(AppRadius.pill)),
        child: Text(text, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
      );
}
