"""자전거 일주 일정 나누기 계산. DB 도 AI 도 모르고, 받은 값으로 계산만 합니다.

bike/plan-core.js 의 계산을 옮겼습니다. 하루는 인증센터에서 끝내는 것이 기본이고(웹의 "기본 나누기"),
사용자가 세밀하게 조절해 달라고 하면 길 위의 쉼터·포구에서도 끝납니다(웹의 "세밀한 조절").
길 모양은 api/data/bike_route.json(services/bike_route.py) — 웹 bike/route.js 와 같은 자료입니다. (2026-12-07 앱도 세밀한 일정)

왜 AI 가 아니라 계산으로?
  "어디서 하루를 끊을지" 는 거리만 알면 정확히 정할 수 있고, AI 는 덧셈·나누기를 자주 틀립니다.
  그래서 나누기는 여기서 하고, AI 는 말의 종류(keep·rebalance·custom)와 날마다 한마디만 맡깁니다.
"""

import math
import re


def trip_name(days: int) -> str:
    """'2박 3일' 처럼 부르는 이름 (하루면 '당일 일주')."""
    return "당일 일주" if days == 1 else f"{days - 1}박 {days}일"


def level_of_height(h: int) -> str:
    return "오르막" if h >= 80 else "언덕" if h >= 40 else "평지"


def make_stops(checkpoints: list[dict], segments: list[dict], start: int) -> list[dict]:
    """start(인증센터 id)에서 출발해 한 바퀴 도는 순서의 멈출 곳 [{id, name, km, seg}].

    seg 는 그 곳에서 다음 곳까지 달리는 구간 id. 마지막은 한 바퀴 끝(출발 인증센터, end=True).
    """
    names = {c["id"]: c["name"] for c in checkpoints}
    by_from = {s["from_checkpoint"]: s for s in segments}
    if start not in by_from:
        start = min(by_from)
    stops, km, cp = [], 0.0, start
    for _ in range(len(segments)):
        seg = by_from[cp]
        stops.append({"id": f"C{cp}", "name": names.get(cp, ""), "km": km, "seg": seg["id"]})
        km += float(seg["km"])
        cp = seg["to_checkpoint"]
        if cp == start:
            break
    stops.append({"id": f"C{start}", "name": names.get(start, ""), "km": km, "seg": None, "end": True})
    return stops


# ---------------------------------------------------------------- 한 바퀴 선 · 세밀한 멈출 곳 (plan-core.js 와 같음)

COS_LAT = math.cos(math.radians(33.4))


def _xy_km(lat: float, lng: float) -> tuple[float, float]:
    return lng * 111.2 * COS_LAT, lat * 111.2


def build_loop(route: dict[int, list], segments: list[dict], start: int) -> dict:
    """출발 인증센터부터 달리는 순서로 길 점을 잇고, 점마다 "출발점에서 몇 km" 를 붙입니다.

    route: 구간 id → [[위도, 경도], …]. 지도 위 길이는 공식 거리와 조금 달라서 구간마다 공식 km 에 맞게 늘이거나 줄입니다.
    돌려주는 값: {points: [{lat, lng, km, seg}], total}
    """
    by_from = {s["from_checkpoint"]: s for s in segments}
    if start not in by_from:
        start = min(by_from)
    points, base, cp = [], 0.0, start
    for k in range(len(segments)):
        seg = by_from[cp]
        poly = route.get(seg["id"]) or []
        cum = [0.0]
        for a, b in zip(poly, poly[1:]):
            (ax, ay), (bx, by) = _xy_km(*a), _xy_km(*b)
            cum.append(cum[-1] + math.hypot(bx - ax, by - ay))
        scale = float(seg["km"]) / (cum[-1] or 1)
        for j, (lat, lng) in enumerate(poly):
            if k > 0 and j == 0:
                continue  # 구간이 만나는 점은 한 번만
            points.append({"lat": lat, "lng": lng, "km": base + cum[j] * scale, "seg": seg["id"]})
        base += float(seg["km"])
        cp = seg["to_checkpoint"]
        if cp == start:
            break
    return {"points": points, "total": base}


