"""구간 카드 지도에 쓰는 자료(bike/route.js)를 만듭니다. 한 번 만들어 두면 다시 돌릴 일이 거의 없습니다.

  1) 길 모양: OpenStreetMap 의 "제주환상자전거길"(relation 8374627) 길들을 그래프로 보고,
     인증센터 사이를 가장 짧은 길로 이어 구간 10개를 만듭니다. (자료: © OpenStreetMap 기여자, ODbL)
  2) 랜드마크: 공공데이터포털 한국관광공사 TourAPI 에서 길 가까이의 포구·항, 오름·산을 고릅니다.

사용 (저장소 맨 위 폴더에서, api/.env 에 TOUR_API_KEY 가 있어야 함):
  python bike/tools/make_route.py
"""
import heapq, json, math, re, subprocess, time, urllib.parse, urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
UA = {"User-Agent": "jeju-bike-study/0.1 (educational project)"}
STEP_KM = 0.3          # 지도에 찍을 점 간격 (카드 지도에는 이 정도면 충분)
PORT_KM = 0.8          # 길에서 이만큼 안쪽의 포구·항만
PEAK_KM = 1.5          # 오름·산은 멀리서도 보이니 조금 더 넓게
GAPS = [((33.2345459, 126.4827191), (33.2335718, 126.4861243))]  # OSM 에서 끊긴 곳 (강정 근처 약 330m)


def km(a, b):
    return math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians(33.4)))


def overpass(query):
    data = urllib.parse.urlencode({"data": query}).encode()
    for attempt in range(5):  # 공용 서버라 바쁘면 502·429 가 나므로 쉬었다 다시
        try:
            with urllib.request.urlopen(urllib.request.Request("https://overpass-api.de/api/interpreter", data, UA), timeout=200) as r:
                return json.loads(r.read())["elements"]
        except urllib.error.HTTPError as e:
            if e.code not in (429, 502, 503, 504) or attempt == 4:
                raise
            time.sleep(15 * (attempt + 1))


def checkpoints():
    js = """const fs=require('fs'),vm=require('vm');const c={};vm.createContext(c);vm.runInContext(fs.readFileSync(process.argv[1],'utf8')+';this.CP=CHECKPOINTS;',c);console.log(JSON.stringify(c.CP.map(x=>[x.lat,x.lng])));"""
    return json.loads(subprocess.run(["node", "-e", js, str(REPO / "bike/data.js")], capture_output=True, text=True, encoding="utf-8").stdout)


def build_segments(cps):
    # 내려받은 OSM 자료는 osm_route.json 에 남겨 두고 다음부터 다시 씁니다. (공용 서버가 자주 바쁨, git 에는 올리지 않음)
    cache = Path(__file__).with_name("osm_route.json")
    if not cache.exists():
        cache.write_text(json.dumps(overpass("[out:json][timeout:150];relation(8374627);way(r);out geom;")), encoding="utf-8")
    ways = [[(p["lat"], p["lon"]) for p in e["geometry"]] for e in json.loads(cache.read_text(encoding="utf-8")) if e["type"] == "way"]
    adj = {}
    def link(a, b):
        d = km(a, b); adj.setdefault(a, []).append((b, d)); adj.setdefault(b, []).append((a, d))
    for g in ways:
        for a, b in zip(g, g[1:]):
            link(a, b)
    nodes = list(adj)
    # 길 끝이 다른 길과 60m 안으로 떨어져 있으면 이어 줍니다. (OSM 에서 살짝 안 붙은 곳)
    for a in [n for n in nodes if len(adj[n]) == 1]:
        b = min((n for n in nodes if n != a and n not in {x for x, _ in adj[a]}), key=lambda n: km(a, n))
        if km(a, b) < 0.06:
            link(a, b)
    for a, b in GAPS:
        link(a, b)

    def path(src, dst):
        dist, prev, pq = {src: 0}, {}, [(0, src)]
        while pq:
            d, u = heapq.heappop(pq)
            if u == dst:
                break
            if d > dist[u]:
                continue
            for v, w in adj[u]:
                if d + w < dist.get(v, 1e9):
                    dist[v] = d + w; prev[v] = u; heapq.heappush(pq, (d + w, v))
        p = [dst]
        while p[-1] != src:
            p.append(prev[p[-1]])
        return p[::-1]

    near = [min(nodes, key=lambda n: km(n, cp)) for cp in cps]
    return [path(near[k], near[(k + 1) % 10]) for k in range(10)]


