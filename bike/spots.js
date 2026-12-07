// 자전거로 달리다 쉬어 가기 좋은 곳 231곳 (구간마다 12~30곳, featured 가 그 구간 대표)
//
// 어디서 왔나? (id 첫 글자로 구분)
//   T… : 공공데이터포털 "한국관광공사_국문 관광정보 서비스_GW"(TourAPI) 의 실제 관광지·문화시설
//     - 2026-12-01 에 고른 34곳(사진을 images/spots/ 에 받아 둠) + 2026-12-07 bike/tools/make_spots.py 로 더한 177곳(사진은 TourAPI 주소 그대로)
//     - 이름·주소·위치·사진: TourAPI. 소개(desc): TourAPI 소개글을 짧게 줄인 것
//     - 사진은 공공누리 제1유형(출처 표시)·제3유형(출처 표시 + 변경 금지)만. 제3유형은 화면에서 자르지 않고 원본 비율로 보여 줍니다.
//     - 자연경관 위주. 카페·음식점·영업장은 넣지 않습니다. 자전거길에서 1.5km 안(20곳이 안 되는 구간만 3km 까지)
//   S… 20곳: 이 저장소 main 브랜치의 샘플 관광지(TourAPI 모양으로 만든 샘플)
//     - 사진: 위키미디어 공용의 공개 라이선스 사진(CC0·CC BY·CC BY-SA). 저작자·라이선스를 화면에 함께 보여 줍니다.
//   공통: seg(구간)·kind(분류)·detour(길에서 떨어진 정도)·stayMin(쉬어 가는 시간)은 규칙·예시로 정한 값,
//         tip(라이더 한마디)은 처음 고른 곳에만 예시로 적었고 새로 더한 곳은 비어 있습니다.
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
    "id": "T1884521",
    "name": "가새기오름",
    "addr": "제주특별자치도 제주시 오라삼동",
    "lat": 33.48934,
    "lng": 126.50385,
    "seg": 0,
    "kind": "오름·산",
    "detour": "멀리 들어감(약 3.0km)",
    "stayMin": 60,
    "desc": "가새기오름은 오라동 연미마을 북서쪽에 가로누운 자그마한 화구 없는 원추형 화산체로서, 남북으로 긴 등성이에 해송이 우거져 숲을 이루고 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/82/3477882_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T1925362",
    "name": "어영공원",
    "addr": "제주특별자치도 제주시 서해안로 451 (용담삼동)",
    "lat": 33.51835,
    "lng": 126.48756,
    "seg": 0,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "어영공원은 제주도 용담해안도로를 따라 길게 만들어진 공원이다. 각종 조명시설을 설치해 해가 지면 어영공원의 야경을 감상하기 좋아 많은 관광객이 찾고 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/14/3053314_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2794667",
    "name": "사수항",
    "addr": "제주특별자치도 제주시 서해안로 319 (도두이동)",
    "lat": 33.5096,
    "lng": 126.47951,
    "seg": 0,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "사수항은 제주 국제공항 바로 뒤편에 있는 작은 항이다. 항구의 역할보다는 아름다운 일몰과 카페거리 등 인근 관광지로 더 유명하다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/47/3553747_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2794676",
    "name": "도두동 무지개해안도로",
    "addr": "제주 제주시 도두일동 1734",
    "lat": 33.50936,
    "lng": 126.47246,
    "seg": 0,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "도두동 무지개 해안도로는 공항에서 차로 10분 거리에 있는 이색 도로다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/01/2800201_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2738665",
    "name": "도두봉",
    "addr": "제주특별자치도 제주시 도두항길 4-17 (도두일동)",
    "lat": 33.5082,
    "lng": 126.4688,
    "seg": 0,
    "kind": "오름·산",
    "detour": "길가",
    "stayMin": 60,
    "desc": "도두봉은 제주공항 북쪽 도두동 해안가에 있는 오름으로, 경사가 완만하여 오르기 쉬운 편에 속한다. 남사면은 풀밭을 이루며 듬성듬성 해송이 자라고, 북사면은 삼나무와 낙엽수 등이 어우러져 숲을 이룬다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/14/3523614_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2794659",
    "name": "도두항",
    "addr": "제주특별자치도 제주시 도공로 2",
    "lat": 33.50614,
    "lng": 126.46499,
    "seg": 0,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "도두항은 용두암 해안도로와 이호테우 사이에 있는 방파제로, 관탈도와 추자도행 낚시 배들이 출항하는 곳으로 유명하다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/41/3553941_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2792565",
    "name": "이호테우 말 등대",
    "addr": "제주특별자치도 제주시 서해안로 58 (이호일동)",
    "lat": 33.50188,
    "lng": 126.45207,
    "seg": 0,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "이호테우 말 등대는 제주도 도심과 제일 가까운 이호테우해변에 자리 잡은 등대로 제주의 조랑말을 형상화하여 만든 등대이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/39/4145639_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3038062",
    "name": "제주이호랜드",
    "addr": "제주특별자치도 제주시 이호일동",
    "lat": 33.49966,
    "lng": 126.45506,
    "seg": 0,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "제주이호랜드는 제주올레길 17코스로 이호 테우해변과 인접한, 야자나무가 아름다운 공원이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/39/3038039_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T126448",
    "name": "이호테우해변",
    "addr": "제주특별자치도 제주시 도리로",
    "lat": 33.49739,
    "lng": 126.45314,
    "seg": 0,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "이호테우해변(이호해수욕장)은 조랑말 등대로 제주도 사진을 찍기 좋은 곳으로 붉은 조랑말과 흰색 조랑말은 극명하게 대조되는 색감이 이국적인 풍경을 선사한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/40/4096640_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2738683",
    "name": "연대포구",
    "addr": "제주특별자치도 제주시 외도이동",
    "lat": 33.495,
    "lng": 126.4267,
    "seg": 0,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "연대포구는 ‘마지리포’라고도 불린다. 이곳은 예전 제주 포구의 모습 그대로를 가장 잘 보존하고 있는 포구 중 하나다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/39/3553739_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T347233",
    "name": "월영사(제주)",
    "addr": "제주특별자치도 제주시 애월읍 하귀동남2길 40-16",
    "lat": 33.4778,
    "lng": 126.41401,
    "seg": 0,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "월영사는 한국불교 태고종 사찰로, 애월읍 상귀리 파군봉에 위치하고 있다. 월영사가 자리 잡고 있는 파군봉은 고려 시대 여몽연합군의 상륙부대를 맞아 삼별초가 항전했던 전적지다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/11/3477811_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T4063148",
    "name": "수산저수지",
    "addr": "제주특별자치도 제주시 애월읍 수산리",
    "lat": 33.47122,
    "lng": 126.38753,
    "seg": 0,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "수산저수지는 수산봉 기슭에 자리 잡고 있는 제주에서 보기 드문 큰 면적의 인공 저수지이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/34/4063134_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2714826",
    "name": "수산봉",
    "addr": "제주특별자치도 제주시 애월읍 수산리 산1-1",
    "lat": 33.4732,
    "lng": 126.385,
    "seg": 0,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "애월읍 수산리에 있는 수산봉은 소화산체이다. 동그란 형태의 분화구를 지니고 정상에 물이 고인 작은 연못이 있어 물메오름 혹은 정상에 봉수가 있어 수산봉이라고 불린다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/26/3527226_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T2738659",
    "name": "구엄포구",
    "addr": "제주특별자치도 제주시 애월읍 구엄리",
    "lat": 33.4843,
    "lng": 126.3764,
    "seg": 0,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "노을이 아름다운 애월 해안도로를 따라가다 보면 작고 아담한 구엄포구를 만난다. 구엄포구 바로 옆에는 제주의 옛 생활을 엿볼 수 있는 돌염전이 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/06/4105406_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2791501",
    "name": "애월해안도로",
    "addr": "제주특별자치도 제주시 애월읍 구엄리",
    "lat": 33.4825,
    "lng": 126.3754,
    "seg": 0,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "제주 공항에서 불과 10㎞ 정도 달리다 보면 아름답기로 소문난 애월해안도로를 만날 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/23/4145723_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2791433",
    "name": "고내포구",
    "addr": "제주특별자치도 제주시 애월읍 고내리 1111-4",
    "lat": 33.46703,
    "lng": 126.3379,
    "seg": 1,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "제주시 애월읍에 자리한 고내 포구는 에메랄드빛 제주 바다를 감상할 수 있는 애월읍 해안도로를 따라 달리다 보면 지나게 되는 작은 포구이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/20/3589220_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T126473",
    "name": "연화못(하가못)",
    "addr": "제주특별자치도 제주시 애월읍 하가로",
    "lat": 33.45472,
    "lng": 126.34751,
    "seg": 1,
    "kind": "공원·숲",
    "detour": "멀리 들어감(약 1.6km)",
    "stayMin": 30,
    "desc": "연꽃이 많은 연못이라는 뜻으로 지어진 연화못은 제주 유명한 명소인 더럭분교 인근에 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/92/3396892_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T3056625",
    "name": "애월한담공원",
    "addr": "제주특별자치도 제주시 애월읍 애월로 11",
    "lat": 33.46003,
    "lng": 126.31126,
    "seg": 1,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "애월읍 애월리에 있는 애월한담공원은 바다를 조망할 수 있는 해안가 공원이다. 공원에는 1992년 8월에 설치한 물허벅여인상이 있고, 제주의 에메랄드빛 바다를 한눈에 담을 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/01/3056601_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T2792599",
    "name": "한림항",
    "addr": "제주특별자치도 제주시 한림읍 한림해안로 192",
    "lat": 33.41909,
    "lng": 126.26257,
    "seg": 1,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "한림항은 한림에서 출발하여 비양도를 잇는 여객선이 있는 항구다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/65/3554865_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2799740",
    "name": "비양도선착장",
    "addr": "제주특별자치도 제주시 한림읍 한림해안로 192",
    "lat": 33.41906,
    "lng": 126.26256,
    "seg": 1,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "제주의 또 다른 섬으로 불리는 비양도는 날아온 섬이라는 뜻을 가지고 있으며, 우리나라에서 유일하게 탄생에 대한 역사적 문헌이 남아있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/68/3556268_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T127529",
    "name": "비양도",
    "addr": "제주특별자치도 제주시 한림읍 한림해안로 146",
    "lat": 33.41542,
    "lng": 126.26211,
    "seg": 1,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "비양도는 제주시 한림읍 앞바다에 있는 면적 약 0.5㎢의 화산섬이다. 섬 중앙에는 비양봉이 솟아 있고, 해안에는 화산탄과 ‘애기 업은 돌’ 등 화산 활동으로 만들어진 지형이 남아 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/98/3556298_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2704407",
    "name": "명월성지",
    "addr": "제주특별자치도 제주시 한림읍 명월리 2236",
    "lat": 33.40075,
    "lng": 126.26039,
    "seg": 1,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "제주시에 위치한 명월성지는 동쪽과 남쪽 및 서쪽에 각각 성문이 있었다. 성안에는 수량이 풍부한 샘이 있었고, 건물로는 객사, 별창, 군기고 등이 있었으나 지금은 하나도 남아 있지 않다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/29/4145929_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2792603",
    "name": "협재포구",
    "addr": "제주특별자치도 제주시 한림읍 협재리",
    "lat": 33.3989,
    "lng": 126.2426,
    "seg": 1,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "협재포구는 에메랄드빛 바다가 펼쳐지는 곳으로, 포구 옆에는 넓은 모래사장의 해수욕장이 있다. 포구 방파제 끝에는 작은 등대가 자리하고 있으며, 바다 건너편으로 비양도가 보여 아름다운 풍광을 자랑한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/75/3553775_image2_1.jpg",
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
    "id": "T129619",
    "name": "협재동굴",
    "addr": "제주특별자치도 제주시 한림읍 한림로 300",
    "lat": 33.38826,
    "lng": 126.23814,
    "seg": 1,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "협재동굴은 제주도의 대표적인 용암동굴이며 황금굴, 소천굴과 함께 제주도용암동굴지대를 이룬다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/97/3053797_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T129620",
    "name": "쌍용굴(한림공원)",
    "addr": "제주특별자치도 제주시 한림읍 한림로 300",
    "lat": 33.38787,
    "lng": 126.24183,
    "seg": 1,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "쌍용굴(쌍룡굴)은 황금굴, 소천굴, 만장굴과 더불어 제주도의 대표적인 용암동굴이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/47/3481247_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T2946074",
    "name": "금능포구",
    "addr": "제주특별자치도 제주시 한림읍 금능리",
    "lat": 33.3902,
    "lng": 126.2351,
    "seg": 1,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "금능포구는 활기찬 해수욕장과는 또 다른 분위기로 한적하고 평화로운 바다의 모습을 감상할 수 있는 곳이다. 작은 선박들이 드나드는 작은 포구로 아담한 느낌이 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/86/2947286_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3037793",
    "name": "금능돌담해변길",
    "addr": "제주특별자치도 제주시 한림읍 금능9길 24",
    "lat": 33.39031,
    "lng": 126.22906,
    "seg": 1,
    "kind": "해변",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "금능돌담해변길은 한림읍에 위치한 해안길로 탁 트인 바다와 돌담이 조화롭게 어우러진 올레 14코스 중 한 곳이다. 금능해수욕장에서 금능포구 쪽으로 해안을 따라 걸으면 돌담길을 만날 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/89/4109089_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T127860",
    "name": "금능석물원",
    "addr": "제주특별자치도 제주시 한림읍 한림로 176",
    "lat": 33.38546,
    "lng": 126.22674,
    "seg": 1,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "똑같이 생긴 하르방만 본 여행객들에게 제주 석물의 진수를 감상할 수 있게 하는 곳이 바로 금능석물원이다. 금능석물원은 40여 년을 돌하르방 제작에 힘쓴 장공익 명장이 조성한 공원이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/73/3053373_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2742297",
    "name": "월령포구",
    "addr": "제주특별자치도 제주시 한림읍 월령리 317-1",
    "lat": 33.37852,
    "lng": 126.2163,
    "seg": 1,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "월령포구는 4·3 사건 당시 청년들이 산으로 올라가는 것을 방지하기 위해 마을 향장이 이 일대를 청년들 손으로 일일이 쌓도록 하였다. 그렇게 만들어진 포구는 현재에도 많은 어선들이 이용하고 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/79/3553679_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2742357",
    "name": "월령 선인장군락지",
    "addr": "제주특별자치도 제주시 한림읍 월령리",
    "lat": 33.37803,
    "lng": 126.21571,
    "seg": 1,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "월령리의 선인장은 관상용으로 많은 종이 재배되고 있는 선인장류 중 유일한 자생종이다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/84/3399984_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2785869",
    "name": "판포포구",
    "addr": "제주특별자치도 제주시 한경면 판포리 2877-3",
    "lat": 33.36541,
    "lng": 126.19962,
    "seg": 2,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "제주 서쪽에 있는 판포포구는 스노클링 명소로 꼽힌다. 모래 바닥에 맑고 깨끗한 물빛 덕분에 신비로운 바닷속 풍경을 마음껏 눈에 담을 수 있기 때문이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/61/3352661_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2742307",
    "name": "싱계물공원",
    "addr": "제주특별자치도 제주시 한경면 신창리 1322-1",
    "lat": 33.34342,
    "lng": 126.17389,
    "seg": 2,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "제주시의 숨은 비경 중 하나로 선정되기도 했던 싱계물공원은 신창-풍차 해안이라는 이름으로 더 유명한 곳으로 주변의 풍력발전기들과 함께 이국적인 풍경을 보여준다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/70/4070570_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2663250",
    "name": "신창풍차해안도로",
    "addr": "제주특별자치도 제주시 한경면 한경해안로 485",
    "lat": 33.3431,
    "lng": 126.17213,
    "seg": 2,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "제주도 서쪽 끝을 따라 연결된 신창 풍차 해안도로는 해상풍력단지가 조성되어 있어 해안도로를 따라 줄지어 서 있는 풍차를 만날 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/32/4106532_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2742267",
    "name": "용수항",
    "addr": "제주특별자치도 제주시 한경면 용수리",
    "lat": 33.3233,
    "lng": 126.1664,
    "seg": 2,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "용수항은 제주시 한경면 용수리에 있는 작은 어항으로, 용수리포구 또는 용수포구라고도 불린다. 포구 앞바다에는 차귀도가 보인다. 포구 양쪽에는 마을을 지키는 뜻으로 세운 방사탑이 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/94/4145694_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T228864",
    "name": "절부암",
    "addr": "제주특별자치도 제주시 한경면 용수리",
    "lat": 33.3238,
    "lng": 126.1671,
    "seg": 2,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "제주시 한경면 용수리 포구에 사철나무, 후박나무, 동백나무 등 난대식물 군락을 이루고 있는 곳에 절부암이란 바위가 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/30/3555030_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2765233",
    "name": "용수성지",
    "addr": "제주특별자치도 제주시 한경면 용수1길 108",
    "lat": 33.32286,
    "lng": 126.16773,
    "seg": 2,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "제주시 한경면 용수리 해안은 성 김대건 안드레아 신부가 중국 상해에서 출발해 서해로 귀국하다가 표착한 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/02/3553802_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2752772",
    "name": "성김대건신부표착기념관",
    "addr": "제주특별자치도 제주시 한경면 용수1길 108",
    "lat": 33.32289,
    "lng": 126.16774,
    "seg": 2,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "이 곳은 한국 최초로 천주교를 널리 알리고자 했던 김대건신부의 의지가 담아 기념할 수 있게 만든 곳이다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/88/3396988_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2789652",
    "name": "순례자의 교회",
    "addr": "제주특별자치도 제주시 한경면 일주서로 3960-24",
    "lat": 33.3198,
    "lng": 126.18054,
    "seg": 2,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "순례자의 교회 제주 올레길 13코스에 위치한 교회로 가장 작은 교회라고 알려져 있다. 예배 시간이 정해지지 않고 방문객을 맞이하는 시설도 없이 조용한 명상과 묵상을 할 수 있게 마련된 예배당이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/52/3585352_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2704703",
    "name": "당산봉",
    "addr": "제주특별자치도 제주시 한경면 고산리",
    "lat": 33.30778,
    "lng": 126.17279,
    "seg": 2,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "당산봉은 세계지질공원 주요 명소인 곳으로, 올레 12코스의 끝자락에 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/84/3477884_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T3056663",
    "name": "엉알해안산책로",
    "addr": "제주특별자치도 제주시 한경면 노을해안로 1143",
    "lat": 33.30805,
    "lng": 126.16412,
    "seg": 2,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "제주 사투리로 엉은 벼랑과 절벽을 뜻하고, 알은 아래쪽이라는 의미를 가지고 있다. 엉알해안산책로는 절벽 아래에 자리 잡은 해안 산책로를 뜻한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/42/3056642_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2986689",
    "name": "제주고산리유적안내센터",
    "addr": "제주특별자치도 제주시 한경면 노을해안로 1100",
    "lat": 33.30412,
    "lng": 126.16621,
    "seg": 2,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "우리나라에서 가장 오래된 신석기 유적인 제주 고산리 유적을 알리고 보존하기 위해 2016년 건립한 안내센터다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/78/4114778_image2_1.jpg",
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
    "id": "T228859",
    "name": "수월봉과 차귀해안",
    "addr": "제주특별자치도 제주시 한경면 노을해안로 1013-70",
    "lat": 33.29409,
    "lng": 126.163,
    "seg": 2,
    "kind": "해변",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "수월봉은 해발 77m 높이의 제주 서부지역 조망봉이다. 특히 깎아 만든 듯한 수월봉 해안절벽은 동쪽으로 2㎞까지 이어져 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/38/3556238_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2738715",
    "name": "신도포구",
    "addr": "제주특별자치도 서귀포시 대정읍 신도리 3046-2",
    "lat": 33.2767,
    "lng": 126.1707,
    "seg": 2,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "제주 올레 12코스에 속한 신도포구는 도보 여행객들이 수려한 경치를 감상하며 걷기에 최적의 장소다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/58/4106558_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T4071128",
    "name": "뿔소라공원",
    "addr": "제주특별자치도 서귀포시 대정읍 신도리 3125-5",
    "lat": 33.27368,
    "lng": 126.17196,
    "seg": 2,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "주변에 장애물 하나 없이 탁 트인 바다 전망이 펼쳐지는 신도포구 옆 작은 공원에서 배를 타지 않고도 야생 남방큰돌고래를 만날 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/98/4070598_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2779522",
    "name": "고산일과해안도로",
    "addr": "제주특별자치도 서귀포시 대정읍 영락하동로 9-6",
    "lat": 33.2564,
    "lng": 126.20993,
    "seg": 2,
    "kind": "해안도로",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "고산일과해안도로는 차귀도항에서 신도리를 거쳐 일과 사거리에 이르는 약 12㎞의 해안도로이며, 해가 지는 방향에 있어 노을이 가장 아름다운 구간 중에 하나이며 '노을해안로'라고도 불린다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/27/3551727_image2_1.jpg",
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
    "id": "T1885754",
    "name": "가시오름",
    "addr": "제주 서귀포시 대정읍 동일리 1706",
    "lat": 33.247,
    "lng": 126.243,
    "seg": 2,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "가시오름은 서귀포시 대정읍 동일리에 있는 오름으로 옛날부터 오름 곳곳에 가시나무(물참나무)가 많이 자라고 있어 가시오름이라는 이름이 붙여졌다. 오름의 정상에는 남서쪽으로 벌어진 말굽형 분화구가 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/07/4113307_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2738761",
    "name": "동일리포구",
    "addr": "제주특별자치도 서귀포시 대정읍 동일하모로98번길 14-32",
    "lat": 33.22549,
    "lng": 126.24011,
    "seg": 2,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "동일리포구는 소규모 어항으로 분류되어있으며 동일리는 옛날엔 날 외라고 불리었다고 한다. 소금을 만드는 염전 터가 전해 내려오며 역사 유적과 함께 유서 깊은 마을이라고 알려진다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/01/3552201_image2_1.jpg",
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
    "id": "T2781327",
    "name": "운진항",
    "addr": "제주특별자치도 서귀포시 대정읍 하모리",
    "lat": 33.2095,
    "lng": 126.2583,
    "seg": 2,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "운진항은 대한민국 최남단 섬인 마라도와 청보리 축제로 유명한 가파도로 가는 여객선이 드나드는 항구다. 운진항에서 출발한 여객선은 10분이면 가파도, 25분이면 마라도에 도착한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/09/3551609_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1620883",
    "name": "하모해변",
    "addr": "제주특별자치도 서귀포시 대정읍 하모리",
    "lat": 33.21132,
    "lng": 126.26056,
    "seg": 2,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "모슬포와 가까운 곳에 있어 모슬포 해수욕장이라 불리기도 하는 하모해변은 과거에 해수욕장으로 이용되기도 하였으나, 모래 유실과 돌출된 암반 등에 의한 안전사고 우려가 높아 현재는 폐장된 상태이다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/22/3391622_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2715651",
    "name": "섯알오름",
    "addr": "제주특별자치도 서귀포시 대정읍 상모리 1618",
    "lat": 33.20418,
    "lng": 126.28155,
    "seg": 2,
    "kind": "오름·산",
    "detour": "길가",
    "stayMin": 60,
    "desc": "섯알오름은 송 오름의 세 알 오름 중 서쪽에 있는 것이다. 서귀포시 대정읍 상모리에 자리 잡고 있으며 서란봉, 알오름, 난봉으로도 불린다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/62/3383862_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T128640",
    "name": "알뜨르비행장 및 일본군 비행기 격납고",
    "addr": "제주특별자치도 서귀포시 대정읍 상모리",
    "lat": 33.2091,
    "lng": 126.2785,
    "seg": 2,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "알뜨르비행장 및 일본군 비행기 격납고는 제주 서남부의 넓은 들판에 자리한 근현대사 유적으로 일제강점기 중일전쟁의 전초기지로 조성된 군사시설이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/62/3024362_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T126672",
    "name": "송악산",
    "addr": "제주특별자치도 서귀포시 대정읍 송악관광로 421-1",
    "lat": 33.1989,
    "lng": 126.2903,
    "seg": 2,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "산방산의 남쪽, 가파도가 손에 잡힐 듯 보이는 바닷가에 불끈 솟은 산이 송악산이다. 99개의 작은 봉우리가 모여있어 일명 99봉이라고도 한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/55/3400255_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T2765245",
    "name": "송악산 진지동굴",
    "addr": "제주특별자치도 서귀포시 대정읍 상모리 238",
    "lat": 33.19909,
    "lng": 126.2935,
    "seg": 2,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "송악산 해안 절벽에 있는 인공 동굴로, 1945년 초 일본군이 연합군의 공격에 대비하거나 중국 침략을 목적으로 구축해 둔 동굴이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/22/3400222_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2715648",
    "name": "발자국화석공원",
    "addr": "제주특별자치도 서귀포시 대정읍 형제해안로 192",
    "lat": 33.21739,
    "lng": 126.29315,
    "seg": 3,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "발자국화석공원은 제주 서귀포시 대정읍에 위치한 상모리 해안에서 안덕면 사계리 해안에 걸쳐 분포하는 사람 및 동물발자국 화석산지로, 2005년 9월 8일 천연기념물로 지정됐다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/81/3024681_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2715650",
    "name": "사계해변",
    "addr": "제주특별자치도 서귀포시 안덕면 사계리 2147-35",
    "lat": 33.2285,
    "lng": 126.3088,
    "seg": 3,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "사계해변은 제주 서귀포시에 위치해 있다. ‘사계’란 해안을 따라 형성된 깨끗한 모래와 푸른 물이 어우러지는 명사 벽계를 일컫는 말이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/33/3035533_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T2742301",
    "name": "형제해안도로",
    "addr": "제주특별자치도 서귀포시 안덕면 사계리 3682",
    "lat": 33.23823,
    "lng": 126.31575,
    "seg": 3,
    "kind": "해안도로",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "형제해안도로는 대정읍 상모리 송악산에서 안덕면 사계리를 연결하는 도로이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/77/3552077_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2854521",
    "name": "산방산유채꽃밭",
    "addr": "제주특별자치도 서귀포시 안덕면 사계리",
    "lat": 33.24239,
    "lng": 126.31394,
    "seg": 3,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "산방산유채꽃밭은 산방산랜드 앞 공영주차장에서 찾아갈 수 있다. 산방산을 배경으로 한 유채꽃밭이 여러 군데 있으며 이중 선택하여 입장하면 된다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/53/4055053_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T127861",
    "name": "제주 서귀포 산방산",
    "addr": "제주특별자치도 서귀포시 안덕면 사계리",
    "lat": 33.2424,
    "lng": 126.314,
    "seg": 3,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "산방산은 제주 서남부 지역의 평탄한 지형 위에 우뚝 솟은 타원형의 돔형(dome) 화산으로 한라산, 성산일출봉과 함께 제주의 3대 산으로 불리며, 구름이 주위를 감싸 안으면 비가 내린다는 신비스러…",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/61/3536261_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T126443",
    "name": "화순금모래해수욕장",
    "addr": "제주특별자치도 서귀포시 안덕면 화순해안로",
    "lat": 33.24067,
    "lng": 126.3335,
    "seg": 3,
    "kind": "해변",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "화순금모래 해변은 검은 모래밭이 펼쳐진 곳으로 주변에 천혜의 자연조건을 가지고 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/52/3023852_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2738730",
    "name": "화순곶자왈 생태탐방숲길",
    "addr": "제주특별자치도 서귀포시 안덕면 화순서동로 151",
    "lat": 33.26351,
    "lng": 126.33238,
    "seg": 3,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "곶자왈은 화산활동으로 생긴 바윗덩어리들이 쪼개져 만들어진 요철 지형의 숲이다. 제주도에만 존재하며, 한라산을 중심으로 중산간 지대 여러 곳에 걸쳐 분포되어 있다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/90/3370590_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3026668",
    "name": "안덕 월라봉",
    "addr": "제주특별자치도 서귀포시 안덕면 감산리",
    "lat": 33.24364,
    "lng": 126.34977,
    "seg": 3,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "월라봉은 제주특별자치도 서귀포시 안덕면 감산리에 위치한 오름으로, 달이 떠오르는 모습을 닮아 이름 붙여졌으며 다래나무가 많아 다래오름이라고도 불린다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/50/3026650_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T126440",
    "name": "안덕계곡",
    "addr": "제주특별자치도 서귀포시 안덕면 감산리",
    "lat": 33.25733,
    "lng": 126.35291,
    "seg": 3,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "안덕계곡은 서귀포 안덕면의 감산리 마을을 지나 바다로 유입되는 창고천 하류에 형성된 계곡으로 한대오름 주위를 발원지로 한다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/10/3023810_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1945768",
    "name": "군산오름",
    "addr": "제주특별자치도 서귀포시 안덕면 창천리",
    "lat": 33.2532,
    "lng": 126.3707,
    "seg": 3,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "군산오름은 서귀포의 해안에 위치한 난드르마을을 병풍처럼 에워싸고 있는 오름이다. 난드르란 넓은 들판(대정)을 의미하는 말이다. 화산 쇄설성 퇴적층으로 이루어진 기생화산으로는 제주도에서 최대 규모다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/48/3035448_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2852643",
    "name": "대왕수천예래생태공원",
    "addr": "제주 서귀포시 상예동",
    "lat": 33.24775,
    "lng": 126.39662,
    "seg": 3,
    "kind": "공원·숲",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "대왕수천예래생태공원은 올레 8코스, 서귀포 상예동에 있는 습지공원이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/15/4064115_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T126439",
    "name": "천제연폭포",
    "addr": "제주특별자치도 서귀포시 천제연로 132",
    "lat": 33.25263,
    "lng": 126.41842,
    "seg": 3,
    "kind": "폭포",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "천제연 폭포는 한라산에서 시작된 중문천이 바다로 흐르면서 형성된 폭포로, 중문관광단지 내에 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/56/3552156_image2_1.jpg",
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
    "id": "T126464",
    "name": "여미지식물원",
    "addr": "제주특별자치도 서귀포시 중문관광로 93 (색달동)",
    "lat": 33.25205,
    "lng": 126.41457,
    "seg": 3,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "아름다운 땅이라는 뜻을 지닌 여미지식물원은 대형 온실을 중심에 두고 외부 정원과 실내 식물원으로 구성되어 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/81/3551581_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2858445",
    "name": "쉬리의언덕",
    "addr": "제주특별자치 서귀포시 색달동 3039-41",
    "lat": 33.24559,
    "lng": 126.40725,
    "seg": 3,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "쉬리의 언덕은 제주 중문단지 내 신라호텔과 파르나스호텔 사이 산책로에 위치한 아름다운 명소로, 1999년 개봉한 영화 ‘쉬리’의 마지막 장면이 촬영된 장소다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/19/4067819_image2_1.jpg",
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
    "id": "T778296",
    "name": "광명사(제주)",
    "addr": "제주특별자치도 서귀포시 중문상로17번길 51",
    "lat": 33.24902,
    "lng": 126.41903,
    "seg": 3,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "광명사는 제주 서귀포시 중문상로의 천제연폭포와 베릿네오름 사이에 있는 태고종 소속의 작은 사찰이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource_photo/16/3407116_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2796715",
    "name": "베릿네오름",
    "addr": "제주특별자치도 서귀포시 중문동 2314-2",
    "lat": 33.24745,
    "lng": 126.422,
    "seg": 3,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "베릿네 오름은 중문 관광단지의 천제연 계곡 동쪽에 있는 언덕 일대를 말하는 오름이다. 세 봉우리로 이루어져 각각 동오름, 섯오름, 만지섬오름으로 나누어 불린다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/97/4121397_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2781422",
    "name": "대포해안",
    "addr": "제주특별자치도 서귀포시 이어도로 36-30",
    "lat": 33.23799,
    "lng": 126.42605,
    "seg": 3,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "대포동에 있는 포구로, 대포동은 주상절리가 아름답게 펼쳐진 지삿개 해안과 약천사가 자리 잡고 있어 많은 관광객이 찾는 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/55/3550955_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T127053",
    "name": "대포주상절리",
    "addr": "제주특별자치도 서귀포시 이어도로 36-24 (중문동)",
    "lat": 33.2371,
    "lng": 126.4274,
    "seg": 3,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "막혔던 가슴이 탁트이도록 시원스레 부서지는 파도, 신이 다듬은 듯 정교하게 겹겹이 쌓은 검붉은 육모꼴의 돌기둥이 병풍처럼 둘러쳐져 있는 중문관광단지 동부지역 해안가의 주상절리대는 자연의 위대함과 …",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/61/3535261_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2738714",
    "name": "대포포구",
    "addr": "제주특별자치도 서귀포시 대포동",
    "lat": 33.2377,
    "lng": 126.4392,
    "seg": 3,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "대포포구는 제주도 서귀포시 대포동에 위치한 포구이다. 이곳은 월평마을의 아왜낭목에서 안덕 계곡의 대평 포구에 이르는 제주 올레 8코스 중간에 자리 잡고 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/26/3550926_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T127862",
    "name": "약천사(제주)",
    "addr": "제주특별자치도 서귀포시 이어도로 293-28 (대포동)",
    "lat": 33.24621,
    "lng": 126.44956,
    "seg": 3,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "약천사는 제주도 서귀포시의 명물로 불리는 대형 사찰로, 대한불교조계종 제10교구 본사인 은해사의 말사이다. 본래는 약수암이라는 작은 암자였으나, 인근에 유명한 약수터가 있어 약천사라는 이름이 붙었다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/06/4109106_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2854437",
    "name": "답다니수국밭",
    "addr": "제주특별자치도 서귀포시 월평로50번길 17-30 (월평동)",
    "lat": 33.24386,
    "lng": 126.46426,
    "seg": 3,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "답다니수국밭은 제주 서귀포시 월평동, 동병듸 버스정류장 근처에 위치한 아름다운 수국 명소로, 매년 수국 개화 시기에 맞춰 개방되는 정원이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource_photo/54/3545154_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2742257",
    "name": "월평포구",
    "addr": "제주특별자치도 서귀포시 말질로 462",
    "lat": 33.23445,
    "lng": 126.46346,
    "seg": 3,
    "kind": "포구",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "월평마을에 위치한 작고 아름다운 포구인 월평포구는 제주 올레길 7코스인 외돌개와 월평마을의 후반부 코스에 속해 있으며, 동시에 8코스의 시작점이기도 하다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/83/4146383_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2779517",
    "name": "강정포구",
    "addr": "제주특별자치도 서귀포시 말질로 291",
    "lat": 33.22713,
    "lng": 126.47501,
    "seg": 3,
    "kind": "포구",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "해외 휴양지 못지않게 아름다운 자연을 가진 제주도, 그중에서도 서귀포 남쪽 해안을 바라보는 강정포구는 풍광이 멋진 곳으로 알려졌다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/95/3552095_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T127050",
    "name": "강정천",
    "addr": "제주특별자치도 서귀포시 강정동",
    "lat": 33.2325,
    "lng": 126.489,
    "seg": 3,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "옛날부터 물이 많아 마을 이름이 물강(江) 물정(汀)인 서귀포시 최남단 마을로 깨끗함과 아름다움을 그대로 간직하고 있는 강정마을이 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource_photo/33/3392633_image2_1.jpg",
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
    "id": "T129276",
    "name": "숨도",
    "addr": "제주특별자치도 서귀포시 일주동로 8941",
    "lat": 33.25029,
    "lng": 126.53601,
    "seg": 4,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "숨도는 제주의 화산활동을 통해 크고 작은 구멍이 뚫려 있는 화산석 그 위에 자연 생태가 조성되는 신비롭고 경의로운 생육환경에 매료되어 이러한 제주 자연의 이야기를 전달하고 그 가치를 나누고자 문을…",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/99/4007099_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T126470",
    "name": "외돌개(제주)",
    "addr": "제주특별자치도 서귀포시 서흥동",
    "lat": 33.24026,
    "lng": 126.54622,
    "seg": 4,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "제주 올레길 7코스의 시작점인 외돌개는 바다에서 20m 높이로 솟아난 형상의 돌기둥이다. 바다 위에 홀로 우뚝 서있어 ‘외돌개’라는 이름이 붙여졌다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/75/3552175_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3013310",
    "name": "황우지선녀탕",
    "addr": "제주특별자치도 서귀포시 서홍동",
    "lat": 33.23945,
    "lng": 126.54892,
    "seg": 4,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "황우지 해안은 서귀포의 자연명소로 올레길 7코스에 속해 있으며 여름 물놀이, 스노클링 명소 및 포토스폿으로 알려져 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/36/3585236_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2615028",
    "name": "서귀포 하논분화구",
    "addr": "제주특별자치도 서귀포시 일주동로 8823",
    "lat": 33.25437,
    "lng": 126.54622,
    "seg": 4,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "하논마르는 한반도 유일의 마르형 분화구이다. 동서 방향으로 약 1.8㎞, 남북 방향으로 약 1.3㎞의 너비를 갖는 타원형 화산체로 분화구의 형태는 원형이며 해발 143.4m, 높이 88m이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/81/3025081_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1220821",
    "name": "세계조가비박물관",
    "addr": "제주특별자치도 서귀포시 태평로 284",
    "lat": 33.24742,
    "lng": 126.55166,
    "seg": 4,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "서양화 화가 명연숙 관장이 41여 년간 세계 각국에서 수집한 8,800여 종 개체 수 억 만점 이상의 신비하고 아름다운 오방색 조가비와 산호 그리고 동을 이용하여 세계 최초로 시도하는 새로운 형식…",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/04/4123704_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T129395",
    "name": "천지연 걸매생태공원",
    "addr": "제주특별자치도 서귀포시 서홍동 1207",
    "lat": 33.24993,
    "lng": 126.5551,
    "seg": 4,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "서귀포시 서홍동 천지연폭포 상류에 있는 걸매생태공원은 인간과 자연이 공존하는 생태도시의 표본이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/02/3391902_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T2767778",
    "name": "황우지해안열두굴",
    "addr": "제주특별자치도 서귀포시 서홍동",
    "lat": 33.242,
    "lng": 126.5607,
    "seg": 4,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "제주도 내에는 일제 강점기 말에 이르러 일본군이 만든 군사 시설을 심심치 않게 찾아볼 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/37/3399937_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T127048",
    "name": "문섬·섶섬·범섬·새섬",
    "addr": "제주특별자치도 서귀포시 남성중로 43 (서홍동)",
    "lat": 33.23979,
    "lng": 126.55827,
    "seg": 4,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "서귀포 앞바다에는 새섬, 문섬, 범섬, 섶섬은 천연기념물로 지정된 아름다운 섬으로 서귀포해양도립공원에 속해있다. 이 중 문섬, 범섬, 섶섬은 유네스코 생물 보전권 지역으로 등록되었다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/33/4065833_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T601489",
    "name": "서귀포해양도립공원",
    "addr": "제주특별자치도 서귀포시 남성중로 43 (서홍동)",
    "lat": 33.23979,
    "lng": 126.55827,
    "seg": 4,
    "kind": "공원·숲",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "제주특별자치도 서귀포시 해안을 중심으로 이루어진 해양 도립공원이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/87/3035387_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2932006",
    "name": "서귀포 패류화석산지",
    "addr": "제주특별자치도 서귀포시 남성중로 43 (서홍동)",
    "lat": 33.23979,
    "lng": 126.55827,
    "seg": 4,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "서귀포층의 패류 화석은 서귀포시 남서 해안 절벽에 있는 조개 종류의 화석을 말한다. 이 절벽에는 퇴적암층이 드러나 있고 거친 면이 현무암으로 덮여 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/68/4131168_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2822432",
    "name": "서귀진지",
    "addr": "제주특별자치도 서귀포시 솔동산로11번길 8-18 (서귀동)",
    "lat": 33.243,
    "lng": 126.5644,
    "seg": 4,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "서귀진지는 제주특별자치도 서귀포시 서귀동에 있는 조선 시대 군사시설의 터이다. 서귀진은 제주 해안을 방어하던 3성 9진 가운데 하나로, 당시 정의현에 속했다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/02/4146502_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2791505",
    "name": "서귀포항",
    "addr": "제주특별자치도 서귀포시 칠십리로72번길 14",
    "lat": 33.2363,
    "lng": 126.5666,
    "seg": 4,
    "kind": "포구",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "우리나라 최남단에 위치하는 이 서귀포항은 한라산이 있어 여름철을 제외한 대부분이 평온한 해상 기온을 유지하고 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/46/3550946_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2738724",
    "name": "자구리문화예술공원(자구리공원)",
    "addr": "제주특별자치도 서귀포시 칠십리로 120-12 (서귀동)",
    "lat": 33.24192,
    "lng": 126.5675,
    "seg": 4,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "제주의 아름다운 바다 풍광과 함께 작가들의 숨결이 느껴지는 작품을 감상하며 걷는 산책길 코스 중 하나다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/92/4113492_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3530411",
    "name": "정모시쉼터",
    "addr": "제주특별자치도 서귀포시 칠십리로 156-8 (서귀동)",
    "lat": 33.2449,
    "lng": 126.57063,
    "seg": 4,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "서귀포항 인근에 있는 정모시쉼터는 도민들이 사랑하는 여름 피서지로 정방폭포 상류, 울창한 숲속에 자리해있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/12/3530412_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1945578",
    "name": "소남머리",
    "addr": "제주특별자치도 서귀포시 칠십리로 145 (서귀동)",
    "lat": 33.24438,
    "lng": 126.56894,
    "seg": 4,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "소남머리는 서귀포시 송산동 해안에 있는 화산활동으로 형성된 주상절리 절벽으로 소낭머리라고도 부른다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/84/3477284_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T130682",
    "name": "서복전시관",
    "addr": "제주특별자치도 서귀포시 칠십리로 156-8",
    "lat": 33.2449,
    "lng": 126.57063,
    "seg": 4,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "중국 진나라 때 진시황의 불로장생의 꿈을 이루기 위해 불로초를 찾아 제주도로 왔다고 전해지는 서복을 기념하여 만든 전시관이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/84/4113484_image2_1.JPG",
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
    "id": "T2606690",
    "name": "왈종미술관",
    "addr": "제주특별자치도 서귀포시 칠십리로214번길 30",
    "lat": 33.2453,
    "lng": 126.57366,
    "seg": 4,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "왈종미술관은 제주도 서귀포시 정방폭포 입구에 자리한 사립 미술관이다. 이곳은 평생 동안 제주의 풍요로움과 아름다움을 화폭에 담아 온 이왈종 화백이 자신의 이름을 걸고 개관한 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/93/3548093_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T129405",
    "name": "소정방폭포",
    "addr": "제주특별자치도 서귀포시 칠십리로214번길 17-17 (동홍동)",
    "lat": 33.24518,
    "lng": 126.57696,
    "seg": 4,
    "kind": "폭포",
    "detour": "길가",
    "stayMin": 20,
    "desc": "소정방폭포는 제주도 서귀포시 제주올레 6코스에 있는 폭포이다. 소정방이라는 말은 정방폭포 옆의 작은 폭포라는 의미로 정방 폭포의 동쪽 570m 지점에 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/77/3384477_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2781401",
    "name": "소천지",
    "addr": "제주 서귀포시 보목동 1400",
    "lat": 33.23957,
    "lng": 126.59209,
    "seg": 4,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "보목 해안가에 있는 관광지로 마치 백두산 천지의 모습을 축소해 놓은 모습을 닮았다고 하여 소천지라 불린다. 제주올레 6코스에 포함되어 있어 올레길을 걷는 여행객들이 즐겨 찾는다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/92/3551992_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2781394",
    "name": "구두미포구",
    "addr": "제주특별자치도 서귀포시 보목동 1351",
    "lat": 33.2368,
    "lng": 126.5965,
    "seg": 4,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "구두미포구는 소형 보트들만 정박할 수 있는 작은 포구이다. 구두미포구가 있는 지역이 거북이의 머리와 꼬리를 닮았다고 해서 구두미라고 부른다. 이 포구는 제주올레 6코스로 소천지와 보목포구를 연결한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/76/3550576_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T129076",
    "name": "보목마을",
    "addr": "제주특별자치도 서귀포시 보목포로 46 (보목동)",
    "lat": 33.23922,
    "lng": 126.60676,
    "seg": 4,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "보목마을은 제주도 올레길 6코스의 쇠소깍과 외돌개의 사이에 위치한 작은 어촌 마을이다. 보목마을의 옛 이름은 ‘볼레낭개’로 ‘볼레낭(보리수 나무)이 우거진 갯마을’이라고 해서 붙여진 이름이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/70/4146870_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2738742",
    "name": "보목포구",
    "addr": "제주특별자치도 서귀포시 보목포로 46 (보목동)",
    "lat": 33.2383,
    "lng": 126.6082,
    "seg": 4,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "보목포구는 제주의 유명한 계절 음식인 자리물회가 유명한 곳이다. 자리돔이 제철인 매년 5월이 되면 보목포구에서 자리돔 축제가 열리기도 한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/92/3550692_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1918417",
    "name": "제지기오름",
    "addr": "제주특별자치도 서귀포시 보목동",
    "lat": 33.24199,
    "lng": 126.60957,
    "seg": 4,
    "kind": "오름·산",
    "detour": "길가",
    "stayMin": 60,
    "desc": "제지기오름은 남사면은 매우 가팔라서 곳곳이 벼랑져 있고, 숲이 덮힌 외관으로는 나타나지 않지만 안에 들면 곳곳에 바위가 서 있고 커다란 바위 등이 드러나 있다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/21/3527121_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T590415",
    "name": "감귤박물관",
    "addr": "제주특별자치도 서귀포시 효돈순환로 441",
    "lat": 33.27115,
    "lng": 126.60808,
    "seg": 5,
    "kind": "문화·역사",
    "detour": "멀리 들어감(약 2.1km)",
    "stayMin": 40,
    "desc": "서귀포 감귤 박물관은 제주 특산물인 감귤을 테마로 감귤의 세계를 한눈에 보고, 느끼고, 체험할 수 있도록 개관한 공립 전문 박물관이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/32/3411132_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T1918965",
    "name": "걸서악(걸세오름)",
    "addr": "제주특별자치도 서귀포시 남원읍 하례리 산 127-2",
    "lat": 33.28216,
    "lng": 126.61995,
    "seg": 5,
    "kind": "오름·산",
    "detour": "멀리 들어감(약 2.3km)",
    "stayMin": 60,
    "desc": "걸서악(걸세오름)은 산 모양이 마치 문을 걸어 잠그는 걸세(걸쇠) 모양으로 생겼다 하여 걸세오름이라 하고, 오름이 일대가 마치 살쾡이와 닮았다 하여 연유한 이름이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/12/3478012_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2740129",
    "name": "위미항",
    "addr": "제주특별자치도 서귀포시 남원읍 위미중앙로196번길 6-13",
    "lat": 33.27128,
    "lng": 126.66238,
    "seg": 5,
    "kind": "포구",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "위미항은 국가 어항으로 풍부한 수산자원을 보유한 연근해 어업의 근거지다. 제주에서 가장 포근하고 따뜻한 곳으로 봄에는 제주도에서 가장 먼저 벚꽃이 개화하는 곳이며 석양이 아름답기로도 유명하다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/57/3390157_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T2806115",
    "name": "제주동백수목원",
    "addr": "제주특별자치도 서귀포시 남원읍 태위로 288",
    "lat": 33.27574,
    "lng": 126.67822,
    "seg": 5,
    "kind": "공원·숲",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "제주동백수목원은 위미리 동백군락지를 일군 할머니의 증손자가 1977년부터 꺾꽂이로 정성스럽게 가꾼 둥근 수형의 애기동백나무 수백여 그루가 숲을 이루고 있는 수목원이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/38/3582838_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T3015651",
    "name": "태웃개",
    "addr": "제주특별자치도 서귀포시 남원읍 태위로398번길 57",
    "lat": 33.27064,
    "lng": 126.6909,
    "seg": 5,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "태웃개는 남원읍 위미리에 있는 곳으로 올레 5코스에 속해있다. 태우(떼배)를 매어두던 포구라고 하여 붙여진 명칭으로 종정포구라고도 불리며 용천수 담수장으로 많은 이들이 찾는다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/45/3015645_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T318339",
    "name": "선광사(제주)",
    "addr": "제주특별자치도 서귀포시 남원읍 태위로510번길 42",
    "lat": 33.27271,
    "lng": 126.69956,
    "seg": 5,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "제주도 서귀포시에 위치한 선광사는 한국불교태고종 사찰이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/29/3477329_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T2704447",
    "name": "당케포구",
    "addr": "제주특별자치도 서귀포시 표선면 민속해안로 566-9",
    "lat": 33.32505,
    "lng": 126.8458,
    "seg": 5,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "올레 4코스 출발 지점에 있는 당케포구는 제주에서 가장 넓은 면적의 백사장인 표선 해비치 해변에 있는 포구이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/92/3389992_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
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
    "id": "T3026734",
    "name": "표선소금막해변",
    "addr": "제주특별자치도 서귀포시 표선면 표선동서로 378-18",
    "lat": 33.33398,
    "lng": 126.84152,
    "seg": 6,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "제주 동남쪽에는 위치한 조용한 표선소금막해변은 은빛 모래사장이 펼쳐져 있다. 수심이 완만하고 수온은 따뜻해 아이들과 물놀이하기 좋아서 가족단위로 찾는 곳이라 아이들과 같이 온 가족들이 많다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/26/3026726_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T3013172",
    "name": "신천리 벽화마을",
    "addr": "제주특별자치도 서귀포시 성산읍 신천서로 5",
    "lat": 33.34418,
    "lng": 126.8498,
    "seg": 6,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "신천리는 바람이 머물다 가는 곳이라는 뜻의 바람코지라고 불릴 만큼 바람이 거세게 불어오는 해안 마을이다. 신천리 복지 회관에서 올레길 3코스 바닷가 방면으로 예쁜 벽화가 그려져 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/59/3013159_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T635701",
    "name": "신풍 신천 바다목장",
    "addr": "제주특별자치도 서귀포시 성산읍 일주동로 5417",
    "lat": 33.35597,
    "lng": 126.8638,
    "seg": 6,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "신풍 신천 바다목장은 제주올레 3코스가 지나는 곳으로, 너른 초지와 탁 트인 바다 풍경이 어우러진 명소이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/48/3401548_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T130723",
    "name": "김영갑갤러리두모악",
    "addr": "제주특별자치도 서귀포시 성산읍 삼달로 137",
    "lat": 33.37238,
    "lng": 126.85425,
    "seg": 6,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "갤러리두모악에는 제주를 매우 사랑하여 두모악에 잠든 김영갑의 20여 년간의 작품들이 전시되어 있다. 제주를 사랑하고 모든 열정과 영혼을 담아 제주를 담고자 했던 김영갑의 생애가 담긴 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/90/4132690_image2_1.jpg",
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
    "id": "T126465",
    "name": "혼인지",
    "addr": "제주특별자치도 서귀포시 성산읍 혼인지로 39-14",
    "lat": 33.41475,
    "lng": 126.89484,
    "seg": 6,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "삼성혈에서 태어난 탐라의 시조 고·양·부 세 신인이 수렵생활을 하며 지내다가 동쪽나라(벽랑국)에서 온 세 공주와 합동혼례를 올렸다는 조그마한 연못이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/52/3543052_image2_1.jpg",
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
    "id": "T126447",
    "name": "신양섭지해수욕장",
    "addr": "제주특별자치도 서귀포시 성산읍 섭지코지로 107",
    "lat": 33.43022,
    "lng": 126.92805,
    "seg": 6,
    "kind": "해변",
    "detour": "조금 들어감",
    "stayMin": 30,
    "desc": "섭지코지는 성산일출봉과 함께 제주도 동쪽의 대표 관광지로 코지는 바다로 돌출되어 나온 지형을 뜻하는 곶의 제주 방언이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/02/3024202_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T3559716",
    "name": "대수산봉",
    "addr": "제주특별자치도 서귀포시 성산읍 서성일로1168번길 89-17",
    "lat": 33.438,
    "lng": 126.9023,
    "seg": 6,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "성산읍 사무소 뒤편에 위치한 오름으로 전 사면이 완만하게 서너 개의 기복이 있다. 정상 부분에서 얕게 팬 타원형의 분화구가 존재한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/45/3559645_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T129072",
    "name": "신양마을",
    "addr": "제주특별자치도 서귀포시 성산읍 신양로 13",
    "lat": 33.43852,
    "lng": 126.91751,
    "seg": 6,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "신양마을은 가장 먼저 해가 뜨고 햇볕을 직선으로 받는 마을이라는 뜻으로 신양리라 하였다고 전해진다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/52/4068852_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2717330",
    "name": "유민 아르누보 뮤지엄",
    "addr": "제주특별자치도 서귀포시 성산읍 섭지코지로 107",
    "lat": 33.43353,
    "lng": 126.92467,
    "seg": 6,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "유민미술관은 2017년 6월 9일 개관한 국내 유일 아르누보 유리공예 미술관으로, 휘닉스 제주 섭지코지 내에 위치해 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/11/3548711_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3015172",
    "name": "졸띠유채밭",
    "addr": "제주특별자치도 서귀포시 성산읍 동류암로 8",
    "lat": 33.44973,
    "lng": 126.91925,
    "seg": 6,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "성산일출봉 근처 플레이스 캠프 바로 옆에 위치해 성산일출봉, 우도, 갈대밭이 한곳에서 보이는 제주 유일의 유채밭으로 유채꽃밭 주변을 돌아보는 승마체험까지 가능한 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/61/3013261_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T3317905",
    "name": "현애원",
    "addr": "제주특별자치도 서귀포시 성산읍 산성효자로114번길 131-1",
    "lat": 33.45608,
    "lng": 126.9084,
    "seg": 6,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "현애원은 제주도 성산일출봉 근처에 위치한 2만 평 규모의 정원이다. 벚꽃, 영산홍, 철쭉, 병솔나무, 해바라기, 수국 등 다양한 꽃이 만개한 정원을 감상할 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/32/3514132_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2798703",
    "name": "성산포성당",
    "addr": "제주특별자치도 서귀포시 성산읍 고성오조로 120",
    "lat": 33.45396,
    "lng": 126.91364,
    "seg": 6,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "성산포 성당은 1955년 공소가 설립되어 1973년 본당으로 승격된 성당이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/07/4170507_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2564158",
    "name": "광치기해변",
    "addr": "제주특별자치도 서귀포시 성산읍 고성리",
    "lat": 33.45151,
    "lng": 126.92464,
    "seg": 6,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "성산일출봉에서 섭지코지로 향하는 길목에 있는 광치기 해변은 제주올레 1코스의 마지막이자 2코스가 시작되는 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/00/4098400_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2798131",
    "name": "성산포JC공원",
    "addr": "제주특별자치도 서귀포시 성산읍 고성리",
    "lat": 33.4548,
    "lng": 126.9262,
    "seg": 6,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "성산포 JC공원은 성산 일출봉을 한눈에 볼 수 있는 광치기해변의 연장선에 있다. 바깥쪽으로는 걷기 좋은 산책로가 있고, 안쪽으로는 잔디가 깔린 초지가 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/86/3550586_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3081317",
    "name": "일출봉유채밭",
    "addr": "제주특별자치도 서귀포시 성산읍 성산리",
    "lat": 33.46025,
    "lng": 126.92817,
    "seg": 6,
    "kind": "오름·산",
    "detour": "길가",
    "stayMin": 60,
    "desc": "성산 일출봉 부근의 유채꽃 명소로 성산 일출봉과 광치기 해변 사이에 조성되어 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/41/4064241_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T126435",
    "name": "성산일출봉 [유네스코 세계자연유산]",
    "addr": "제주특별자치도 서귀포시 성산읍 일출로 284-12",
    "lat": 33.45808,
    "lng": 126.9415,
    "seg": 6,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "해발 180m인 성산 일출봉은 약 5,000년 전 제주도 수많은 분화구 중에서는 드물게 바닷속에서 수중폭발한 화산체이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource_photo/26/3052926_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T4054639",
    "name": "시인이생진시비거리",
    "addr": "제주 서귀포시 성산읍 성산리 305-1",
    "lat": 33.46703,
    "lng": 126.93595,
    "seg": 6,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "성산일출봉을 오른편에, 우도를 왼편에 두고 탁 트인 바다를 바라보며 시 한 편을 읽는 시간이 펼쳐지는 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/40/4054640_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T770036",
    "name": "성산포 해녀물질공연장",
    "addr": "제주특별자치도 서귀포시 성산읍 일출로 284-34",
    "lat": 33.46284,
    "lng": 126.93888,
    "seg": 6,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "성산포 해녀물질공연장은 실제 해녀들이 직접 공연하고 물에 들어가는 모습을 가까이서 만날 수 있어 색다르게 제주의 해녀를 만날 수 있는 공연이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/46/3024646_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2800664",
    "name": "제주 성산항",
    "addr": "제주특별자치도 서귀포시 성산읍 성산등용로 129-21",
    "lat": 33.47252,
    "lng": 126.92991,
    "seg": 6,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "성산항은 1968년 1월 연안항으로 지정되었다. 연안 화물 및 수산물 유통을 원활하게 하고 여객의 해상 교통 편의를 제공하고 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/00/3550600_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T129071",
    "name": "오조마을",
    "addr": "제주특별자치도 서귀포시 성산읍 오조로 85",
    "lat": 33.47016,
    "lng": 126.92289,
    "seg": 7,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "오조마을은 성산일출봉에 해가 뜨면 가장 먼저 빛을 받는다는 뜻에서 지명을 유래했다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/05/3552705_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2742256",
    "name": "오조포구",
    "addr": "제주특별자치도 서귀포시 성산읍 오조로80번길 47",
    "lat": 33.46305,
    "lng": 126.91959,
    "seg": 7,
    "kind": "포구",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "한적하고 조용한 마을에 위치한 오조포구는 바다 위로 성산 일출봉의 모습이 보이는 풍경이 아름다운 곳이다. ‘오조(吾照)’는 '일출봉에 해가 뜨면 제일 먼저 나를 비춘다'라는 의미이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/05/3552705_image2_1.jpg",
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
    "id": "T3057219",
    "name": "두산봉",
    "addr": "제주특별자치도 서귀포시 성산읍 시흥리",
    "lat": 33.48038,
    "lng": 126.88583,
    "seg": 7,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "두산봉은 서귀포시 성산읍 시흥리와 제주시 구좌읍 종달리에 걸쳐 있는 오름으로 기생화산이라고도 한다. 응회환으로 된 수중 분화구 내부에 이차적으로 생성된 화구구인 분석구를 가지고 있는 이중 화산체이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/16/3057216_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2779462",
    "name": "종달항(두문포항)",
    "addr": "제주특별자치도 제주시 구좌읍 종달리 484-10",
    "lat": 33.49655,
    "lng": 126.91066,
    "seg": 7,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "종달리 해안 도로는 봄과 여름 사이, 길을 따라 만개하는 수국 길로 유명하다. 하도리 해수욕장에서 왼쪽에 바다를 끼고 이 해안 도로를 따라 달리다 보면 자그마한 종달항과 해변이 나온다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/04/4067804_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2779457",
    "name": "종달리해변",
    "addr": "제주특별자치도 제주시 구좌읍 종달리",
    "lat": 33.4963,
    "lng": 126.9107,
    "seg": 7,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "‘종처럼 생긴 산(지미봉) 밑에 위치한다’라는 뜻을 가진 종달리해변은 넓은 모래 해변이 깔려있다. 비교적 잘 알려지지 않은 종달리해변은 조용하게 여행하고 싶은 사람들에게 추천하는 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/36/3553836_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2779454",
    "name": "종달리 수국길",
    "addr": "제주특별자치도 제주시 구좌읍 종달리",
    "lat": 33.5077,
    "lng": 126.9111,
    "seg": 7,
    "kind": "마을길",
    "detour": "길가",
    "stayMin": 20,
    "desc": "제주도 북동쪽 구좌읍에 자리한 조용한 마을 종달리에는 종달리 수국 길이라는 테마 거리가 형성되어 있다. 종달리는 공항에서 제주 동부를 향해 달리면 비자림을 지나 지미봉 자락에서 만나게 되는 마을이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/91/4113191_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2791450",
    "name": "성산세화해안도로",
    "addr": "제주특별자치도 제주시 구좌읍 종달리 112-1",
    "lat": 33.51006,
    "lng": 126.90651,
    "seg": 7,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "제주도 동쪽 끝자락의 해안을 따라 형성된 해안도로로, 구좌읍 세화리에서 서귀포시 성산읍 성산리까지 이어진다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/34/3355634_image2_1.jpg",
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
    "id": "T2704435",
    "name": "하도해변",
    "addr": "제주특별자치도 제주시 구좌읍 해맞이해안로 1973",
    "lat": 33.5135,
    "lng": 126.8988,
    "seg": 7,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "하도해변은 제주시 구좌읍 하도리의 해맞이해안로를 따라 자리한 해변이다. 넓은 백사장과 비교적 얕고 완만한 바다가 펼쳐져 있으며, 바다 건너 우도를 조망할 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource_photo/24/3591024_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T126445",
    "name": "제주 토끼섬 문주란 자생지",
    "addr": "제주특별자치도 제주시 구좌읍 문주란로",
    "lat": 33.5202,
    "lng": 126.90833,
    "seg": 7,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "문주란 자생지는 하도리 해안에서 50m쯤 떨어진 토끼섬에 위치해 있다. 섬 주변은 바위로 둘러싸여 있으며, 안쪽으로 형성된 모래땅에 문주란 군락이 형성되어 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/60/3554060_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T128796",
    "name": "별방진",
    "addr": "제주특별자치도 제주시 구좌읍 하도리 3354",
    "lat": 33.52621,
    "lng": 126.88439,
    "seg": 7,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "별방성은 1973년 4월 13일에 제주도 기념물로 지정되어 보호되고 있다. 별방성에 대해 '신증동국여지승람' 제주목 관방조에는 ‘별방성은 돌로 쌓았는데 둘레가 2,390자이고 높이는 7자이다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/06/3100106_image2_1.jpg",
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
    "id": "T1621077",
    "name": "세화해수욕장",
    "addr": "제주특별자치도 제주시 구좌읍 세화길",
    "lat": 33.52529,
    "lng": 126.86124,
    "seg": 7,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "제주올레 20코스를 걷다 보면 세화민속오일장과 해녀박물관 사이에 작은 해변인 세화해수욕장을 만날 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/79/4107979_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1621118",
    "name": "제주해녀항일운동기념탑",
    "addr": "제주특별자치도 제주시 구좌읍 해녀박물관길 26",
    "lat": 33.52247,
    "lng": 126.86398,
    "seg": 7,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "제주해녀항일운동기념탑은 제주해녀항일운동의 흔적과 저항 정신을 기리고 있는 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/07/3384607_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T3056401",
    "name": "감수굴 밭담길",
    "addr": "제주특별자치도 제주시 구좌읍 평대7길 34",
    "lat": 33.53103,
    "lng": 126.84327,
    "seg": 7,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "평대리 중동에 위치한 감수굴 밭담길은 고즈넉한 마을의 옛 정취 그대로의 풍경을 즐기며 산책하기 좋은 길이다. 평대리 중동마을회관에서 출발한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/87/3056387_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2723555",
    "name": "평대해변",
    "addr": "제주특별자치도 제주시 구좌읍 평대리 1994-20",
    "lat": 33.53321,
    "lng": 126.84059,
    "seg": 7,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "평대해변은 동쪽의 명소인 월정리해변과 세화해변 사이에 자리하고 있으며, 제주올레 20코스가 지나는 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/61/3396561_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T3071816",
    "name": "오저여",
    "addr": "제주특별자치도 제주시 구좌읍 행원리",
    "lat": 33.56145,
    "lng": 126.81428,
    "seg": 7,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "해안경관이 아름다운 오저여는 제주시 구좌읍 행원리에 위치한 일몰 명소로 월정리 해수욕장에서 행원 해수욕장을 조금 지난 곳에 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/00/3071800_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2837222",
    "name": "코난해변",
    "addr": "제주특별자치도 제주시 구좌읍 행원리",
    "lat": 33.55757,
    "lng": 126.81119,
    "seg": 7,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "코난 해변 또는 코난 비치로 알려져 있으며 월정리해수욕장에서 제주 동쪽 구좌방파제 근처에 위치해있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/06/3408206_image2_1.png",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1918639",
    "name": "월정리해변(월정리해수욕장)",
    "addr": "제주특별자치도 제주시 구좌읍 해맞이해안로 485",
    "lat": 33.55505,
    "lng": 126.79823,
    "seg": 7,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "제주도의 동쪽에 있는 마을인 월정리는 달이 머문다는 뜻의 이름을 가진 서정적인 풍경의 마을이다. 아름다운 에메랄드빛 바다가 한 폭의 그림처럼 펼쳐져 있고, 그 위에는 밝은 달이 비친다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/93/4075293_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2738701",
    "name": "월정리해안도로",
    "addr": "제주특별자치도 제주시 구좌읍 월정리 652-4",
    "lat": 33.55658,
    "lng": 126.79492,
    "seg": 7,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "월정리해안도로는 풍차와 애매랄드 빛 바다를 보며 드라이브를 즐기기 좋은 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/06/3553606_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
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
    "id": "T2027184",
    "name": "금룡사(제주)",
    "addr": "제주특별자치도 제주시 구좌읍 김녕로 148-11",
    "lat": 33.55394,
    "lng": 126.75359,
    "seg": 8,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "제주 금룡사는 1930년 김연화 보살님에 의해 설립된 염불당이 그 창사의 시초가 되었다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/36/3408136_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T3097805",
    "name": "떠오르길·김녕 바닷길",
    "addr": "제주특별자치도 제주시 구좌읍 김녕로1길 51-3",
    "lat": 33.55789,
    "lng": 126.74888,
    "seg": 8,
    "kind": "마을길",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "떠오르길은 에메랄드빛 바다 위 갈라진 초록 카펫의 바닷길에서 멋진 사진을 남길 수 있는 명소이다. 이 길은 제주도 해녀들이 물질을 쉽게 할 수 있도록 인공으로 만든 바닷길이라고 한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/47/4054647_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2778905",
    "name": "해맞이해안로",
    "addr": "제주특별자치도 제주시 구좌읍 김녕리",
    "lat": 33.55042,
    "lng": 126.74273,
    "seg": 8,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "제주 동쪽 해가 뜨는 방향의 해안도로라는 의미의 해맞이해안로는 제주시 구좌읍 김녕리에서 서귀포시 성산읍 오조리까지 해안을 따라 조성된 약 27.8㎞의 도로이다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/89/3555389_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T129400",
    "name": "김녕해수욕장",
    "addr": "제주특별자치도 제주시 구좌읍 구좌해안로 237",
    "lat": 33.55721,
    "lng": 126.73655,
    "seg": 8,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "하늘에서 바라본 모습이 한문 평(平) 자를 이룬 모양을 하고 있어 김녕이라고 불리는 김녕마을에 있는 해수욕장이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/80/4107980_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2781326",
    "name": "김녕항",
    "addr": "제주특별자치도 제주시 구좌읍 김녕항1길 50-13",
    "lat": 33.56,
    "lng": 126.7375,
    "seg": 8,
    "kind": "포구",
    "detour": "조금 들어감",
    "stayMin": 15,
    "desc": "제주 바다를 떠올리면 에메랄드빛 예쁜 바다를 상상하기 마련이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/58/3555158_image2_1.jpg",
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
    "id": "T1928421",
    "name": "다려도",
    "addr": "제주특별자치도 제주시 조천읍 북촌리",
    "lat": 33.5572,
    "lng": 126.69532,
    "seg": 8,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "섬의 모습이 물개를 닮았다고 해서 달서도라고도 한다. 제주도 북부 끝의 북촌리 마을 해안에서 400m 정도 거리의 앞바다에 떠 있는 무인도이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/99/3565199_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2661523",
    "name": "북촌마을 4·3길",
    "addr": "제주특별자치도 제주시 조천읍 북촌3길 3",
    "lat": 33.54602,
    "lng": 126.68868,
    "seg": 8,
    "kind": "마을길",
    "detour": "길가",
    "stayMin": 20,
    "desc": "북촌마을은 제주시 조천읍 동쪽 끝에 자리한 해변 마을이다. 일제강점기에는 치열한 항일운동이 펼쳐졌고, 해방 이후에는 주민 자치 활동이 매우 활발했던 곳이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/80/3069280_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T3061676",
    "name": "너븐숭이 4.3기념관",
    "addr": "제주특별자치도 제주시 조천읍 북촌3길 3",
    "lat": 33.54601,
    "lng": 126.68866,
    "seg": 8,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "너븐숭이 4.3기념관은 2009년 조천읍 북촌리에 건립된 기념관으로, 제주 4.3 희생자들을 위로하고 교육장으로 활용하기 위해 조성되었다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/46/3061646_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T128777",
    "name": "돌하르방미술관",
    "addr": "제주특별자치도 제주시 조천읍 북촌서1길 70",
    "lat": 33.53957,
    "lng": 126.68965,
    "seg": 8,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "돌하르방미술관은 제주시 조천읍에 위치한 미술관이다. 이곳은 제주 토박이 김남흥 원장이 15년 이상의 세월 동안 개인의 힘으로 일구어온 생명과 평화의 공원이자 문화와 예술을 담은 공원이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/99/3077599_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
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
    "id": "T126451",
    "name": "함덕해수욕장 (함덕 서우봉 해변)",
    "addr": "제주특별자치도 제주시 조천읍 조함해안로 519-10",
    "lat": 33.54387,
    "lng": 126.66834,
    "seg": 9,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "제주올레 19코스를 걷다 보면 에메랄드빛 보석을 품고 있는 함덕해수욕장을 만날 수 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/00/3354600_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T129402",
    "name": "방사탑(제주)",
    "addr": "제주특별자치도 제주시 조천읍 신흥로1길 25",
    "lat": 33.54747,
    "lng": 126.65052,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "부정과 악의 출입을 막아 마을을 편안하게 하고자 쌓은 신앙 대상물로, 마을의 어느 한 방위에 불길한 징조가 보이거나 지형의 기가 허한 곳에 마을 공동으로 쌓아 올린 돌탑이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/51/4114051_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T2789378",
    "name": "제주신흥해수욕장",
    "addr": "제주특별자치도 제주시 조천읍 조함해안로 273-35",
    "lat": 33.55195,
    "lng": 126.64853,
    "seg": 9,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "나만 알고 싶은 프라이빗 해수욕장을 찾는다면 제주 동쪽 조천읍에 있는 신흥해수욕장을 추천한다. 제주 올레길 19코스에 있으며 ‘민만 아는 작은 해변이지만 있을 건 다 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/48/4114048_image2_1.JPG",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3056205",
    "name": "관곶",
    "addr": "제주특별자치도 제주시 조천읍 조함해안로 217-1",
    "lat": 33.55322,
    "lng": 126.64407,
    "seg": 9,
    "kind": "바위·절벽",
    "detour": "길가",
    "stayMin": 20,
    "desc": "제주 조천읍 신흥리에 있는 관곶은 일몰 명소로 알려진 관광지이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/34/4054634_image2_1.jpg",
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
    "id": "T3057244",
    "name": "조천만세동산",
    "addr": "제주특별자치도 제주시 조천읍 조천리",
    "lat": 33.5405,
    "lng": 126.64221,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "조천읍 조천리에 있는 조천만세동산은 제주의 3대 항일운동 중 하나인 조천만세운동이 일어났던 장소에 세워진 기념공원이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/35/3057235_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T1621032",
    "name": "평화통일 불사리탑",
    "addr": "제주특별자치도 제주시 조천읍 일주동로 884",
    "lat": 33.53193,
    "lng": 126.63623,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "평화통일 불사리탑은 반구형으로 건립한 불교사원으로 1998년 8월 15일 완공되었다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/18/3384918_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T1621045",
    "name": "신촌향사",
    "addr": "제주특별자치도 제주시 조천읍 신촌5길 27",
    "lat": 33.53651,
    "lng": 126.62067,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "신촌향사는 조선시대 마을의 공무를 처리하던 곳이었다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/44/3555044_image2_1.jpg",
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
    "id": "T129455",
    "name": "제주 삼양동 유적",
    "addr": "제주특별자치도 제주시 선사로2길 13",
    "lat": 33.52327,
    "lng": 126.58778,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "제주 삼양동 유적은 청동기부터 초기 철기시대의 해안평탄대지에 많은 사람들이 모여 큰 마을을 이루고 살았던 마을 유적이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/22/4096622_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T129401",
    "name": "삼양해수욕장",
    "addr": "제주특별자치도 제주시 삼양이동",
    "lat": 33.5255,
    "lng": 126.58524,
    "seg": 9,
    "kind": "해변",
    "detour": "길가",
    "stayMin": 30,
    "desc": "삼양해수욕장은 관광객들에게 잘 알려지지 않은 해변이다. 상대적으로 소박하며, 물이 깨끗하고 고운 모래가 특징이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/20/3039520_image2_1.jpeg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T3530351",
    "name": "샛도리물",
    "addr": "제주특별자치도 제주시 삼양일동",
    "lat": 33.5291,
    "lng": 126.5892,
    "seg": 9,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "제주 삼양해수욕장에서 산책로를 따라 동쪽으로 걸으면 담수와 바닷물이 만나는 천연 풀장 샛도리물이 나타난다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/57/3530357_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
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
    "id": "T2798892",
    "name": "화북포구",
    "addr": "제주특별자치도 제주시 화북1동",
    "lat": 33.52551,
    "lng": 126.56455,
    "seg": 9,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "화북포구는 시가 있는 등대길로 이름을 알린 포구이다. 다른 포구와 다르게 등대 끝까지 방파제를 따라 시를 만날 수 있는데, 학생들이 등대, 포구, 바다와 관련된 시를 포구 끝까지 만들어 두었다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/93/3555293_image2_1.jpg",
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
    "id": "T127055",
    "name": "사라봉(모충사) 의병항쟁기념탑",
    "addr": "제주특별자치도 제주시 사라봉길 75",
    "lat": 33.51617,
    "lng": 126.54705,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "제주항 위로 보이는 사라봉에 오르면 제주성내를 한눈에 굽어볼 수 있다.",
    "tip": "",
    "photo": "http://tong.visitkorea.or.kr/cms/resource/89/3400689_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T316058",
    "name": "보림사(제주)",
    "addr": "제주특별자치도 제주시 사라봉동길 61",
    "lat": 33.51748,
    "lng": 126.54628,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "보림사는 1957년에 창건되었으며 제주 사라봉 입구에 자리 잡고 있다. 절에는 대웅전, 법당, 천왕문, 보림사 부도, 보림사 탑 등이 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/12/3477912_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T126459",
    "name": "모충사",
    "addr": "제주특별자치도 제주시 건입동",
    "lat": 33.51611,
    "lng": 126.54551,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "모충사는 제주특별자치도 제주시 건입동 사라봉 공원에 자리한 사당으로, 제주 의병항쟁과 항일운동에 참여한 인물들, 그리고 나눔과 구휼을 실천한 김만덕을 기리기 위해 조성되었다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/24/3555224_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1069292",
    "name": "별도봉",
    "addr": "제주특별자치도 제주시 선반로 화북일동",
    "lat": 33.5192,
    "lng": 126.5531,
    "seg": 9,
    "kind": "오름·산",
    "detour": "조금 들어감",
    "stayMin": 60,
    "desc": "별도봉은 화북악이라고 부르는 곳으로 제주항과 제주 앞바다가 한눈에 내려다보이는 오름이다. 별도봉은 화산 쇄설성(碎屑性) 퇴적암과 용암으로 이루어진 기생화산으로 화북일동의 동쪽 해안에 자리하고 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/05/3527105_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2791511",
    "name": "제주항",
    "addr": "제주특별자치도 제주시 임항로 111",
    "lat": 33.52004,
    "lng": 126.53423,
    "seg": 9,
    "kind": "포구",
    "detour": "길가",
    "stayMin": 15,
    "desc": "제주항은 제주 국제공항에서 차로 약 15분 거리에 떨어져 있는 국제 무역항으로, 제주도의 무역, 물류, 여객 수송의 역할을 모두 전담하는 주요 항구이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/13/3554913_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T1069322",
    "name": "산지천",
    "addr": "제주특별자치도 제주시 건입동",
    "lat": 33.51618,
    "lng": 126.52995,
    "seg": 9,
    "kind": "공원·숲",
    "detour": "길가",
    "stayMin": 30,
    "desc": "산지천은 한라산 부근에서 제주시 도심을 관통하여 제주시 최대의 재래시장인 동문시장 옆을 흘러 제주항까지 흐르는 하천이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/75/4074275_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T128641",
    "name": "제주목 관아",
    "addr": "제주특별자치도 제주시 관덕로 25",
    "lat": 33.51367,
    "lng": 126.52205,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "조선시대 제주지방 통치의 중심지였던 제주목 관아[濟州牧 官衙]는 지금의 관덕정을 포함하는 주변 일대에 분포해 있었으며, 이미 탐라국시대부터 성주청 등 주요 관아 시설이 있었던 곳으로 추정되고 있다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/65/4074265_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T126460",
    "name": "관덕정(제주)",
    "addr": "제주특별자치도 제주시 관덕로 19",
    "lat": 33.51326,
    "lng": 126.52196,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "제주도 내에서 오래된 건축물 중의 하나인 보물 관덕정은 조선 시대 세종 30년(1448)에 목사 신숙청이 사졸들을 훈련하고 상무 정신을 함양할 목적으로 이 건물을 세웠다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/84/4074284_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T129403",
    "name": "복신미륵",
    "addr": "제주특별자치도 제주시 동한두기길 7-6 (용담일동)",
    "lat": 33.51553,
    "lng": 126.51543,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "길가",
    "stayMin": 40,
    "desc": "제주의 복신미륵은 한 쌍의 미륵으로 조선시대에 쌓은 제주성을 중심으로 동쪽에 있는 것은 동자복, 서쪽에 있는 것은 서자복이라고 한다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/42/3555142_image2_1.jpg",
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
  },
  {
    "id": "T2738705",
    "name": "용담해안도로",
    "addr": "제주특별자치도 제주시 서해안로 687-8 (용담이동)",
    "lat": 33.51555,
    "lng": 126.51209,
    "seg": 9,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "용두암부터 도두봉까지 이어지는 6㎞의 해안도로로, 제주도민들이 즐겨 찾는 드라이브 코스다. 특히 밤에 더욱 화려한 빛을 발한다. 올레 17코스 중 일부다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/29/3556229_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  },
  {
    "id": "T3061701",
    "name": "용두암해안도로",
    "addr": "제주특별자치도 제주시 서해안로 687-8 (용담이동)",
    "lat": 33.51555,
    "lng": 126.51209,
    "seg": 9,
    "kind": "해안도로",
    "detour": "길가",
    "stayMin": 15,
    "desc": "용두암 해안도로는 용두암에서부터 도두봉까지 제주공항 북쪽의 해안을 따라 이어지는 해안도로로, 제주도민들과 관광객들이 즐겨 찾는 드라이브 코스이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/94/3061694_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T2778044",
    "name": "전농로 벚꽃거리",
    "addr": "제주특별자치도 제주시 삼도일동",
    "lat": 33.5044,
    "lng": 126.5163,
    "seg": 9,
    "kind": "바위·절벽",
    "detour": "조금 들어감",
    "stayMin": 20,
    "desc": "제주공항에서 자동차로 10분이면 도착할 수 있는 전농로는 하늘을 가득 메운 벚꽃터널이 인상적인 벚꽃길이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/66/3523366_image2_1.jpg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제3유형",
      "url": "https://www.kogl.or.kr/info/licenseType3.do"
    }
  },
  {
    "id": "T127743",
    "name": "제주향교",
    "addr": "제주특별자치도 제주시 서문로 43",
    "lat": 33.51113,
    "lng": 126.51582,
    "seg": 9,
    "kind": "문화·역사",
    "detour": "조금 들어감",
    "stayMin": 40,
    "desc": "제주향교는 훌륭한 유학자의 위패를 모시고 제사를 지내며 지방민의 교육과 교화를 위해 설립된 고려·조선시대의 국립 교육기관이자 제주의 학교이다.",
    "tip": "",
    "photo": "https://tong.visitkorea.or.kr/cms/resource/43/4072143_image2_1.jpeg",
    "credit": {
      "author": "한국관광공사",
      "license": "공공누리 제1유형",
      "url": "https://www.kogl.or.kr/info/licenseType1.do"
    }
  }
];
