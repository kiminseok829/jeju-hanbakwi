-- seed_bike.sql — 자전거 일주 데이터 (003_bike.sql 다음에 실행, 여러 번 실행해도 안전)
-- bike/data.js · bike/spots.js 와 같은 내용입니다. 화면 자료를 고치면 이 파일도 다시 만듭니다.
-- 쉬어 가기 좋은 곳 20곳은 샘플 데이터입니다(공공데이터에 알맞은 자료가 없어 만든 것).

begin;

-- 인증센터 10곳
insert into public.bike_checkpoints (id, name, area, lat, lng, kakao_x, kakao_y, tags, stay_note) values
  (1, '용두암', '용두암', 33.51524163, 126.51107939, 386440, 6255, '{"호텔","맛집","저렴함"}'::text[], '출발·도착점. 공항과 가깝고 시내라 숙소와 식당이 가장 많아요.'),
  (2, '다락쉼터', '애월', 33.46942267, 126.34005667, 346636, -6230, '{"게스트하우스","카페 많음","바다 앞"}'::text[], '애월 해안도로. 첫날 가볍게 달리고 노을을 보기 좋아요.'),
  (3, '해거름마을공원', '판포', 33.36981161, 126.20646091, 315378, -33634, '{"게스트하우스","조용함","바다 앞"}'::text[], '협재·판포 근처. 조용한 바닷가 마을 숙소가 많아요.'),
  (4, '송악산', '송악산', 33.2066773, 126.28947806, 334385, -79008, '{"저렴함","맛집"}'::text[], '가장 힘든 송악산 → 법환바당 구간 전날 묵기 좋아요. 모슬포항 식당가가 가까워요.'),
  (5, '법환바당', '법환', 33.2358809, 126.51506047, 387004, -71211, '{"호텔","바다 앞"}'::text[], '오르막을 넘은 뒤 쉬는 곳. 중문·서귀포 호텔이 가까워요.'),
  (6, '쇠소깍', '쇠소깍', 33.25227975, 126.62334506, 412252, -66768, '{"맛집","호텔"}'::text[], '서귀포 시내와 가까워 시장·식당이 많아요.'),
  (7, '표선해변', '표선', 33.32547038, 126.84077954, 462938, -46604, '{"바다 앞","조용함"}'::text[], '넓은 백사장 앞 조용한 마을.'),
  (8, '성산일출봉', '성산일출봉', 33.46864347, 126.92423946, 482394, -6927, '{"게스트하우스","바다 앞"}'::text[], '다음 날 아침 일출을 보고 출발할 수 있어요.'),
  (9, '김녕성세기해변', '김녕', 33.55685761, 126.75992188, 444265, 17592, '{"조용함","게스트하우스"}'::text[], '에메랄드빛 바다 앞 작은 마을.'),
  (10, '함덕서우봉해변', '함덕', 33.54415564, 126.67245627, 423948, 14125, '{"카페 많음","바다 앞","호텔"}'::text[], '마지막 밤을 바다 앞에서. 다음 날 22km만 달리면 완주.')
on conflict (id) do update set name = excluded.name, area = excluded.area, lat = excluded.lat, lng = excluded.lng,
  kakao_x = excluded.kakao_x, kakao_y = excluded.kakao_y, tags = excluded.tags, stay_note = excluded.stay_note;

