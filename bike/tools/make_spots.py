"""쉬어 가기 좋은 곳(bike/spots.js)을 구간마다 20곳 넘게 늘립니다. 한 번 돌려 두면 다시 돌릴 일이 거의 없습니다.

왜 (2026-12-07 사용자와 정함):
  구간마다 4~7곳뿐이라 고를 거리가 적었습니다. 많을수록 선택지가 넓어지니 구간마다 20곳 넘게 둡니다.
  - 자연경관 위주의 관광지(12)·문화시설(14)만. 카페·음식점은 광고처럼 보일 수 있어 넣지 않습니다(기존 카페도 뺌).
  - 자전거로 갈 수 있게 자전거길에서 1.5km 안. 그래도 20곳이 안 되는 구간만 3km 까지 넓힙니다.
  - 사진이 있는 곳만. 사진은 공공누리 제1유형(출처 표시)과 제3유형(출처 표시 + 변경 금지)만 씁니다.
    제3유형은 사진을 자르거나 고치면 안 되므로 화면에서 원본 비율 그대로 보여 줍니다.
  - 구간마다 많아야 30곳 (자연 → 역사 → 문화시설 → 체험 순, 같은 순위면 길에서 가까운 곳).

자료: 공공데이터포털 한국관광공사 국문 관광정보 서비스(TourAPI) 위치 기반 목록·공통 정보.
  이름·주소·위치·사진·소개(줄임)가 TourAPI 값입니다. 분류(kind)·들르는 길(detour)·쉬는 시간(stayMin)은 규칙으로 정한 값입니다.
  새로 넣은 곳의 라이더 한마디(tip)는 비워 둡니다(지어내지 않으려고).

사용 (저장소 맨 위 폴더에서, api/.env 에 TOUR_API_KEY 가 있어야 함):
  api/.venv/Scripts/python bike/tools/make_spots.py
  node supabase/make_seed_bike.js .          ← DB 에 넣을 seed_bike.sql 도 다시 만듦
"""

import html
import json
import math
import re
import time
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
SPOTS_JS = REPO / "bike" / "spots.js"
LIST_URL = "https://apis.data.go.kr/B551011/KorService2/locationBasedList2"
DETAIL_URL = "https://apis.data.go.kr/B551011/KorService2/detailCommon2"

NEAR_KM = 1.5        # 자전거길에서 이 안쪽
FAR_KM = 3.0         # 20곳이 안 되는 구간만 여기까지
MIN_PER_SEG = 20
MAX_PER_SEG = 30
SAMPLE_EVERY = 7     # 길 좌표(약 300m 간격) 7개마다 한 번 묻기 = 약 2km
CONTENT_TYPES = ("12", "14")                     # 관광지, 문화시설
GROUP_RANK = {"NA": 0, "HS": 1, "VE": 2}  # 분류 체계 1단계: 자연 · 역사 · 문화시설 (체험 EX 는 대부분 영업장이라 뺌)
LICENSES = {
    "Type1": ("공공누리 제1유형", "https://www.kogl.or.kr/info/licenseType1.do"),
    "Type3": ("공공누리 제3유형", "https://www.kogl.or.kr/info/licenseType3.do"),
}
# 이름에 이 낱말이 있으면 뺌 (가게·숙소는 광고처럼 보일 수 있어서)
SHOP_WORDS = ("카페", "커피", "식당", "맛집", "펜션", "호텔", "리조트", "마트", "쇼핑", "면세", "베이커리", "아울렛",
              "책방", "족욕", "농원", "농장", "잠수함", "유람선", "미로", "레포츠", "체육공원", "해수랜드", "테마파크")
# 낱말로 거르기 어려운 영업장(입장료를 받는 놀이·전시 시설 등). 규칙을 늘리기보다 이름을 한 줄씩 더합니다
NOT_SCENIC = {"고스트타운", "액티브파크 제주", "아쿠아플라넷 제주", "빛의 섬 루미버스", "씬오브제주", "코코컬처클럽",
              "도시해녀", "제주에너지누리마당", "안의울림", "책약방", "초콜릿 박물관"}

