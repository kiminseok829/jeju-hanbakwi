"""자전거 일주 일정 나누기 계산. DB 도 AI 도 모르고, 받은 값으로 계산만 합니다.

bike/plan-core.js 의 계산을 옮겼습니다. 다만 앱에는 길 모양(지도 선) 자료가 없어서
하루는 인증센터에서만 끝납니다(웹의 "기본 나누기"). 쉼터·포구에서 끝내는 "세밀한 조절" 은 아직 웹에서만 됩니다.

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
    """끝나는 곳 번호들 → 날마다 {day, from_id, from_name, to_id, to_name, km, max_height, level, tip}."""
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
            "_from": prev, "_to": e,  # 계산용 번호 (돌려주기 전에 뺌)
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
