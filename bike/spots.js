// 자전거로 달리다 쉬어 가기 좋은 곳 20곳 (샘플 데이터)
//
// 왜 샘플인가?
//   공공데이터포털에서 "제주 자전거 쉼터·인증센터 + 사진" 을 함께 주는 자료를 찾지 못했습니다(2026-12-01 검색).
//   비슷한 자료(서귀포시 자전거 보관소, 제주시 공중화장실, 전국 자전거 대여소 표준데이터)는 있지만
//   API 키 신청이 필요하고 사진이 없어, 우선 샘플로 만들었습니다.
//
// 어디서 왔나?
//   - 이름·주소·위치·설명·사진: 이 저장소 main 브랜치의 api/data/sample_spots.json
//     (한국관광공사 TourAPI 응답과 같은 모양으로 만든 샘플 관광지)
//   - seg(구간)·kind(분류)·detour(길에서 떨어진 정도)·stayMin(쉬어 가는 시간)·tip(라이더 한마디): 예시로 새로 적은 값
//   - 사진: 위키미디어 공용(Wikimedia Commons)의 공개 라이선스 사진. 화면에 저작자·라이선스를 꼭 함께 보여 줍니다.
//     CC0·퍼블릭 도메인은 조건 없이, CC BY·CC BY-SA 는 저작자를 밝히면 자유롭게 쓸 수 있습니다.
//
// seg 는 data.js 의 SEGMENTS 순서(0 = 1구간 용두암→다락쉼터 ... 9 = 10구간 함덕→용두암)입니다.
const SPOTS = [
  {
    "id": "S032",
    "name": "용두암",
    "addr": "제주특별자치도 제주시 용담이동",
    "lat": 33.5161,
    "lng": 126.5119,
    "seg": 0,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 15,
    "desc": "용이 머리를 든 모양의 바위입니다. 공항에서 가까워 여행 첫날이나 마지막 날 잠깐 들르기 좋습니다.",
    "tip": "출발 인증센터 바로 앞이에요. 출발 사진을 남기고 바람 방향을 확인하세요.",
    "photo": "images/spots/S032.jpg",
    "credit": {
      "author": "Bohao Zhao",
      "license": "CC BY 3.0",
      "url": "https://commons.wikimedia.org/wiki/File:%EC%A0%9C%EC%A3%BC_%ED%95%B4%EC%95%88_Yongduam_Rock_-_panoramio.jpg"
    }
  },
  {
    "id": "S033",
    "featured": true,
    "name": "이호테우해수욕장",
    "addr": "제주특별자치도 제주시 이호일동",
    "lat": 33.498,
    "lng": 126.453,
    "seg": 0,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 20,
    "desc": "빨간색과 흰색 말 모양 등대로 알려진 해변입니다. 해 질 무렵 노을 사진을 찍으러 많이 찾습니다.",
    "tip": "말 모양 등대 앞이 첫 휴식 자리로 좋아요. 해 질 무렵 다시 지나간다면 노을이 멋져요.",
    "photo": "images/spots/S033.jpg",
    "credit": {
      "author": "Grapesurgeon",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:Iho_Tewoo_Beach_05.jpg"
    }
  },
  {
    "id": "S046",
    "name": "곽지해수욕장",
    "addr": "제주특별자치도 제주시 애월읍",
    "lat": 33.451,
    "lng": 126.305,
    "seg": 1,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 20,
    "desc": "넓은 모래밭과 차가운 용천수 노천탕이 있는 해변입니다. 서쪽 해안도로 드라이브 중에 들르기 좋습니다.",
    "tip": "애월 해안도로를 지나 처음 만나는 넓은 해변. 물 보충하고 다리 풀기 좋아요.",
    "photo": "images/spots/S046.jpg",
    "credit": {
      "author": "Jeong seolah",
      "license": "CC0",
      "url": "https://commons.wikimedia.org/wiki/File:Gwakji_Beach_in_Jeju_Island,_2022.jpg"
    }
  },
  {
    "id": "S004",
    "featured": true,
    "name": "협재해수욕장",
    "addr": "제주특별자치도 제주시 한림읍",
    "lat": 33.394,
    "lng": 126.2397,
    "seg": 1,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "에메랄드빛 얕은 바다와 흰 모래, 건너편 비양도 풍경으로 사랑받는 해변입니다. 물이 얕아 아이와 놀기에도 좋습니다.",
    "tip": "에메랄드빛 바다 앞에서 점심 먹고 가기 좋은 곳. 사람이 많아 자전거는 꼭 잠가 두세요.",
    "photo": "images/spots/S004.jpg",
    "credit": {
      "author": "Lcarrion88",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:Hyeopjae_Beach_Scenery.jpg"
    }
  },
  {
    "id": "S052",
    "featured": true,
    "name": "수월봉",
    "addr": "제주특별자치도 제주시 한경면",
    "lat": 33.295,
    "lng": 126.163,
    "seg": 2,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 25,
    "desc": "제주 서쪽 끝의 낮은 봉우리입니다. 화산재가 쌓인 절벽 지층과 차귀도로 지는 노을을 볼 수 있습니다.",
    "tip": "서쪽 끝이라 바람이 가장 센 곳. 잠깐 올라가면 차귀도 노을이 한눈에 보여요.",
    "photo": "images/spots/S052.jpg",
    "credit": {
      "author": "Sohyeon Bak",
      "license": "CC BY-SA 3.0",
      "url": "https://commons.wikimedia.org/wiki/File:Suwol_Peak_Geo_Park_3.jpg"
    }
  },
  {
    "id": "S062",
    "name": "모슬포항 방어거리",
    "addr": "제주특별자치도 서귀포시 대정읍",
    "lat": 33.217,
    "lng": 126.251,
    "seg": 2,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 40,
    "desc": "겨울 방어회로 유명한 항구 식당가입니다. 송악산과 마라도 여객선 터미널이 가까워 함께 들르기 좋습니다.",
    "tip": "송악산 인증 전 마지막 식당가. 송악산 → 법환바당 오르막 전에 든든히 먹고 가세요.",
    "photo": "images/spots/S062.jpg",
    "credit": {
      "author": "Grapesurgeon",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:Moseulpo_Port_02.jpg"
    }
  },
  {
    "id": "S034",
    "name": "송악산 둘레길",
    "addr": "제주특별자치도 서귀포시 대정읍",
    "lat": 33.1996,
    "lng": 126.2905,
    "seg": 2,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 30,
    "desc": "바다 절벽을 따라 한 바퀴 도는 둘레길입니다. 가파르지 않고 마라도와 산방산이 보이는 풍경이 이어집니다.",
    "tip": "인증센터 바로 옆. 다음 구간이 가장 힘드니 여기서 충분히 쉬세요.",
    "photo": "images/spots/S034.jpg",
    "credit": {
      "author": "Lcarrion88",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:Songaksan.jpg"
    }
  },
  {
    "id": "S024",
    "featured": true,
    "name": "산방산",
    "addr": "제주특별자치도 서귀포시 안덕면",
    "lat": 33.241,
    "lng": 126.313,
    "seg": 3,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "종 모양으로 우뚝 솟은 바위산입니다. 중턱의 산방굴사까지 오르면 용머리해안과 바다가 한눈에 보입니다.",
    "tip": "송악산 → 법환바당 오르막 초입에 보이는 바위산. 멀리서 보고 지나가도 충분해요.",
    "photo": "images/spots/S024.jpg",
    "credit": {
      "author": "Korea.net / Korean Culture and Information Service",
      "license": "CC BY-SA 2.0",
      "url": "https://commons.wikimedia.org/wiki/File:Sanbangsan_(5983281424).jpg"
    }
  },
  {
    "id": "S017",
    "name": "용머리해안",
    "addr": "제주특별자치도 서귀포시 안덕면",
    "lat": 33.2318,
    "lng": 126.3146,
    "seg": 3,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "파도가 깎은 층층의 사암 절벽을 따라 걷는 해안입니다. 물때와 날씨에 따라 출입이 제한되니 미리 확인해야 합니다.",
    "tip": "물때·날씨에 따라 출입이 막히는 날이 있어요. 출발 전 확인하세요.",
    "photo": "images/spots/S017.jpg",
    "credit": {
      "author": "Sadopaul",
      "license": "CC BY 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:Cliff_at_Yongmeori_Beach_(2025-01)_2.jpg"
    }
  },
  {
    "id": "S050",
    "name": "중문색달해수욕장",
    "addr": "제주특별자치도 서귀포시 색달동",
    "lat": 33.244,
    "lng": 126.411,
    "seg": 3,
    "kind": "해변",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "여러 색 모래와 높은 파도로 서핑하는 사람이 많은 해변입니다. 중문 관광단지와 가까워 함께 둘러보기 좋습니다.",
    "tip": "165m 오르막을 넘은 뒤 내리막 끝에 있는 해변. 땀 식히기 좋아요.",
    "photo": "images/spots/S050.jpg",
    "credit": {
      "author": "Jisoo-U",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:Jungmun_Beach_2.jpg"
    }
  },
  {
    "id": "S031",
    "name": "대포 주상절리대",
    "addr": "제주특별자치도 서귀포시 중문동",
    "lat": 33.2378,
    "lng": 126.425,
    "seg": 3,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "육각형 돌기둥이 병풍처럼 늘어선 해안 절벽입니다. 전망대에서 파도가 기둥에 부딪히는 모습을 볼 수 있습니다.",
    "tip": "육각 돌기둥 전망대. 오르막 중간 쉬는 곳으로 좋아요.",
    "photo": "images/spots/S031.jpg",
    "credit": {
      "author": "Bernard Gagnon",
      "license": "CC0",
      "url": "https://commons.wikimedia.org/wiki/File:Daepo_Jusangjeolli_Cliff_02.jpg"
    }
  },
  {
    "id": "S049",
    "name": "외돌개",
    "addr": "제주특별자치도 서귀포시 서홍동",
    "lat": 33.24,
    "lng": 126.545,
    "seg": 4,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "바다 한가운데 홀로 선 바위기둥입니다. 올레길 해안 산책로를 따라 걸으며 절벽과 바다 풍경을 봅니다.",
    "tip": "서귀포 시내 오르내림 사이 쉬어 가기. 산책로는 자전거를 세워 두고 걸어요.",
    "photo": "images/spots/S049.jpg",
    "credit": {
      "author": "Grapesurgeon",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:Oedolgae_2026_02.jpg"
    }
  },
  {
    "id": "S007",
    "featured": true,
    "name": "정방폭포",
    "addr": "제주특별자치도 서귀포시 동홍동",
    "lat": 33.2448,
    "lng": 126.5718,
    "seg": 4,
    "kind": "폭포",
    "detour": "조금 들어감",
    "stayMin": 25,
    "desc": "폭포수가 바다로 바로 떨어지는 보기 드문 해안 폭포입니다. 계단을 내려가면 폭포 가까이에서 물보라를 느낄 수 있습니다.",
    "tip": "계단을 내려가야 해서 자전거는 위에 두고 다녀오세요.",
    "photo": "images/spots/S007.jpg",
    "credit": {
      "author": "Abasaa",
      "license": "Public domain",
      "url": "https://commons.wikimedia.org/wiki/File:Jeongbang_Waterfall_01.JPG"
    }
  },
  {
    "id": "S023",
    "name": "쇠소깍",
    "addr": "제주특별자치도 서귀포시 하효동",
    "lat": 33.2522,
    "lng": 126.6233,
    "seg": 4,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 20,
    "desc": "민물과 바닷물이 만나는 깊은 물웅덩이 계곡입니다. 전통 배 테우나 카약 체험으로 계곡을 가까이에서 볼 수 있습니다.",
    "tip": "인증센터 바로 앞. 서귀포 구간을 마친 자신에게 쉬는 시간을.",
    "photo": "images/spots/S023.jpg",
    "credit": {
      "author": "Jocelyndurrey",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:%EC%87%A0%EC%86%8C%EA%B9%8D_(5).jpg"
    }
  },
  {
    "id": "S048",
    "featured": true,
    "name": "표선해수욕장",
    "addr": "제주특별자치도 서귀포시 표선면",
    "lat": 33.327,
    "lng": 126.838,
    "seg": 5,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 20,
    "desc": "썰물 때 둥글고 넓은 모래밭이 드러나는 해변입니다. 물이 얕고 잔잔해 아이와 물놀이하기 좋습니다.",
    "tip": "넓은 백사장 앞 인증센터. 동쪽 평지 구간의 시작이에요.",
    "photo": "images/spots/S048.jpg",
    "credit": {
      "author": "Jocelyndurrey This photo was taken with LG G3",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:%ED%91%9C%EC%84%A0%ED%95%B4%EB%B9%84%EC%B9%98%ED%95%B4%EB%B3%80_(1).jpg"
    }
  },
  {
    "id": "S008",
    "name": "섭지코지",
    "addr": "제주특별자치도 서귀포시 성산읍",
    "lat": 33.424,
    "lng": 126.931,
    "seg": 6,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "바다로 길게 뻗은 해안 언덕을 따라 걷는 산책로입니다. 등대와 성산일출봉이 한눈에 들어와 사진 찍기 좋습니다.",
    "tip": "등대 언덕 산책로. 성산일출봉이 가까워지는 걸 볼 수 있어요.",
    "photo": "images/spots/S008.jpg",
    "credit": {
      "author": "song songroov",
      "license": "CC BY 3.0",
      "url": "https://commons.wikimedia.org/wiki/File:Seopjikoji-ro,_Seongsan-eup,_Seogwipo-si,_Jeju-do,_South_Korea_-_panoramio_-_song_songroov_(7).jpg"
    }
  },
  {
    "id": "S001",
    "featured": true,
    "name": "성산일출봉",
    "addr": "제주특별자치도 서귀포시 성산읍",
    "lat": 33.4581,
    "lng": 126.9426,
    "seg": 6,
    "kind": "오름·산",
    "detour": "길가",
    "stayMin": 60,
    "desc": "바다 위로 솟은 분화구에 올라 일출을 보는 제주의 대표 명소입니다. 정상까지 계단길로 30분쯤 걸리며 유네스코 세계자연유산입니다.",
    "tip": "정상까지 계단 30분. 다리가 지쳤다면 아래 광장에서만 사진을 찍어도 충분해요.",
    "photo": "images/spots/S001.jpg",
    "credit": {
      "author": "Korea.net / Korean Culture and Information Service",
      "license": "CC BY-SA 2.0",
      "url": "https://commons.wikimedia.org/wiki/File:Seongsan_Ilchulbong_from_the_air.jpg"
    }
  },
  {
    "id": "S063",
    "name": "세화해변 카페거리",
    "addr": "제주특별자치도 제주시 구좌읍",
    "lat": 33.525,
    "lng": 126.858,
    "seg": 7,
    "kind": "마을길",
    "detour": "길가",
    "stayMin": 30,
    "desc": "세화 바다를 따라 작은 카페와 식당이 늘어선 거리입니다. 오일장이 서는 날에는 해변 장터도 구경할 수 있습니다.",
    "tip": "작은 카페가 많은 해변 거리. 맞바람 구간 중간에 쉬어 가기 좋아요.",
    "photo": "images/spots/S063.jpg",
    "credit": {
      "author": "Bohyunlee",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:%EC%84%B8%ED%99%94%ED%95%B4%EC%88%98%EC%9A%95%EC%9E%A52.JPG"
    }
  },
  {
    "id": "S022",
    "featured": true,
    "name": "월정리해변",
    "addr": "제주특별자치도 제주시 구좌읍",
    "lat": 33.5563,
    "lng": 126.7957,
    "seg": 7,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "밝은 물빛과 해변 카페 거리로 알려진 곳입니다. 바다를 보며 커피를 마시고 해안도로 드라이브를 즐깁니다.",
    "tip": "밝은 물빛 해변 카페 거리. 김녕 인증센터까지 조금만 더!",
    "photo": "images/spots/S022.jpg",
    "credit": {
      "author": "Sgroey",
      "license": "CC BY-SA 4.0",
      "url": "https://commons.wikimedia.org/wiki/File:Jeju_woljeongri_beach_2.jpg"
    }
  },
  {
    "id": "S021",
    "featured": true,
    "name": "함덕해수욕장",
    "addr": "제주특별자치도 제주시 조천읍",
    "lat": 33.5433,
    "lng": 126.6694,
    "seg": 8,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "맑고 얕은 바다와 서우봉 산책로가 이어지는 해변입니다. 해변 앞에 카페가 많아 쉬어 가기 좋습니다.",
    "tip": "마지막 밤을 보내기 좋은 해변. 다음 날 25km 만 달리면 완주예요.",
    "photo": "images/spots/S021.jpg",
    "credit": {
      "author": "Hong Da Hyeon",
      "license": "CC0",
      "url": "https://commons.wikimedia.org/wiki/File:Hamdeok_Beach.jpg"
    }
  }
];