# 이름 낱말 → 분류 (기존 spots.js 의 분류 이름과 같게). 위에서부터 먼저 맞는 것
KIND_RULES = [
    (("해안도로",), "해안도로"),
    (("해수욕장", "해변", "해안", "모래"), "해변"),
    (("폭포",), "폭포"),
    (("천", "계곡", "내"), "공원·숲"),
    (("오름", "봉", "산"), "오름·산"),
    (("포구", "항", "등대"), "포구"),
    (("바위", "절벽", "굴", "동굴", "주상절리", "용암", "코지", "곶"), "바위·절벽"),
    (("숲", "공원", "곶자왈", "정원", "수목원", "습지", "연못", "못"), "공원·숲"),
    (("올레", "마을", "길"), "마을길"),
]
STAY_MIN = {"해안도로": 15, "해변": 30, "폭포": 20, "오름·산": 60, "포구": 15, "바위·절벽": 20, "공원·숲": 30, "마을길": 20, "문화·역사": 40}


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians(33.4)))


# ---------------------------------------------------------------- 규칙 (테스트: bike/tests/test_make_spots.py)

def kind_of(title: str, group: str) -> str:
    """문화시설·역사는 이름과 관계없이 '문화·역사', 자연은 이름 낱말로 고르고 못 고르면 '바위·절벽'."""
    if group in ("HS", "VE"):
        return "문화·역사"
    for words, kind in KIND_RULES:
        if any(w in title for w in words):
            return kind
    return "바위·절벽"


def detour_of(route_km: float) -> str:
    if route_km <= 0.3:
        return "길가"
    return "조금 들어감" if route_km <= NEAR_KM else f"멀리 들어감(약 {route_km:.1f}km)"


def short_desc(overview: str, limit: int = 110) -> str:
    """TourAPI 소개글 → 한두 문장. 태그·줄바꿈을 지우고 문장 단위로 limit 글자 안에서 자릅니다."""
    text = re.sub(r"<[^>]+>", " ", html.unescape(overview or ""))
    text = re.sub(r"\s+", " ", text).strip()
    out = ""
    for sentence in re.split(r"(?<=[.!?])\s+", text):
        if len(out) + len(sentence) > limit:
            break
        out = f"{out} {sentence}".strip()
    return out or (text[: limit - 1] + "…" if len(text) > limit else text)


def usable(item: dict) -> bool:
    """사진이 있고(1·3유형), 자연·역사·문화시설이고, 가게·영업장이 아닌 곳."""
    return (bool(item.get("firstimage")) and item.get("cpyrhtDivCd") in LICENSES
            and item.get("lclsSystm1") in GROUP_RANK and item.get("title", "").strip() not in NOT_SCENIC
            and not any(w in item.get("title", "") for w in SHOP_WORDS))


def pick_for_segment(cands: list[dict], have: int) -> list[dict]:
    """한 구간의 후보 → 넣을 곳. 1.5km 안을 먼저, 이미 있는 곳과 합쳐 20곳이 안 되면 3km 까지. 많아야 30곳."""
    order = sorted(cands, key=lambda c: (GROUP_RANK[c["lclsSystm1"]], c["route_km"]))
    near = [c for c in order if c["route_km"] <= NEAR_KM]
    if have + len(near) < MIN_PER_SEG:
        far = [c for c in order if NEAR_KM < c["route_km"] <= FAR_KM]
        near += far[: MIN_PER_SEG - have - len(near)]
    return near[: max(0, MAX_PER_SEG - have)]


# ---------------------------------------------------------------- TourAPI 부르기

def tour_key() -> str:
    return re.search(r"^TOUR_API_KEY=(.*)$", (REPO / "api" / ".env").read_text(encoding="utf-8"), re.M).group(1).strip()


def get_json(url: str, params: dict) -> dict:
    import httpx  # api/.venv 에 있는 것

    for attempt in range(3):  # 공용 서버라 가끔 늦거나 끊김
        try:
            return httpx.get(url, params=params, timeout=20).json()["response"]["body"]
        except Exception as e:  # 응답에 키가 섞일 수 있어 종류만 남김
            print(f"  다시 시도 ({type(e).__name__})", flush=True)
            time.sleep(2)
    return {}


def nearby(key: str, lat: float, lng: float, ctype: str) -> list[dict]:
    items, page = [], 1
    while True:
        body = get_json(LIST_URL, {"serviceKey": key, "MobileOS": "ETC", "MobileApp": "jejubike", "_type": "json",
                                   "mapX": str(lng), "mapY": str(lat), "radius": str(int(FAR_KM * 1000)),
                                   "contentTypeId": ctype, "arrange": "E", "numOfRows": "100", "pageNo": str(page)})
        got = (body.get("items") or {}).get("item") or []
        items += [got] if isinstance(got, dict) else got
        if not body or page * 100 >= int(body.get("totalCount") or 0):
            return items
        page += 1


