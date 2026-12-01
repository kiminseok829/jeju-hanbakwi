"""자전거 일주 계산. DB 를 모르고, 받은 값으로 계산만 합니다. (그래서 화면 없이 바로 테스트할 수 있습니다)

계산 방법은 bike/app.js 의 levelOf · climbStats 와 같습니다. 둘을 고치면 함께 맞춥니다.
"""

import math

FLAT_MAX = 40       # 최고 고도가 이보다 낮으면 "평지"
HILL_MAX = 80       # 이보다 낮으면 "언덕", 이상이면 "오르막"
MIN_RISE = 10       # 1km 안에서 이만큼도 안 오르면 "뚜렷한 오르막 없음"


def level_of(max_height: int | None) -> str:
    """최고 고도로 난이도를 정합니다. 제주 일주는 대부분 해안 평지라 높이가 가장 큰 차이를 만듭니다."""
    h = max_height or 0
    if h >= HILL_MAX:
        return "오르막"
    if h >= FLAT_MAX:
        return "언덕"
    return "평지"


def climb_of(profile: list[int]) -> int:
    """오르는 높이 합(m): 앞 칸보다 높아진 만큼만 더합니다."""
    return round(sum(max(0, b - a) for a, b in zip(profile, profile[1:])))


def steepest_of(profile: list[int], length_km: float | None) -> dict | None:
    """약 1km 안에서 가장 많이 오르는 곳. 뚜렷한 오르막이 없으면 None."""
    if len(profile) < 2 or not length_km:
        return None
    step = length_km / len(profile)          # 한 칸의 거리(km)
    w = max(1, math.floor(1 / step + 0.5))   # 약 1km 에 해당하는 칸 수 (JS Math.round 와 같게 반올림)
    best_rise, best_i = 0, 0
    for i in range(len(profile) - w):
        rise = profile[i + w] - profile[i]
        if rise > best_rise:
            best_rise, best_i = rise, i
    if best_rise < MIN_RISE:
        return None
    return {
        "from_km": round(best_i * step, 1),
        "to_km": round((best_i + w) * step, 1),
        "rise": best_rise,
        "grade": round(best_rise / (w * step * 1000) * 100, 1),
    }


def build_segment(row: dict, checkpoint_names: dict[int, str]) -> dict:
    """DB 의 구간 한 줄에 화면이 쓰는 값(출발·도착 이름, 난이도, 오르는 높이, 가장 가파른 곳)을 붙입니다."""
    profile = row.get("profile") or []
    return {
        **row,
        "from_name": checkpoint_names.get(row["from_checkpoint"], ""),
        "to_name": checkpoint_names.get(row["to_checkpoint"], ""),
        "level": level_of(row.get("max_height")),
        "climb": climb_of(profile),
        "steepest": steepest_of(profile, row.get("kakao_km")),
    }


def summarize(segments: list[dict], checkpoint_count: int) -> dict:
    """일주 전체 요약. segments 는 build_segment 를 거친 구간들입니다."""
    total_km = sum(float(s["km"]) for s in segments)
    flat_km = sum(float(s["km"]) for s in segments if s["level"] == "평지")
    highest = max(segments, key=lambda s: s.get("max_height") or 0, default=None)
    return {
        "total_km": total_km,
        "checkpoints": checkpoint_count,
        "segments": len(segments),
        "highest": {"segment_id": highest["id"], "max_height": highest["max_height"]} if highest else None,
        "total_climb": sum(s["climb"] for s in segments),
        "flat_km": flat_km,
        "flat_percent": round(flat_km / total_km * 100) if total_km else 0,
        "riding_minutes": sum(s.get("minutes") or 0 for s in segments),
    }
