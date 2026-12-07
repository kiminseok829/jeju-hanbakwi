"""커서 방식으로 목록 나눠 주기 (docs/api.md "커서 방식으로 나눠 받기").

왜 쪽 번호(page) 대신 커서인가:
  "3쪽" 은 앞에서 몇 개를 건너뛸지라서, 그사이 곳이 더해지거나 지워지면 같은 곳이 두 번 나오거나 빠집니다.
  커서는 "마지막으로 받은 곳의 정렬 값" 이라 그다음부터 이어 주면 그런 일이 없습니다.

자전거 자료는 다 합쳐 수백 줄뿐이고, 찾기(q)도 이미 받아 온 목록에서 거르므로 자르기도 같은 자리에서 합니다.
커서는 정렬 값을 JSON → base64 로 감싼 글자입니다. 화면은 읽지 않고 그대로 돌려보내기만 합니다.
"""

import base64
import json
from collections.abc import Callable

MAX_LIMIT = 50


class BadCursor(ValueError):
    """커서 모양이 틀림 → 주소에서 400 으로 바꿈."""


def spot_key(s: dict) -> tuple:
    return (s.get("ord") or 0, str(s["id"]))  # 길에서 만나는 순서, 같으면 id


def id_key(s: dict) -> tuple:
    return (s["id"],)


def encode(key: tuple) -> str:
    return base64.urlsafe_b64encode(json.dumps(list(key), ensure_ascii=False).encode()).decode().rstrip("=")


def decode(cursor: str, like: tuple) -> tuple:
    """like(정렬 값 한 개의 본보기)와 길이·종류가 같아야 받습니다. 아무 글자나 넣어 비교 오류를 내지 못하게."""
    try:
        raw = base64.urlsafe_b64decode(cursor + "=" * (-len(cursor) % 4))
        key = json.loads(raw)
    except (ValueError, UnicodeDecodeError) as e:
        raise BadCursor("cursor") from e
    if not isinstance(key, list) or len(key) != len(like):
        raise BadCursor("cursor")
    if any(type(a) is not type(b) and not (isinstance(a, int) and isinstance(b, int)) for a, b in zip(key, like)):
        raise BadCursor("cursor")
    return tuple(key)


def page(items: list[dict], limit: int | None, cursor: str | None, key: Callable[[dict], tuple]) -> dict:
    """{items, total, next_cursor}. limit 이 없으면 전부 (예전 응답과 같고 next_cursor 는 None).
    total 은 커서와 상관없이 (거른 뒤) 전체 수."""
    items = sorted(items, key=key)
    total = len(items)
    if cursor:
        if not items:
            return {"items": [], "total": 0, "next_cursor": None}
        after = decode(cursor, key(items[0]))
        items = [it for it in items if key(it) > after]
    if limit is None:
        return {"items": items, "total": total, "next_cursor": None}
    chunk = items[:limit]
    more = len(items) > limit
    return {"items": chunk, "total": total, "next_cursor": encode(key(chunk[-1])) if more else None}


def page_db(fetch: Callable[[int | None, int], tuple[list[dict], int]], limit: int, cursor: str | None) -> dict:
    """DB 에서 id 로 바로 자르기 (keyset). fetch(after_id, n) → (id 순서로 after_id 다음 n줄, 조건에 맞는 전체 수).
    한 줄 더(limit+1) 받아 보고 남으면 다음 쪽이 있다고 봅니다 (마지막 쪽에서 빈 "더 보기" 가 안 나오게)."""
    after = decode(cursor, (0,))[0] if cursor else None
    rows, total = fetch(after, limit + 1)
    chunk = rows[:limit]
    return {"items": chunk, "total": total, "next_cursor": encode(id_key(chunk[-1])) if len(rows) > limit else None}