def locate(loop: dict, lat: float, lng: float) -> dict:
    """어떤 곳이 한 바퀴 선의 몇 km 지점인지(km), 길에서 얼마나 떨어졌는지(off, km), 어느 구간인지(seg)."""
    px, py = _xy_km(lat, lng)
    best = {"km": 0.0, "off": math.inf, "seg": None}
    pts = loop["points"]
    for a, b in zip(pts, pts[1:]):
        (ax, ay), (bx, by) = _xy_km(a["lat"], a["lng"]), _xy_km(b["lat"], b["lng"])
        vx, vy = bx - ax, by - ay
        t = max(0.0, min(1.0, ((px - ax) * vx + (py - ay) * vy) / ((vx * vx + vy * vy) or 1)))
        off = math.hypot(ax + t * vx - px, ay + t * vy - py)
        if off < best["off"]:
            best = {"km": a["km"] + t * (b["km"] - a["km"]), "off": off, "seg": b["seg"]}
    return best


def point_at(loop: dict, km: float) -> list[float]:
    pts = loop["points"]
    if km <= 0:
        return [pts[0]["lat"], pts[0]["lng"]]
    for a, b in zip(pts, pts[1:]):
        if b["km"] >= km:
            t = (km - a["km"]) / ((b["km"] - a["km"]) or 1)
            return [round(a["lat"] + t * (b["lat"] - a["lat"]), 5), round(a["lng"] + t * (b["lng"] - a["lng"]), 5)]
    return [pts[-1]["lat"], pts[-1]["lng"]]


def slice_loop(loop: dict, from_km: float, to_km: float) -> list[list[float]]:
    """from_km ~ to_km 사이의 길 [[위도, 경도], …] — 앱 전체 루트 지도가 그날 길을 그리는 데 씁니다."""
    inside = [[p["lat"], p["lng"]] for p in loop["points"] if from_km < p["km"] < to_km]
    return [point_at(loop, from_km), *inside, point_at(loop, to_km)]


def places_from(spots: list[dict], landmarks: list[dict]) -> list[dict]:
    """멈출 곳 후보: 쉼터 전부 + 포구·항 (오름 꼭대기는 하루를 마치기에 어색해서 뺌). 랜드마크 id 는 L+순번(웹과 같음)."""
    out = [{"id": str(s["id"]), "name": s["name"], "lat": s["lat"], "lng": s["lng"], "kind": s.get("kind", "")}
           for s in spots if s.get("lat") is not None and s.get("lng") is not None]
    out += [{"id": f"L{k}", "name": m["name"], "lat": m["lat"], "lng": m["lng"], "kind": m["kind"]}
            for k, m in enumerate(landmarks) if m.get("kind") == "port"]
    return out


def fine_stops(stops: list[dict], loop: dict, places: list[dict], max_off: float = 2) -> list[dict]:
    """인증센터 멈출 곳(make_stops)에 길에서 max_off km 안의 쉼터·포구를 끼워 넣습니다. 이름이 같으면 길에 더 가까운 하나만."""
    by_name: dict[str, dict] = {}
    for pl in places:
        at = locate(loop, pl["lat"], pl["lng"])
        if at["off"] > max_off or at["km"] < 0.3 or at["km"] > loop["total"] - 0.3:
            continue
        prev = by_name.get(pl["name"])
        if prev is None or at["off"] < prev["off"]:
            by_name[pl["name"]] = {"id": pl["id"], "name": pl["name"], "kind": pl["kind"], "km": at["km"], "seg": at["seg"], "off": at["off"]}
    cp_names = {s["name"] for s in stops}
    extra = [{k: v for k, v in s.items() if k != "off"} for s in by_name.values() if s["name"] not in cp_names]
    body = sorted(stops[:-1] + extra, key=lambda s: s["km"])
    return body + [stops[-1]]


def is_fine(stops: list[dict]) -> bool:
    """인증센터가 아닌 곳이 섞여 있는지 (세밀한 멈출 곳 목록인지)."""
    return any(not str(s["id"]).startswith("C") for s in stops)