def overview(key: str, content_id: str) -> str:
    body = get_json(DETAIL_URL, {"serviceKey": key, "MobileOS": "ETC", "MobileApp": "jejubike", "_type": "json",
                                 "contentId": content_id})
    got = (body.get("items") or {}).get("item") or [{}]
    return (got[0] if isinstance(got, list) else got).get("overview", "")


# ---------------------------------------------------------------- 만들기

def load_js_array(path: Path, name: str):
    src = path.read_text(encoding="utf-8")
    start = src.index(f"const {name} = ") + len(f"const {name} = ")
    return src, json.loads(src[start: src.index("];", start) + 1])


def main():
    key = tour_key()
    _, route = load_js_array(REPO / "bike" / "route.js", "ROUTE")
    src, spots = load_js_array(SPOTS_JS, "SPOTS")
    before = len(spots)
    spots = [s for s in spots if s["kind"] != "카페"]  # 카페는 빼기로 함
    have_ids = {s["id"] for s in spots}
    have_names = {s["name"].replace(" ", "") for s in spots}

    found = {}
    for si, seg in enumerate(route):
        for lat, lng in seg[::SAMPLE_EVERY]:
            for ctype in CONTENT_TYPES:
                for it in nearby(key, lat, lng, ctype):
                    found[it["contentid"]] = it
        print(f"구간 {si + 1}: 후보 누적 {len(found)}", flush=True)

    # 후보마다 가장 가까운 구간과 길까지 거리, 그 구간에서 몇 번째 점 근처인지(길에서 만나는 순서)
    by_seg = {i: [] for i in range(len(route))}
    for it in found.values():
        if not usable(it) or f"T{it['contentid']}" in have_ids or it["title"].replace(" ", "") in have_names:
            continue
        p = (float(it["mapy"]), float(it["mapx"]))
        dist, si, pi = min((km(p, q), si, pi) for si, seg in enumerate(route) for pi, q in enumerate(seg))
        by_seg[si].append({**it, "route_km": round(dist, 2), "pos": pi})

    added = []
    for si, cands in by_seg.items():
        have = sum(1 for s in spots if s["seg"] == si)
        for c in pick_for_segment(cands, have):
            kind = kind_of(c["title"], c["lclsSystm1"])
            license_name, license_url = LICENSES[c["cpyrhtDivCd"]]
            added.append({
                "id": f"T{c['contentid']}", "name": c["title"].strip(), "addr": c.get("addr1", "").strip(),
                "lat": round(float(c["mapy"]), 5), "lng": round(float(c["mapx"]), 5), "seg": si, "kind": kind,
                "detour": detour_of(c["route_km"]), "stayMin": STAY_MIN[kind],
                "desc": short_desc(overview(key, c["contentid"])), "tip": "",
                "photo": c["firstimage"], "credit": {"author": "한국관광공사", "license": license_name, "url": license_url},
                "pos": c["pos"],
            })
        print(f"구간 {si + 1}: 있던 {have}곳 + 새로 {sum(1 for a in added if a['seg'] == si)}곳", flush=True)

    # 길에서 만나는 순서로 다시 줄 세움 (기존 곳은 가장 가까운 길 점으로 위치를 잼)
    def pos_of(s):
        return s.get("pos", min(range(len(route[s["seg"]])), key=lambda pi: km((s["lat"], s["lng"]), route[s["seg"]][pi])))

    merged = sorted(spots + added, key=lambda s: (s["seg"], pos_of(s)))
    for s in merged:
        s.pop("pos", None)

    head = src[: src.index("const SPOTS = ")]
    head = re.sub(r"^// 자전거로 달리다 쉬어 가기 좋은 곳 .*$",
                  f"// 자전거로 달리다 쉬어 가기 좋은 곳 {len(merged)}곳 (구간마다 13~30곳, featured 가 그 구간 대표)", head, count=1, flags=re.M)
    SPOTS_JS.write_text(head + "const SPOTS = " + json.dumps(merged, ensure_ascii=False, indent=2) + ";\n", encoding="utf-8")
    print(f"spots.js: {before}곳 → {len(merged)}곳 (카페 {before - len(spots)}곳 뺌, 새로 {len(added)}곳)")


if __name__ == "__main__":
    main()
