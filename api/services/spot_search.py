"""관광지 찾기 조건 다듬기 (/spots). 주소 파일은 받아 넘기기만 하고, 조건 검사는 여기서.

q 는 DB 의 or 조건 글자 안에 들어가므로, 글자·숫자·빈칸·하이픈만 남깁니다.
(쉼표·괄호·점이 들어가면 조건이 바뀔 수 있어서. 관광지 이름 찾기에는 이 글자들로 충분합니다)
"""

import re

from fastapi import HTTPException

from constants import AREAS, CATEGORIES, THEMES

_KEEP = re.compile(r"[^\w\s-]", re.UNICODE)


def clean_q(q: str | None) -> str:
    return " ".join(_KEEP.sub(" ", q or "").split())


def filters(q, theme, area, category, indoor) -> dict:
    """선택지 밖의 값은 422 (오타로 "결과 없음" 이 나오면 왜 없는지 알기 어려워서)."""
    for value, allowed, name in ((theme, THEMES, "theme"), (area, AREAS, "area"), (category, CATEGORIES, "category")):
        if value is not None and value not in allowed:
            raise HTTPException(status_code=422, detail=f"{name} 는 /meta 의 선택지 가운데 하나여야 합니다.")
    return {"q": clean_q(q), "theme": theme, "area": area, "category": category, "indoor": indoor}