-- 구간 10개 (구간 i = 인증센터 i → i+1, 마지막은 용두암으로)
insert into public.bike_segments (id, from_checkpoint, to_checkpoint, km, kakao_km, minutes, min_height, max_height, kcal, note, profile) values
  (1, 1, 2, 21, 20.8, 80, 0, 24, 481, '제주시를 빠져나가 이호테우·애월 해안도로로. 고도 24m 이하의 평지라 몸 풀기 좋은 첫 구간이에요.',
   '{20,20,6,4,15,24,14,6,6,9,17,7,4,5,4,1,7,6,6,8,9,7,12,13,12,16,15,13,12,9,6,12,10,11,4,4,6,15,15,15}'::integer[]),
  (2, 2, 3, 21, 19.1, 68, 0, 36, 407, '곽지·협재 해변을 지나는 해안길. 후반에 30m대 완만한 둔덕이 몇 번 나와요.',
   '{16,16,10,6,6,0,7,18,22,20,15,16,10,8,7,13,13,12,18,27,30,23,28,36,33,28,28,30,33,32,30,29,27,23,18,13,13,13,13,13}'::integer[]),
  (3, 3, 4, 35, 26.9, 91, 0, 35, 545, '서쪽 끝 해안을 돌아 대정으로. 높이는 35m 이하지만 서쪽 끝은 바람이 세서 체감은 더 힘들어요.',
   '{7,7,4,9,6,14,15,12,18,20,18,20,24,26,20,20,24,30,33,35,32,19,21,18,13,11,6,7,3,0,5,4,6,6,10,6,18,28,28,28}'::integer[]),
  (4, 4, 5, 30, 29.4, 118, 0, 165, 705, '일주에서 가장 높은 곳(165m)을 지나요. 초반부터 중간까지 거의 쉬지 않고 올라가니, 오르막 전에 꼭 먹고 마시세요. 내려서 끌어도 괜찮아요.',
   '{30,30,17,21,21,21,25,51,68,76,72,72,76,93,114,140,142,143,144,165,135,110,106,80,38,51,34,30,51,59,59,55,42,30,34,25,0,21,21,21}'::integer[]),
  (5, 5, 6, 14, 13.5, 58, 0, 89, 347, '짧지만 서귀포 시내를 지나며 89m까지 올라가요. 신호와 차가 많으니 천천히.',
   '{9,9,18,30,48,57,57,59,64,70,76,89,73,52,52,59,37,23,37,39,41,48,48,30,25,30,21,14,11,18,14,11,0,9,16,16,18,9,9,9}'::integer[]),
  (6, 6, 7, 28, 28.3, 99, 0, 47, 591, '앞쪽 절반에 40m대 언덕이 서너 번, 뒤쪽 절반은 해안 평지예요.',
   '{5,5,22,33,32,11,15,29,34,36,40,43,47,43,38,10,6,6,9,0,6,5,8,5,6,6,9,19,30,23,6,5,6,9,8,6,8,8,8,8}'::integer[]),
  (7, 7, 8, 22, 21.8, 73, 0, 22, 439, '넓은 해안길. 성산일출봉이 점점 가까워지는 걸 보며 달려요.',
   '{5,5,6,12,18,17,19,21,22,19,20,13,10,10,5,5,5,6,6,7,6,4,3,4,3,3,7,9,6,7,11,11,8,4,0,3,6,2,2,2}'::integer[]),
  (8, 8, 9, 29, 28.2, 92, 0, 12, 554, '고도 12m 이하, 일주에서 가장 평평한 구간. 다만 북동쪽 맞바람이 강한 날이 많아요.',
   '{1,1,1,2,1,1,1,1,3,6,8,4,2,3,6,5,7,5,5,7,3,4,7,7,3,6,5,5,3,6,3,7,3,5,6,5,5,12,9,9}'::integer[]),
  (9, 9, 10, 9, 10.6, 38, 2, 21, 228, '가장 짧은 구간. 에메랄드빛 바다를 보며 쉬엄쉬엄.',
   '{6,6,5,9,8,13,20,21,20,19,15,13,15,17,9,7,11,15,15,15,10,12,14,4,4,2,9,15,14,12,13,15,12,15,17,19,16,11,11,11}'::integer[]),
  (10, 10, 1, 25, 22.4, 84, 0, 75, 504, '조천·삼양을 지나 제주시로. 완주 직전에 75m까지 오르는 짧은 언덕이 있어요.',
   '{15,15,15,12,23,25,25,27,23,33,37,33,27,31,38,44,31,27,10,0,10,15,8,12,12,25,40,62,75,45,20,10,10,10,8,10,25,15,15,15}'::integer[])
on conflict (id) do update set from_checkpoint = excluded.from_checkpoint, to_checkpoint = excluded.to_checkpoint,
  km = excluded.km, kakao_km = excluded.kakao_km, minutes = excluded.minutes, min_height = excluded.min_height,
  max_height = excluded.max_height, kcal = excluded.kcal, note = excluded.note, profile = excluded.profile;