def wants_fine(text: str) -> bool:
    """사용자의 말이 "세밀한 조절" 요청인지 (AI 가 이 판단을 자주 놓쳐서 서버가 직접 봅니다). plan-core.js wantsFine 과 같음."""
    return bool(re.search(r"세밀|미세|잘게|촘촘|쉼터|포구|항에서|해변에서|인증\s*센터\s*(아니|말고|안\s*거)|\d+\s*(km|㎞|키로|킬로)", text, re.I))


def max_days(stops: list[dict]) -> int:
    """하루에 적어도 한 곳은 지나야 하므로 가장 긴 일정 = 멈출 곳 사이 칸 수."""
    return len(stops) - 1


def split_range(stops: list[dict], a: int, b: int, k: int) -> list[int]:
    """stops[a]~stops[b] 를 k 일로 가장 고르게 나눈 "끝나는 곳 번호들" (마지막은 b).

    ① 가장 긴 날이 가장 짧게 ② 그다음 하루 거리가 평균에서 덜 벗어나게. (곳이 열 개쯤이라 모두 따져 봄)
    """
    if k <= 1 or b - a < 2:
        return [b]
    k = min(k, b - a)
    base = stops[a]["km"]
    mean = (stops[b]["km"] - base) / k

    def better(x, y):
        return y is None or x[0] < y[0] - 1e-9 or (abs(x[0] - y[0]) < 1e-9 and x[1] < y[1])

    # row[j] = j 에서 끝나는 가장 좋은 나누기 (가장 긴 날, 평균과 차이 제곱 합, 끝나는 곳들)
    row = [None if j <= a or j > b else (s["km"] - base, (s["km"] - base - mean) ** 2, [j]) for j, s in enumerate(stops)]
    for d in range(2, k + 1):
        nxt = [None] * len(stops)
        for j in range(a + d, b + 1):
            for i in range(a + d - 1, j):
                if row[i] is None:
                    continue
                length = stops[j]["km"] - stops[i]["km"]
                cand = (max(row[i][0], length), row[i][1] + (length - mean) ** 2, row[i][2] + [j])
                if better(cand, nxt[j]):
                    nxt[j] = cand
        row = nxt
    return row[b][2]


def days_from_ends(stops: list[dict], ends: list[int], segments: list[dict]) -> list[dict]:
    """끝나는 곳 번호들 → 날마다 {day, from_id, from_name, to_id, to_name, km, max_height, level, tip}.

    최고 고도는 그날 지나는 구간들의 최고 고도 (세밀한 날은 구간 일부만 지나도 그 구간 값 — 웹보다 조금 크게 나올 수 있음).
    """
    heights = {s["id"]: s.get("max_height") or 0 for s in segments}
    days, prev = [], 0
    for n, e in enumerate(ends):
        top = max((heights.get(stops[k]["seg"], 0) for k in range(prev, e)), default=0)
        days.append({
            "day": n + 1,
            "from_id": stops[prev]["id"], "from_name": stops[prev]["name"],
            "to_id": stops[e]["id"], "to_name": stops[e]["name"],
            "km": round(stops[e]["km"] - stops[prev]["km"], 1),
            "max_height": top, "level": level_of_height(top), "tip": "",
            "_from": prev, "_to": e, "_from_km": stops[prev]["km"], "_to_km": stops[e]["km"],  # 계산용 (돌려주기 전에 뺌)
        })
        prev = e
    return days


def split_even(stops: list[dict], days: int, segments: list[dict]) -> list[dict]:
    days = max(1, min(days, max_days(stops)))
    return days_from_ends(stops, split_range(stops, 0, len(stops) - 1, days), segments)


def anchored_split(stops: list[dict], days: int, anchors: list[tuple[int, int]], segments: list[dict]) -> list[dict]:
    """정해 둔 곳(anchors: [(그날 날짜, 멈출 곳 번호)])은 지키고 그 사이를 고르게. 예) "둘째 날은 송악산에서"."""
    last, ends, prev_idx, prev_day = len(stops) - 1, [], 0, 0
    for day, idx in sorted(anchors):
        if day <= prev_day or day >= days or idx <= prev_idx or idx >= last:
            continue  # 순서가 안 맞는 것은 건너뜀
        ends += split_range(stops, prev_idx, idx, day - prev_day)
        prev_idx, prev_day = idx, day
    ends += split_range(stops, prev_idx, last, days - prev_day)
    return days_from_ends(stops, ends, segments)