def resample(line):
    out, carry = [line[0]], 0.0
    for a, b in zip(line, line[1:]):
        d, t = km(a, b), STEP_KM - carry
        while t <= d:
            out.append((a[0] + (b[0] - a[0]) * t / d, a[1] + (b[1] - a[1]) * t / d)); t += STEP_KM
        carry = d - (t - STEP_KM)
    out.append(line[-1])
    return out


def tour_items():
    key = next(l.split("=", 1)[1].strip() for l in (REPO / "api/.env").read_text(encoding="utf-8").splitlines() if l.startswith("TOUR_API_KEY="))
    items, page = [], 1
    while True:
        q = urllib.parse.urlencode({"serviceKey": key, "MobileOS": "ETC", "MobileApp": "jejubike", "_type": "json",
                                    "lDongRegnCd": 50, "contentTypeId": 12, "numOfRows": 1000, "pageNo": page})
        with urllib.request.urlopen(f"https://apis.data.go.kr/B551011/KorService2/areaBasedList2?{q}", timeout=60) as r:
            b = json.loads(r.read().decode("utf-8"))["response"]["body"]
        got = b["items"]["item"] if b.get("items") else []
        items += got
        if len(got) < 1000:
            return items
        page += 1; time.sleep(0.3)


def landmarks(segs):
    out = []
    for it in tour_items():
        cls = it.get("lclsSystm3") or ""
        kind = "port" if cls == "NA020700" else "peak" if cls == "NA010100" else None
        if not kind or not it.get("mapy"):
            continue
        p = (float(it["mapy"]), float(it["mapx"]))
        d, seg = min((min(km(p, q) for q in s), k) for k, s in enumerate(segs))
        if d <= (PORT_KM if kind == "port" else PEAK_KM):
            name = re.sub(r"\s*[\[(].*?[\])]", "", it["title"]).replace("제주 서귀포 ", "").replace("(제주)", "").strip()
            out.append({"name": name, "kind": kind, "seg": seg, "lat": round(p[0], 5), "lng": round(p[1], 5)})
    return sorted(out, key=lambda x: (x["seg"], x["name"]))


def main():
    cps = checkpoints()
    full = build_segments(cps)
    lengths = [round(sum(km(a, b) for a, b in zip(s, s[1:])), 1) for s in full]  # 점을 줄이기 전의 실제 길이
    segs = [resample(s) for s in full]
    marks = landmarks(segs)
    body = json.dumps([[[round(a, 5), round(b, 5)] for a, b in s] for s in segs], separators=(",", ":"))
    text = f"""// 구간 카드 지도 자료 — bike/tools/make_route.py 로 만든 파일입니다. 손으로 고치지 마세요.
//
// ROUTE: 구간 10개의 실제 자전거길 좌표 [위도, 경도] (약 {int(STEP_KM * 1000)}m 간격)
//   출처: © OpenStreetMap 기여자 (ODbL) — "제주환상자전거길" relation 8374627. 구간 길이(km): {lengths}
// LANDMARKS: 길 가까이의 포구·항(port), 오름·산(peak)
//   출처: 공공데이터포털 한국관광공사 TourAPI
const ROUTE = {body};

const LANDMARKS = {json.dumps(marks, ensure_ascii=False, separators=(",", ":"))};
"""
    (REPO / "bike/route.js").write_text(text, encoding="utf-8")
    # 앱은 서버 주소(/bike/route)로 같은 자료를 받습니다. 서버 배포에는 api/ 만 올라가서 그 안에 한 벌 둡니다.
    route = [[[round(a, 5), round(b, 5)] for a, b in s] for s in segs]
    (REPO / "api/data/bike_route.json").write_text(
        json.dumps({"route": route, "landmarks": marks}, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print("구간 길이", lengths, "· 점", sum(len(s) for s in segs), "· 랜드마크", len(marks))


if __name__ == "__main__":
    main()
