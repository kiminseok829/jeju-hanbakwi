// 자전거로 달리다 쉬어 가기 좋은 곳 59곳 (구간마다 4~7곳, featured 가 그 구간 대표)
//
// 어디서 왔나? (id 첫 글자로 구분)
//   T… 39곳: 공공데이터포털 "한국관광공사_국문 관광정보 서비스_GW"(TourAPI) 의 실제 관광지·카페 (2026-12-01)
//     - 이름·주소·위치·사진: TourAPI. 숫자는 contentid. 사진은 공공누리 제1유형(출처만 밝히면 자유롭게 씀)만 골랐습니다.
//     - 소개(desc): TourAPI 소개글을 짧게 줄인 것
//     - 자전거 길에서 1.2km 안에 있는 곳만 골랐습니다(인증센터와 쉼터를 잇는 길과의 거리).
//   S… 20곳: 이 저장소 main 브랜치의 샘플 관광지(TourAPI 모양으로 만든 샘플)
//     - 사진: 위키미디어 공용의 공개 라이선스 사진(CC0·CC BY·CC BY-SA). 저작자·라이선스를 화면에 함께 보여 줍니다.
//   공통: seg(구간)·kind(분류)·detour(길에서 떨어진 정도)·stayMin(쉬어 가는 시간)·tip(라이더 한마디)은 예시로 적은 값입니다.
//
// 서버가 켜져 있으면 화면은 이 파일 대신 서버(/bike/spots → DB)의 같은 자료를 씁니다(remote.js).
// seg 는 data.js 의 SEGMENTS 순서(0 = 용두암 → 다락쉼터 ... 9 = 함덕서우봉해변 → 용두암), 배열은 길에서 만나는 순서입니다.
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
    "id": "T2714306",
    "name": "제주 무지개해안도로",
    "addr": "제주특별자치도 제주시 도두일동 1734",
    "lat": 33.50936,
    "lng": 126.47246,
    "seg": 0,
    "kind": "해안도로",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "방호벽을 무지개색으로 칠한 도두동 해안도로. 해녀상 같은 조각도 있어 구경하는 재미가 있어요.",
    "tip": "공항 근처라 첫날 사진 한 장 찍기 딱 좋은 곳. 차가 많으니 길가에 바짝 세우세요.",
    "photo": "images/spots/T2714306.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2740135",
    "name": "알작지",
    "addr": "제주특별자치도 제주시 테우해안로 60",
    "lat": 33.496,
    "lng": 126.4397,
    "seg": 0,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 15,
    "desc": "동글동글한 몽돌로 이루어진 내도동 해변. 한라산 계곡에서 굴러온 돌들이 파도에 다듬어졌어요.",
    "tip": "파도가 돌을 굴리는 '자르륵' 소리를 들으며 잠깐 숨 고르기 좋아요.",
    "photo": "images/spots/T2740135.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2779527",
    "name": "구엄리 돌염전",
    "addr": "제주특별자치도 제주시 애월읍 애월해안로 708",
    "lat": 33.48258,
    "lng": 126.37741,
    "seg": 0,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 10,
    "desc": "용암이 굳은 너른 현무암 위에 바닷물을 말려 소금을 만들던, 우리나라 유일의 돌 염전이에요.",
    "tip": "애월해안도로 바로 옆이라 내리지 않고도 볼 수 있어요. 노을 때가 가장 예뻐요.",
    "photo": "images/spots/T2779527.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T4056853",
    "name": "애월전당포",
    "addr": "제주특별자치도 제주시 애월읍 애월로 117",
    "lat": 33.46472,
    "lng": 126.32006,
    "seg": 1,
    "kind": "카페",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "필름과 필름카메라를 빌려주는 애월읍 카페. 제주 보리로 만든 보리개역도 맛볼 수 있어요.",
    "tip": "한 바퀴 기록을 필름으로 남겨 보세요. 정기 휴무일에도 무인 대여가 돼요.",
    "photo": "images/spots/T4056853.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2930935",
    "name": "한담해안산책로",
    "addr": "제주특별자치도 제주시 애월읍 곽지리",
    "lat": 33.4592,
    "lng": 126.3106,
    "seg": 1,
    "kind": "마을길",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "애월항에서 곽지해변까지 1.2km 바닷가 산책로. 길 따라 바다 보이는 카페가 줄지어 있어요.",
    "tip": "산책로는 걷는 길이라 자전거는 입구에 세우고 카페에서 쉬어 가세요.",
    "photo": "images/spots/T2930935.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T126455",
    "name": "한림공원",
    "addr": "제주특별자치도 제주시 한림읍 한림로 300",
    "lat": 33.38864,
    "lng": 126.24154,
    "seg": 1,
    "kind": "공원·숲",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "황무지 모래밭에 야자수를 심어 가꾼 정원. 협재 바다와 비양도를 마주 보고 있어요.",
    "tip": "입장료가 있고 둘러보는 데 한 시간쯤 걸려요. 비 오는 날 쉬어 가기에 좋아요.",
    "photo": "images/spots/T126455.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T591866",
    "name": "금능해수욕장",
    "addr": "제주특별자치도 제주시 한림읍 금능길 119-10",
    "lat": 33.39031,
    "lng": 126.23602,
    "seg": 1,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 25,
    "desc": "협재해수욕장과 이어진 해변. 비양도가 보이는 풍경은 같지만 덜 붐벼 여유로워요.",
    "tip": "온수 샤워실이 있어 땀을 씻고 가기 좋아요. 협재보다 자전거 세우기도 편해요.",
    "photo": "images/spots/T591866.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2792595",
    "name": "자구내포구",
    "addr": "제주특별자치도 제주시 한경면 노을해안로 1161",
    "lat": 33.30936,
    "lng": 126.16514,
    "seg": 2,
    "kind": "포구",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "차귀도가 코앞에 보이는 작은 포구. 바닷바람에 한치와 오징어를 말리는 풍경이 정겨워요.",
    "tip": "포구 앞 바다로 지는 해가 멋져요. 수월봉과 묶어서 쉬어 가세요.",
    "photo": "images/spots/T2792595.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1898906",
    "name": "엉알해안",
    "addr": "제주특별자치도 제주시 한경면 고산리",
    "lat": 33.29939,
    "lng": 126.16761,
    "seg": 2,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "수월봉 아래 화산재가 켜켜이 쌓인 해안 절벽. 지층 무늬를 가까이에서 볼 수 있어요.",
    "tip": "절벽 아래 길은 낙석 주의 구간이에요. 안내판을 지켜 안쪽으로 다니세요.",
    "photo": "images/spots/T1898906.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T4071126",
    "name": "핀스",
    "addr": "제주특별자치도 서귀포시 대정읍 노을해안로532번길 8",
    "lat": 33.26358,
    "lng": 126.18221,
    "seg": 2,
    "kind": "카페",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "돌과 원목으로 지은 바닷가 카페. 통창 너머로 야생 남방큰돌고래를 기다릴 수 있어요.",
    "tip": "일회용품을 쓰지 않는 카페라 개인 물병을 채워 가기에도 좋아요.",
    "photo": "images/spots/T4071126.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2778890",
    "name": "노을해안로",
    "addr": "제주특별자치도 서귀포시 대정읍 노을해안로 24",
    "lat": 33.24251,
    "lng": 126.2244,
    "seg": 2,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "대정 서쪽 바닷가를 따라 이어지는 해안도로. 이름처럼 해 질 녘 풍경이 아름다워요.",
    "tip": "운이 좋으면 바다에서 남방큰돌고래를 볼 수 있어요. 천천히 달려 보세요.",
    "photo": "images/spots/T2778890.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2789609",
    "name": "대평포구",
    "addr": "제주특별자치도 서귀포시 안덕면 창천리 914-5",
    "lat": 33.23649,
    "lng": 126.36201,
    "seg": 3,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "올레 8·9코스가 만나는 조용한 포구. 용암이 굳은 넓은 들이라 '대평'이라 불려요.",
    "tip": "큰길에서 내려가는 길이 가팔라요. 다시 올라올 힘을 남겨 두세요.",
    "photo": "images/spots/T2789609.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2740047",
    "name": "논짓물",
    "addr": "제주특별자치도 서귀포시 예래해안로 253 (하예동)",
    "lat": 33.23676,
    "lng": 126.38855,
    "seg": 3,
    "kind": "해변",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "용천수가 바다로 흘러드는 천연 물놀이터. 둑을 막아 만든 풀장과 샤워장이 있어요.",
    "tip": "여름엔 찬 용천수에 발만 담가도 다리가 풀려요. 바닥이 미끄러우니 샌들을 신으세요.",
    "photo": "images/spots/T2740047.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2844044",
    "name": "카페텐저린",
    "addr": "제주특별자치도 서귀포시 이어도로 880",
    "lat": 33.23628,
    "lng": 126.50871,
    "seg": 3,
    "kind": "카페",
    "detour": "길가",
    "stayMin": 30,
    "desc": "법환동 귤밭 옆 브런치 카페. 옥상에서 범섬 바다와 한라산이 함께 보여요.",
    "tip": "법환바당 인증 전후로 들르기 좋아요. 겨울엔 귤 따기 체험도 할 수 있어요.",
    "photo": "images/spots/T2844044.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2738728",
    "name": "법환포구",
    "addr": "제주특별자치도 서귀포시 법환동",
    "lat": 33.2372,
    "lng": 126.5157,
    "seg": 4,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "범섬·섶섬·문섬·새섬이 한눈에 보이는 포구. 해녀 조각상이 있는 잠녀 광장이 있어요.",
    "tip": "법환바당 인증센터 바로 옆이에요. 도장 찍고 바다 보며 쉬어 가세요.",
    "photo": "images/spots/T2738728.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T879234",
    "name": "새연교",
    "addr": "제주특별자치도 서귀포시 남성중로 40 (서홍동)",
    "lat": 33.2392,
    "lng": 126.55842,
    "seg": 4,
    "kind": "마을길",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "서귀포항과 새섬을 잇는 보도교. 제주 전통 배 테우를 본뜬 모양이고 밤 조명이 예뻐요.",
    "tip": "다리는 걸어서 건너요. 숙소가 서귀포라면 저녁에 다시 와 야경을 보세요.",
    "photo": "images/spots/T879234.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T126438",
    "name": "천지연폭포",
    "addr": "제주특별자치도 서귀포시 서홍동 666-1",
    "lat": 33.24472,
    "lng": 126.55955,
    "seg": 4,
    "kind": "폭포",
    "detour": "길가",
    "stayMin": 30,
    "desc": "기암절벽 사이로 떨어지는 서귀포의 대표 폭포. 폭포까지 평탄한 산책로가 이어져요.",
    "tip": "입장료가 있어요. 길가에서 조금 들어가지만 걷는 길이 평탄해 쉬어 가기 좋아요.",
    "photo": "images/spots/T126438.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T127283",
    "name": "이중섭 거주지·이중섭 거리",
    "addr": "제주특별자치도 서귀포시 이중섭로 29",
    "lat": 33.24555,
    "lng": 126.5644,
    "seg": 4,
    "kind": "마을길",
    "detour": "길가",
    "stayMin": 30,
    "desc": "화가 이중섭이 피난 와 살던 집과 360m 이중섭 거리. 거리 곳곳에 작은 카페와 공방이 있어요.",
    "tip": "서귀포 매일올레시장과 가까워 점심을 해결하기 좋아요. 언덕길이라 끌고 걸어도 돼요.",
    "photo": "images/spots/T127283.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2781386",
    "name": "세천포구",
    "addr": "제주특별자치도 서귀포시 남원읍 위미리 799-2",
    "lat": 33.26961,
    "lng": 126.67417,
    "seg": 5,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 10,
    "desc": "위미리의 아주 작은 포구. 잔잔한 물살과 풍경으로 사진 찍는 사람들이 찾아요.",
    "tip": "사람이 적어 조용히 쉬기 좋아요. 물 한 모금, 귤 하나 먹고 가세요.",
    "photo": "images/spots/T2781386.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2709579",
    "name": "위미동백나무군락",
    "addr": "제주특별자치도 서귀포시 남원읍 위미중앙로300번길 15",
    "lat": 33.27287,
    "lng": 126.675,
    "seg": 5,
    "kind": "마을길",
    "detour": "길가",
    "stayMin": 20,
    "desc": "한 할머니가 바람을 막으려 심은 동백 씨앗이 숲이 된 곳. 겨울엔 붉은 꽃길이 돼요.",
    "tip": "12~2월에 지난다면 꼭 들러 보세요. 마을 안길이라 천천히 달리세요.",
    "photo": "images/spots/T2709579.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T128795",
    "name": "남원 큰엉해안",
    "addr": "제주특별자치도 서귀포시 남원읍 태위로 522-17",
    "lat": 33.27338,
    "lng": 126.70372,
    "seg": 5,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 25,
    "desc": "높이 30m 기암절벽이 바다를 향해 입을 벌린 듯한 해안. 절벽 위 잔디길이 부드러워요.",
    "tip": "숲 사이로 한반도 모양이 보이는 사진 명소가 있어요. 절벽 끝에는 가까이 가지 마세요.",
    "photo": "images/spots/T128795.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    },
    "featured": true
  },
  {
    "id": "S048",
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
    "id": "T130474",
    "name": "제주민속촌",
    "addr": "제주특별자치도 서귀포시 표선면 민속해안로 631-34",
    "lat": 33.32129,
    "lng": 126.84309,
    "seg": 5,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "제주 전통 가옥 100여 채를 옮겨 와 1890년대 마을을 되살린 민속 박물관이에요.",
    "tip": "표선해변 인증센터 바로 앞이에요. 입장료가 있고 넉넉히 한 시간은 잡으세요.",
    "photo": "images/spots/T130474.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3553902",
    "name": "신산환해장성",
    "addr": "제주특별자치도 서귀포시 성산읍 환해장성로 201",
    "lat": 33.3874,
    "lng": 126.8817,
    "seg": 6,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 10,
    "desc": "왜구를 막으려 해안을 따라 쌓은 돌성 환해장성. '탐라의 만리장성'이라 불렸어요.",
    "tip": "길가에 바로 있어요. 성벽 너머 바다를 배경으로 사진 한 장 남기세요.",
    "photo": "images/spots/T3553902.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3553653",
    "name": "온평리 포구",
    "addr": "제주특별자치도 서귀포시 성산읍 환해장성로 513",
    "lat": 33.4017,
    "lng": 126.903,
    "seg": 6,
    "kind": "포구",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "옛 어부들이 불을 밝히던 전통 등대 '도대'가 남아 있는 포구. 올레 2·3코스가 만나요.",
    "tip": "포구 앞 환해장성과 함께 보면 좋아요. 성산까지 남은 길은 평탄해요.",
    "photo": "images/spots/T3553653.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T4058180",
    "name": "우뭇개해안",
    "addr": "제주특별자치도 서귀포시 성산읍 성산리",
    "lat": 33.46229,
    "lng": 126.93903,
    "seg": 6,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 20,
    "desc": "성산일출봉 동쪽 절벽 아래의 검은 모래 해안. 입장권 없이 내려가 볼 수 있어요.",
    "tip": "일출봉 매표소 왼쪽 길로 내려가요. 검은 모래와 절벽이 이국적이에요.",
    "photo": "images/spots/T4058180.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2385005",
    "name": "카페코지",
    "addr": "제주특별자치도 서귀포시 성산읍 한도로 200",
    "lat": 33.46821,
    "lng": 126.92928,
    "seg": 6,
    "kind": "카페",
    "detour": "길가",
    "stayMin": 30,
    "desc": "성산일출봉과 오조리 바다, 성산항이 한꺼번에 보이는 베이커리 북카페예요.",
    "tip": "쌀빵과 소금빵이 인기예요. 일출봉 인증 뒤 간식 겸 쉬어 가기 좋아요.",
    "photo": "images/spots/T2385005.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2602741",
    "name": "종달리 해안도로",
    "addr": "제주특별자치도 제주시 구좌읍 종달리",
    "lat": 33.4829,
    "lng": 126.90171,
    "seg": 7,
    "kind": "해안도로",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "하도해변까지 이어지는 해맞이 해안도로. 우도와 성산일출봉이 번갈아 보여요.",
    "tip": "6월엔 수국이 길을 덮어요. 구불구불한 길이라 속도를 줄이세요.",
    "photo": "images/spots/T2602741.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T660972",
    "name": "하도리 철새도래지",
    "addr": "제주특별자치도 제주시 구좌읍 하도리 53-2",
    "lat": 33.50401,
    "lng": 126.89195,
    "seg": 7,
    "kind": "공원·숲",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "저어새·고니 같은 철새가 겨울을 나는 천연기념물 습지예요.",
    "tip": "조용히 지나가 주세요. 겨울에 지나면 망원경 없이도 새 떼가 보여요.",
    "photo": "images/spots/T660972.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T130857",
    "name": "제주해녀박물관",
    "addr": "제주특별자치도 제주시 구좌읍 해녀박물관길 26",
    "lat": 33.52355,
    "lng": 126.86344,
    "seg": 7,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "제주 해녀의 삶과 물질 도구, 해녀 항일운동까지 담은 박물관이에요.",
    "tip": "세화해변 바로 위라 카페거리와 묶어 쉬어 가기 좋아요. 입장료가 있어요.",
    "photo": "images/spots/T130857.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T3097814",
    "name": "세기알해변",
    "addr": "제주특별자치도 제주시 구좌읍 김녕리",
    "lat": 33.5577,
    "lng": 126.7563,
    "seg": 8,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 25,
    "desc": "빨간 등대와 풍차, 에메랄드빛 바다가 그림 같은 해변. 물이 얕고 잔잔해요.",
    "tip": "김녕 인증 뒤 바로 만나는 곳. 방파제 위 빨간 등대가 사진 명소예요.",
    "photo": "images/spots/T3097814.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2863615",
    "name": "김녕 청굴물",
    "addr": "제주특별자치도 제주시 구좌읍 김녕리",
    "lat": 33.5583,
    "lng": 126.7512,
    "seg": 8,
    "kind": "마을길",
    "detour": "길가",
    "stayMin": 10,
    "desc": "용암 아래에서 솟는 차가운 용천수. 김녕 바닷가 용천수 중 가장 차갑기로 유명해요.",
    "tip": "여름엔 손발을 담그면 땀이 쏙 들어가요. 마시는 물은 아니에요.",
    "photo": "images/spots/T2863615.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2858656",
    "name": "창꼼",
    "addr": "제주특별자치도 제주시 조천읍 북촌리 403-9",
    "lat": 33.55246,
    "lng": 126.70002,
    "seg": 8,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "창문처럼 구멍이 뚫린 바위. 구멍 너머로 다려도와 바다가 보여요.",
    "tip": "북촌 마을 안쪽이에요. 바위 구멍 사진은 썰물 때가 찍기 좋아요.",
    "photo": "images/spots/T2858656.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
  },
  {
    "id": "T2792568",
    "name": "조천함덕해안도로",
    "addr": "제주특별자치도 제주시 조천읍 조함해안로 일대",
    "lat": 33.54279,
    "lng": 126.67052,
    "seg": 9,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "조천과 함덕을 잇는 4.5km 해안도로. 바다와 마을을 가까이에서 볼 수 있어요.",
    "tip": "함덕 쪽이 바다와 길이 더 가까워요. 바람이 세면 맞바람을 각오하세요.",
    "photo": "images/spots/T2792568.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T126463",
    "name": "연북정",
    "addr": "제주특별자치도 제주시 조천읍 조천리",
    "lat": 33.5402,
    "lng": 126.63595,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 15,
    "desc": "조천 바닷가의 조선 시대 정자. 유배 온 이들이 임금이 있는 북쪽을 바라보던 곳이에요.",
    "tip": "조천 포구 바로 옆이라 길가에서 볼 수 있어요. 정자 위 바닷바람이 시원해요.",
    "photo": "images/spots/T126463.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2652545",
    "name": "닭머르해안길",
    "addr": "제주특별자치도 제주시 조천읍 신촌리 3403",
    "lat": 33.53676,
    "lng": 126.61736,
    "seg": 9,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 25,
    "desc": "닭이 흙을 파고 앉은 모습을 닮은 바위와 나무 데크 전망대가 있는 한적한 해안길이에요.",
    "tip": "마지막 날 완주 전에 숨 고르기 좋은 곳. 가을 억새가 특히 예뻐요.",
    "photo": "images/spots/T2652545.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    },
    "featured": true
  },
  {
    "id": "T2765248",
    "name": "삼양해안도로",
    "addr": "제주특별자치도 제주시 삼양삼동 2582-1",
    "lat": 33.52531,
    "lng": 126.57881,
    "seg": 9,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "검은 모래 해변을 따라 이어지는 짧은 해안도로. 노을과 야경이 아름다워요.",
    "tip": "용두암까지 10km쯤 남았어요. 검은 모래 해변에서 마지막 휴식을 해 보세요.",
    "photo": "images/spots/T2765248.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1069144",
    "name": "사라봉",
    "addr": "제주특별자치도 제주시 사라봉동길 61",
    "lat": 33.51759,
    "lng": 126.54614,
    "seg": 9,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "제주항 동쪽 바닷가 오름. 정상에서 바다와 한라산, 시내가 한눈에 보여요.",
    "tip": "자전거는 입구에 두고 걸어 올라요. 영주십경 '사봉낙조'로 이름난 노을 명소예요.",
    "photo": "images/spots/T1069144.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T4073374",
    "name": "음파",
    "addr": "제주특별자치도 제주시 관덕로4길 6 (삼도이동)",
    "lat": 33.51244,
    "lng": 126.52115,
    "seg": 9,
    "kind": "카페",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "제주 원도심 골목의 음악 브런치 카페. 창가에서 옛 골목 풍경이 보여요.",
    "tip": "완주 뒤 시내에서 쉬어 가기 좋아요. 관덕정·제주목 관아와 가까워요.",
    "photo": "images/spots/T4073374.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T127745",
    "name": "용연",
    "addr": "제주특별자치도 제주시 흥운길 73 (용담이동)",
    "lat": 33.51518,
    "lng": 126.5139,
    "seg": 9,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 15,
    "desc": "계곡물과 바닷물이 만나는 호수 같은 웅덩이. 구름다리와 정자가 있어요.",
    "tip": "용두암 바로 옆이에요. 완주 도장을 찍고 구름다리를 건너 보세요.",
    "photo": "images/spots/T127745.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  }
];