def ends_from_ids(ids: list[str], stops: list[dict]) -> list[int] | None:
    """날마다 끝나는 곳 id 들 → 번호들. 목록에 없는 곳(지어낸 곳)은 버리고, 뒤로 가는 곳은 건너뜀. 못 쓰면 None."""
    last, ends, pos = len(stops) - 1, [], 0
    for raw in ids:
        sid = str(raw)
        j = next((k for k in range(pos + 1, last + 1) if stops[k]["id"] == sid), -1)
        if j < 0:
            continue
        ends.append(j)
        pos = j
        if j == last:
            break
    if not ends:
        return None
    if pos != last:
        ends.append(last)  # 마지막 날은 출발점으로 돌아오게
    return ends


def min_days(stops: list[dict], max_km: float) -> float:
    """하루 max_km 이하로 달리려면 최소 며칠인지. 다음 곳까지가 더 멀면 inf."""
    last, pos, days = len(stops) - 1, 0, 0
    while pos < last:
        j = pos
        while j + 1 <= last and stops[j + 1]["km"] - stops[pos]["km"] <= max_km + 1e-9:
            j += 1
        if j == pos:
            return math.inf
        pos, days = j, days + 1
    return days


def mentions_days(text: str) -> bool:
    """날 수를 직접 말했는지 ('3박', '5일 동안', '하루 더'). '둘째 날' 처럼 몇째 날을 가리키는 말은 아님."""
    return bool(re.search(r"\d+\s*박|\d+\s*일\s*(동안|짜리|간|로|으로|일정|코스|만에|에\s*걸쳐)|보름|열흘|일주일|하루\s*(더|줄|빼)|당일|하루\s*만에", text))


def parse_days(text: str, current: int) -> int | None:
    """말에서 날 수 읽기 (AI 없이 계산할 때). '2박 3일'·'4일로'·'하루 더'·'당일'. 없으면 None."""
    if m := re.search(r"(\d+)\s*박", text):
        return int(m.group(1)) + 1
    if m := re.search(r"(\d+)\s*일", text):
        return int(m.group(1))
    if re.search(r"당일|하루\s*만에", text):
        return 1
    if re.search(r"하루\s*더", text):
        return current + 1
    if re.search(r"하루\s*(줄|빼)", text):
        return max(1, current - 1)
    words = {"일주일": 7, "열흘": 10, "보름": 15}
    return next((v for k, v in words.items() if k in text), None)


def parse_max_km(text: str) -> float | None:
    """'하루 50km 이하', '40킬로 넘지 않게' → 하루 최대 거리. 없으면 None. ('미만' 은 조금 작게)"""
    m = re.search(r"(\d+(?:\.\d+)?)\s*(?:km|㎞|키로|킬로(?:미터)?)\s*([^\d]{0,14})", text, re.I)
    if not m:
        return None
    km, after = float(m.group(1)), m.group(2)
    if not re.search(r"이하|이내|안쪽|안으로|미만|보다\s*적|보다\s*짧|넘지|넘기지|못|씩|정도", after):
        return None
    return km - 0.05 if re.search(r"미만|보다\s*적|보다\s*짧", after) else km


def rule_tip(day: dict) -> str:
    """AI 한마디가 없는 날에 붙이는 기본 한마디 (고도·거리로)."""
    if day["level"] == "오르막":
        return f"최고 {day['max_height']}m 오르막이 있어요. 오르기 전에 물과 간식을 챙기세요."
    if day["km"] >= 80:
        return f"{day['km']}km 로 긴 날이에요. 일찍 출발하고 두 시간마다 쉬어 가세요."
    if day["level"] == "언덕":
        return "짧은 언덕이 있어요. 기어를 미리 가볍게 바꿔 두세요."
    return "평지 위주라 바다를 보며 여유 있게 달려요."


def public(days: list[dict]) -> list[dict]:
    """계산용 번호(_from·_to)를 빼고 돌려줄 모양으로."""
    return [{k: v for k, v in d.items() if not k.startswith("_")} for d in days]