-- 쉬어 가기 좋은 곳 20곳 (샘플)
insert into public.bike_spots (id, segment_id, name, address, lat, lng, kind, detour, stay_min, description, rider_tip, image_url, image_credit, image_source_url, ord) values
  ('S032', 1, '용두암', '제주특별자치도 제주시 용담이동', 33.5161, 126.5119, '바위·절벽', '길가', 15,
   '용이 머리를 든 모양의 바위입니다. 공항에서 가까워 여행 첫날이나 마지막 날 잠깐 들르기 좋습니다.',
   '출발 인증센터 바로 앞이에요. 출발 사진을 남기고 바람 방향을 확인하세요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S032.jpg', 'Bohao Zhao · CC BY 3.0', 'https://commons.wikimedia.org/wiki/File:%EC%A0%9C%EC%A3%BC_%ED%95%B4%EC%95%88_Yongduam_Rock_-_panoramio.jpg', 1),
  ('S033', 1, '이호테우해수욕장', '제주특별자치도 제주시 이호일동', 33.498, 126.453, '해변', '길가', 20,
   '빨간색과 흰색 말 모양 등대로 알려진 해변입니다. 해 질 무렵 노을 사진을 찍으러 많이 찾습니다.',
   '말 모양 등대 앞이 첫 휴식 자리로 좋아요. 해 질 무렵 다시 지나간다면 노을이 멋져요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S033.jpg', 'Grapesurgeon · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Iho_Tewoo_Beach_05.jpg', 2),
  ('S046', 2, '곽지해수욕장', '제주특별자치도 제주시 애월읍', 33.451, 126.305, '해변', '길가', 20,
   '넓은 모래밭과 차가운 용천수 노천탕이 있는 해변입니다. 서쪽 해안도로 드라이브 중에 들르기 좋습니다.',
   '애월 해안도로를 지나 처음 만나는 넓은 해변. 물 보충하고 다리 풀기 좋아요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S046.jpg', 'Jeong seolah · CC0', 'https://commons.wikimedia.org/wiki/File:Gwakji_Beach_in_Jeju_Island,_2022.jpg', 3),
  ('S004', 2, '협재해수욕장', '제주특별자치도 제주시 한림읍', 33.394, 126.2397, '해변', '길가', 30,
   '에메랄드빛 얕은 바다와 흰 모래, 건너편 비양도 풍경으로 사랑받는 해변입니다. 물이 얕아 아이와 놀기에도 좋습니다.',
   '에메랄드빛 바다 앞에서 점심 먹고 가기 좋은 곳. 사람이 많아 자전거는 꼭 잠가 두세요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S004.jpg', 'Lcarrion88 · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Hyeopjae_Beach_Scenery.jpg', 4),
  ('S052', 3, '수월봉', '제주특별자치도 제주시 한경면', 33.295, 126.163, '오름·산', '조금 들어감', 25,
   '제주 서쪽 끝의 낮은 봉우리입니다. 화산재가 쌓인 절벽 지층과 차귀도로 지는 노을을 볼 수 있습니다.',
   '서쪽 끝이라 바람이 가장 센 곳. 잠깐 올라가면 차귀도 노을이 한눈에 보여요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S052.jpg', 'Sohyeon Bak · CC BY-SA 3.0', 'https://commons.wikimedia.org/wiki/File:Suwol_Peak_Geo_Park_3.jpg', 5),
  ('S062', 3, '모슬포항 방어거리', '제주특별자치도 서귀포시 대정읍', 33.217, 126.251, '포구', '길가', 40,
   '겨울 방어회로 유명한 항구 식당가입니다. 송악산과 마라도 여객선 터미널이 가까워 함께 들르기 좋습니다.',
   '송악산 인증 전 마지막 식당가. 송악산 → 법환바당 오르막 전에 든든히 먹고 가세요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S062.jpg', 'Grapesurgeon · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Moseulpo_Port_02.jpg', 6),
  ('S034', 3, '송악산 둘레길', '제주특별자치도 서귀포시 대정읍', 33.1996, 126.2905, '바위·절벽', '길가', 30,
   '바다 절벽을 따라 한 바퀴 도는 둘레길입니다. 가파르지 않고 마라도와 산방산이 보이는 풍경이 이어집니다.',
   '인증센터 바로 옆. 다음 구간이 가장 힘드니 여기서 충분히 쉬세요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S034.jpg', 'Lcarrion88 · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Songaksan.jpg', 7),
  ('S024', 4, '산방산', '제주특별자치도 서귀포시 안덕면', 33.241, 126.313, '오름·산', '조금 들어감', 20,
   '종 모양으로 우뚝 솟은 바위산입니다. 중턱의 산방굴사까지 오르면 용머리해안과 바다가 한눈에 보입니다.',
   '송악산 → 법환바당 오르막 초입에 보이는 바위산. 멀리서 보고 지나가도 충분해요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S024.jpg', 'Korea.net / Korean Culture and Information Service · CC BY-SA 2.0', 'https://commons.wikimedia.org/wiki/File:Sanbangsan_(5983281424).jpg', 8),
  ('S017', 4, '용머리해안', '제주특별자치도 서귀포시 안덕면', 33.2318, 126.3146, '바위·절벽', '조금 들어감', 30,
   '파도가 깎은 층층의 사암 절벽을 따라 걷는 해안입니다. 물때와 날씨에 따라 출입이 제한되니 미리 확인해야 합니다.',
   '물때·날씨에 따라 출입이 막히는 날이 있어요. 출발 전 확인하세요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S017.jpg', 'Sadopaul · CC BY 4.0', 'https://commons.wikimedia.org/wiki/File:Cliff_at_Yongmeori_Beach_(2025-01)_2.jpg', 9),
  ('S050', 4, '중문색달해수욕장', '제주특별자치도 서귀포시 색달동', 33.244, 126.411, '해변', '조금 들어감', 20,
   '여러 색 모래와 높은 파도로 서핑하는 사람이 많은 해변입니다. 중문 관광단지와 가까워 함께 둘러보기 좋습니다.',
   '165m 오르막을 넘은 뒤 내리막 끝에 있는 해변. 땀 식히기 좋아요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S050.jpg', 'Jisoo-U · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Jungmun_Beach_2.jpg', 10),
  ('S031', 4, '대포 주상절리대', '제주특별자치도 서귀포시 중문동', 33.2378, 126.425, '바위·절벽', '조금 들어감', 20,
   '육각형 돌기둥이 병풍처럼 늘어선 해안 절벽입니다. 전망대에서 파도가 기둥에 부딪히는 모습을 볼 수 있습니다.',
   '육각 돌기둥 전망대. 오르막 중간 쉬는 곳으로 좋아요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S031.jpg', 'Bernard Gagnon · CC0', 'https://commons.wikimedia.org/wiki/File:Daepo_Jusangjeolli_Cliff_02.jpg', 11),
  ('S049', 5, '외돌개', '제주특별자치도 서귀포시 서홍동', 33.24, 126.545, '바위·절벽', '조금 들어감', 20,
   '바다 한가운데 홀로 선 바위기둥입니다. 올레길 해안 산책로를 따라 걸으며 절벽과 바다 풍경을 봅니다.',
   '서귀포 시내 오르내림 사이 쉬어 가기. 산책로는 자전거를 세워 두고 걸어요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S049.jpg', 'Grapesurgeon · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Oedolgae_2026_02.jpg', 12),
  ('S007', 5, '정방폭포', '제주특별자치도 서귀포시 동홍동', 33.2448, 126.5718, '폭포', '조금 들어감', 25,
   '폭포수가 바다로 바로 떨어지는 보기 드문 해안 폭포입니다. 계단을 내려가면 폭포 가까이에서 물보라를 느낄 수 있습니다.',
   '계단을 내려가야 해서 자전거는 위에 두고 다녀오세요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S007.jpg', 'Abasaa · Public domain', 'https://commons.wikimedia.org/wiki/File:Jeongbang_Waterfall_01.JPG', 13),
  ('S023', 5, '쇠소깍', '제주특별자치도 서귀포시 하효동', 33.2522, 126.6233, '해변', '길가', 20,
   '민물과 바닷물이 만나는 깊은 물웅덩이 계곡입니다. 전통 배 테우나 카약 체험으로 계곡을 가까이에서 볼 수 있습니다.',
   '인증센터 바로 앞. 서귀포 구간을 마친 자신에게 쉬는 시간을.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S023.jpg', 'Jocelyndurrey · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:%EC%87%A0%EC%86%8C%EA%B9%8D_(5).jpg', 14),
  ('S048', 6, '표선해수욕장', '제주특별자치도 서귀포시 표선면', 33.327, 126.838, '해변', '길가', 20,
   '썰물 때 둥글고 넓은 모래밭이 드러나는 해변입니다. 물이 얕고 잔잔해 아이와 물놀이하기 좋습니다.',
   '넓은 백사장 앞 인증센터. 동쪽 평지 구간의 시작이에요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S048.jpg', 'Jocelyndurrey This photo was taken with LG G3 · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:%ED%91%9C%EC%84%A0%ED%95%B4%EB%B9%84%EC%B9%98%ED%95%B4%EB%B3%80_(1).jpg', 15),
  ('S008', 7, '섭지코지', '제주특별자치도 서귀포시 성산읍', 33.424, 126.931, '바위·절벽', '조금 들어감', 30,
   '바다로 길게 뻗은 해안 언덕을 따라 걷는 산책로입니다. 등대와 성산일출봉이 한눈에 들어와 사진 찍기 좋습니다.',
   '등대 언덕 산책로. 성산일출봉이 가까워지는 걸 볼 수 있어요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S008.jpg', 'song songroov · CC BY 3.0', 'https://commons.wikimedia.org/wiki/File:Seopjikoji-ro,_Seongsan-eup,_Seogwipo-si,_Jeju-do,_South_Korea_-_panoramio_-_song_songroov_(7).jpg', 16),
  ('S001', 7, '성산일출봉', '제주특별자치도 서귀포시 성산읍', 33.4581, 126.9426, '오름·산', '길가', 60,
   '바다 위로 솟은 분화구에 올라 일출을 보는 제주의 대표 명소입니다. 정상까지 계단길로 30분쯤 걸리며 유네스코 세계자연유산입니다.',
   '정상까지 계단 30분. 다리가 지쳤다면 아래 광장에서만 사진을 찍어도 충분해요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S001.jpg', 'Korea.net / Korean Culture and Information Service · CC BY-SA 2.0', 'https://commons.wikimedia.org/wiki/File:Seongsan_Ilchulbong_from_the_air.jpg', 17),
  ('S063', 8, '세화해변 카페거리', '제주특별자치도 제주시 구좌읍', 33.525, 126.858, '마을길', '길가', 30,
   '세화 바다를 따라 작은 카페와 식당이 늘어선 거리입니다. 오일장이 서는 날에는 해변 장터도 구경할 수 있습니다.',
   '작은 카페가 많은 해변 거리. 맞바람 구간 중간에 쉬어 가기 좋아요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S063.jpg', 'Bohyunlee · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:%EC%84%B8%ED%99%94%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A52.JPG', 18),
  ('S022', 8, '월정리해변', '제주특별자치도 제주시 구좌읍', 33.5563, 126.7957, '해변', '길가', 30,
   '밝은 물빛과 해변 카페 거리로 알려진 곳입니다. 바다를 보며 커피를 마시고 해안도로 드라이브를 즐깁니다.',
   '밝은 물빛 해변 카페 거리. 김녕 인증센터까지 조금만 더!',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S022.jpg', 'Sgroey · CC BY-SA 4.0', 'https://commons.wikimedia.org/wiki/File:Jeju_woljeongri_beach_2.jpg', 19),
  ('S021', 9, '함덕해수욕장', '제주특별자치도 제주시 조천읍', 33.5433, 126.6694, '해변', '길가', 30,
   '맑고 얕은 바다와 서우봉 산책로가 이어지는 해변입니다. 해변 앞에 카페가 많아 쉬어 가기 좋습니다.',
   '마지막 밤을 보내기 좋은 해변. 다음 날 25km 만 달리면 완주예요.',
   'https://jeju-hanbakwi-bike.vercel.app/images/spots/S021.jpg', 'Hong Da Hyeon · CC0', 'https://commons.wikimedia.org/wiki/File:Hamdeok_Beach.jpg', 20)
on conflict (id) do update set segment_id = excluded.segment_id, name = excluded.name, address = excluded.address,
  lat = excluded.lat, lng = excluded.lng, kind = excluded.kind, detour = excluded.detour, stay_min = excluded.stay_min,
  description = excluded.description, rider_tip = excluded.rider_tip, image_url = excluded.image_url,
  image_credit = excluded.image_credit, image_source_url = excluded.image_source_url, ord = excluded.ord;

-- 준비물
insert into public.bike_packing (id, category, icon, name, why, surprise) values
  (1, '달리면서 먹을 것', '🍊', '귤 3~4개', '껍질만 까면 바로 먹고, 수분과 당을 같이 채워 줘요. 길가 무인 판매대에서 사도 돼요.', true),
  (2, '달리면서 먹을 것', '🍊', '초코바·양갱', '오르막 앞에서 하나씩. 주머니에 넣어도 잘 안 녹는 양갱이 특히 좋아요.', true),
  (3, '달리면서 먹을 것', '🍊', '물 2병 (물통 + 예비)', '해안도로는 편의점 사이가 10km 넘게 비는 곳이 있어요.', false),
  (4, '달리면서 먹을 것', '🍊', '이온 음료 가루', '땀을 많이 흘리면 물만으로는 쥐가 나기 쉬워요.', true),
  (5, '달리면서 먹을 것', '🍊', '소금 사탕', '여름에 다리 경련을 막아 줘요.', true),
  (6, '옷과 몸 보호', '🧢', '팔토시·목토시(버프)', '해안도로는 그늘이 거의 없어요. 하루만 타도 팔이 새까매져요.', true),
  (7, '옷과 몸 보호', '🧢', '얇은 바람막이', '제주 바닷바람은 한여름에도 저녁엔 차가워요.', false),
  (8, '옷과 몸 보호', '🧢', '선크림 (작은 통)', '점심 먹고 한 번 더 발라야 해요.', false),
  (9, '옷과 몸 보호', '🧢', '엉덩이 패드 바지', '둘째 날부터 차이가 커요.', false),
  (10, '옷과 몸 보호', '🧢', '선글라스', '바다 반사광과 날벌레를 막아 줘요.', false),
  (11, '자전거와 고장 대비', '🔧', '예비 튜브·펑크 패치', '해안도로엔 조개껍데기·유리 조각이 있어요.', false),
  (12, '자전거와 고장 대비', '🔧', '휴대용 펌프', '대여 자전거도 바람이 빠져 있는 경우가 많아요.', false),
  (13, '자전거와 고장 대비', '🔧', '자물쇠', '식당이나 카페에 들를 때 꼭 필요해요.', false),
  (14, '자전거와 고장 대비', '🔧', '후미등', '해 지는 시간에 차가 뒤에서 잘 못 봐요.', false),
  (15, '작지만 꼭 필요한 것', '🎒', '보조배터리', '지도 앱을 계속 켜 두면 오후에 전화기가 꺼져요.', false),
  (16, '작지만 꼭 필요한 것', '🎒', '지퍼백 2~3장', '갑자기 비가 오면 전화기·지갑을 넣어요.', true),
  (17, '작지만 꼭 필요한 것', '🎒', '현금 조금', '길가 귤 판매대나 작은 가게는 현금만 받는 곳이 있어요.', true),
  (18, '작지만 꼭 필요한 것', '🎒', '물티슈', '체인 기름, 귤 즙 닦기에 좋아요.', true),
  (19, '작지만 꼭 필요한 것', '🎒', '밴드·파스', '넘어지거나 근육이 뭉쳤을 때.', false),
  (20, '작지만 꼭 필요한 것', '🎒', '인증 수첩', '인증센터 도장을 모으려면 미리 준비하세요.', false)
on conflict (id) do update set category = excluded.category, icon = excluded.icon, name = excluded.name,
  why = excluded.why, surprise = excluded.surprise;

-- 구간마다 대표 쉼터 한 곳 (004_bike_featured.sql 을 먼저 실행해야 합니다)
update public.bike_spots set featured = id in (
  'S033', -- 1구간 이호테우해수욕장 (말 등대)
  'S004', -- 2구간 협재해수욕장
  'S052', -- 3구간 수월봉
  'S024', -- 4구간 산방산
  'S007', -- 5구간 정방폭포
  'S048', -- 6구간 표선해수욕장
  'S001', -- 7구간 성산일출봉
  'S022', -- 8구간 월정리해변
  'S021'  -- 9구간 함덕해수욕장
);

commit;
