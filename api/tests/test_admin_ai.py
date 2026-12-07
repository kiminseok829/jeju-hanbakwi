"""관리자 AI 에게 시키기 — AI 는 제안만(DB 그대로), 서버가 하나씩 검사, 관리자가 고른 것만 적용."""

from config import settings
from services import ai_limit, gemini
from tests.test_bike_admin import admin_on, auth  # noqa: F401  (관리자 토큰 fixture 를 함께 씀)

AI_ANSWER = {
    "summary": "우비와 보조배터리를 추가하고 물 이유를 다듬고 지퍼백을 지웁니다.",
    "changes": [
        {"op": "add", "table": "packing", "id": "999", "fields": {"category": "작지만 꼭 필요한 것", "icon": "🧥", "name": "우비", "why": "바닷가 소나기"}, "reason": "비"},
        {"op": "add", "table": "packing", "fields": {"category": "작지만 꼭 필요한 것", "icon": "🔋", "name": "보조배터리", "why": "지도 앱"}},
        {"op": "add", "table": "packing", "fields": {"category": "x", "name": "물 2병"}},                  # 이미 있음
        {"op": "update", "table": "packing", "id": 2, "fields": {"why": "해안도로엔 편의점이 드물어요", "id": 77}},  # id 는 못 바꿈
        {"op": "delete", "table": "packing", "id": 3, "reason": "중복"},
        {"op": "update", "table": "spots", "id": "S002", "fields": {"rider_tip": "그늘에서 쉬기", "lat": 1.0, "name": "바꾼 이름"}},
        {"op": "update", "table": "spots", "id": "S999", "fields": {"rider_tip": "없는 곳"}},           # 지어낸 곳
        {"op": "add", "table": "spots", "fields": {"name": "새 쉼터"}},                                 # 쉼터 추가는 안 맡김
        {"op": "delete", "table": "spots", "id": "S001"},                                               # 쉼터 지우기도 안 맡김
        {"op": "update", "table": "packing", "id": 1, "fields": {"icon": "🍊🍊🍊🍊🍊🍊🍊🍊🍊🍊🍊"}},       # 너무 김
        {"op": "drop", "table": "users"},
    ],
}


def fake_ai(seen):
    def fake(system, text, timeout=10, **_):
        seen["text"] = text
        return AI_ANSWER, "가짜-모델"
    return fake


def test_제안은_검사만_하고_DB_는_그대로(client, auth, repo, monkeypatch):  # noqa: F811
    seen = {}
    monkeypatch.setattr(gemini, "ask_json", fake_ai(seen))
    before = [dict(p) for p in repo.list_packing()]
    body = client.post("/bike/admin/ai/plan", json={"message": "우비랑 보조배터리 추가하고 산방산 한마디 다듬어 줘"}, headers=auth).json()

    assert repo.list_packing() == before                                   # 아직 아무것도 안 바뀜
    got = {(c["op"], c["table"], c["id"]): c for c in body["changes"]}
    assert set(got) == {("add", "packing", 4), ("add", "packing", 5), ("update", "packing", 2),
                        ("delete", "packing", 3), ("update", "spots", "S002")}
    assert got[("add", "packing", 4)]["after"]["name"] == "우비"            # 번호는 서버가 (AI 가 준 999 아님)
    assert got[("update", "packing", 2)]["after"] == {"why": "해안도로엔 편의점이 드물어요"}
    assert got[("update", "spots", "S002")]["after"] == {"rider_tip": "그늘에서 쉬기"}  # 이름·좌표는 버림
    assert len(body["skipped"]) == 6 and body["model"] == "가짜-모델"
    assert "산방산" in seen["text"] and "이호테우" not in seen["text"]       # 말에 나온 쉼터만 AI 에게


def test_고른_것만_적용하고_다시_검사(client, auth, repo, monkeypatch):  # noqa: F811
    monkeypatch.setattr(gemini, "ask_json", fake_ai({}))
    plan = client.post("/bike/admin/ai/plan", json={"message": "정리해 줘"}, headers=auth).json()
    picked = [c for c in plan["changes"] if c["op"] != "delete"]           # 지우기는 관리자가 뺌
    picked.append({"op": "update", "table": "spots", "id": "S002", "after": {"description": "x" * 2000}})  # 화면이 고친 값도 다시 검사
    res = client.post("/bike/admin/ai/apply", json={"changes": picked}, headers=auth).json()

    assert res["applied"] == 4 and len(res["skipped"]) == 1
    names = {p["name"] for p in repo.list_packing()}
    assert {"우비", "보조배터리", "지퍼백"} <= names                          # 지퍼백은 고르지 않아 남음
    assert next(p for p in repo.list_packing() if p["id"] == 2)["why"] == "해안도로엔 편의점이 드물어요"
    assert repo.get_bike_spot("S002")["rider_tip"] == "그늘에서 쉬기"
    # 같은 것을 또 적용하면: 추가는 이미 있어서, 고치기는 바뀐 게 없어서 건너뜀
    again = client.post("/bike/admin/ai/apply", json={"changes": picked[:3]}, headers=auth).json()
    assert again["applied"] == 0 and len(again["skipped"]) == 3


def test_AI_를_못_쓰면_503_한도면_429(client, auth, monkeypatch):  # noqa: F811
    assert client.post("/bike/admin/ai/plan", json={"message": "추가해 줘"}, headers=auth).status_code == 503  # 키 없음

    def limited(*a, **k):
        raise gemini.AiLimited("오늘 AI 사용량을 다 썼어요.")
    monkeypatch.setattr(gemini, "ask_json", limited)
    res = client.post("/bike/admin/ai/plan", json={"message": "추가해 줘"}, headers=auth)
    assert res.status_code == 429 and "사용량" in res.json()["detail"]


def test_관리자가_아니면_못_씀(client, admin_on):  # noqa: F811
    assert client.post("/bike/admin/ai/plan", json={"message": "다 지워 줘"}).status_code == 401
    assert client.post("/bike/admin/ai/apply", json={"changes": []},
                       headers={"Authorization": "Bearer not-a-real-token"}).status_code == 403
    assert client.post("/bike/admin/ai/plan", json={"message": ""}, headers={"Authorization": "Bearer x"}).status_code in (403, 422)


def test_관리자_AI_는_IP_가_아니라_관리자_칸으로_따로_센다(client, auth, repo, monkeypatch):  # noqa: F811
    monkeypatch.setattr(settings, "gemini_api_key", "test-only-key")       # 진짜 키 아님. AI 를 부르기 직전까지만
    calls = []

    def fake_post(*a, **k):
        calls.append(1)
        raise RuntimeError("부르지 않음")
    monkeypatch.setattr(gemini.httpx, "post", fake_post)

    client.post("/bike/admin/ai/plan", json={"message": "우비 추가"}, headers=auth)
    assert repo.quota_calls[-1] == ai_limit.ADMIN_WHO
    assert repo.quota_limits == (ai_limit.ADMIN_PER_MINUTE, ai_limit.ADMIN_PER_DAY, ai_limit.TOTAL_PER_DAY)

    repo.quota_answer = "day"                                              # 관리자 하루 한도
    res = client.post("/bike/admin/ai/plan", json={"message": "우비 추가"}, headers=auth)
    assert res.status_code == 429 and res.json()["detail"] == ai_limit.MESSAGES["admin_day"]
    repo.quota_answer = "error"                                            # DB 가 답하지 않으면 막음
    assert client.post("/bike/admin/ai/plan", json={"message": "우비 추가"}, headers=auth).status_code == 429


def test_이어_말하기는_앞_대화와_초안을_AI_에게_주고_새_초안을_다시_검사(client, auth, repo, monkeypatch):  # noqa: F811
    seen = {}

    def fake(system, text, timeout=10, **_):
        seen["text"] = text
        return {"reply": "우비 이유를 짧게 줄였어요.", "summary": "우비 추가, 산방산 한마디",
                "changes": [{"op": "add", "table": "packing", "fields": {"category": "작지만 꼭 필요한 것", "icon": "🧥", "name": "우비", "why": "소나기"}},
                            {"op": "update", "table": "spots", "id": "S002", "fields": {"rider_tip": "그늘에서 쉬기"}}]}, "가짜"

    monkeypatch.setattr(gemini, "ask_json", fake)
    draft = [{"op": "add", "table": "packing", "id": 4, "name": "우비", "before": None,
              "after": {"id": 4, "category": "작지만 꼭 필요한 것", "icon": "🧥", "name": "우비", "why": "바닷가에서 갑자기 비가 오면 체온이 떨어져요", "surprise": False}},
             {"op": "update", "table": "spots", "id": "S002", "name": "산방산", "before": {"rider_tip": ""}, "after": {"rider_tip": "그늘에서 쉬기"}}]
    history = [{"role": "user", "text": "우비 추가하고 산방산 한마디 다듬어 줘"}, {"role": "ai", "text": "우비를 넣었어요."}]
    body = client.post("/bike/admin/ai/plan", json={"message": "우비 이유는 더 짧게", "history": history, "draft": draft},
                       headers=auth).json()

    text = seen["text"]
    assert "관리자: 우비 추가하고 산방산 한마디 다듬어 줘" in text and "AI: 우비를 넣었어요." in text   # 앞 대화
    assert "- 초안1 add packing fields=" in text and "id=4" not in text                              # 새 번호는 서버가 다시
    assert "- 초안2 update spots id=S002" in text and "산방산[" in text                                # 초안의 쉼터도 함께
    assert text.endswith("관리자의 새 말: 우비 이유는 더 짧게")
    assert body["reply"] == "우비 이유를 짧게 줄였어요."
    assert [c["after"].get("why") for c in body["changes"] if c["op"] == "add"] == ["소나기"]
    assert len(body["changes"]) == 2 and repo.get_bike_spot("S002")["rider_tip"] != "그늘에서 쉬기"  # 아직 반영 안 됨
    # 앞 대화는 20개까지만
    many = [{"role": "user", "text": "x"}] * 21
    assert client.post("/bike/admin/ai/plan", json={"message": "a", "history": many}, headers=auth).status_code == 422


def test_말하지_않은_초안_항목은_남고_drop_만_빠진다(client, auth, monkeypatch):  # noqa: F811
    """실제 Gemini 에서 "선풍기는 빼고 무릎 보호대 넣어 줘" 에 우비까지 사라졌던 일 → 초안은 서버가 지킴."""
    def fake(system, text, timeout=10, **_):
        return {"reply": "선풍기를 빼고 무릎 보호대를 넣었어요.", "drop": ["초안2"],
                "changes": [{"op": "add", "table": "packing", "fields": {"category": "옷과 몸 보호", "icon": "🦵", "name": "무릎 보호대", "why": "무릎 보호"}}]}, "가짜"

    monkeypatch.setattr(gemini, "ask_json", fake)
    item = {"category": "작지만 꼭 필요한 것", "icon": "🧥", "why": "소나기", "surprise": False}
    draft = [{"op": "add", "table": "packing", "id": 4, "name": "우비", "after": {"id": 4, "name": "우비", **item}},
             {"op": "add", "table": "packing", "id": 5, "name": "휴대용 선풍기", "after": {"id": 5, "name": "휴대용 선풍기", **item}},
             {"op": "delete", "table": "packing", "id": 3, "name": "지퍼백", "before": {"name": "지퍼백"}}]
    body = client.post("/bike/admin/ai/plan", json={"message": "선풍기는 빼고 무릎 보호대 넣어 줘", "history": [], "draft": draft},
                       headers=auth).json()
    got = [(c["op"], c["name"]) for c in body["changes"]]
    assert got == [("add", "우비"), ("delete", "지퍼백"), ("add", "무릎 보호대")]
    assert [c["id"] for c in body["changes"] if c["op"] == "add"] == [4, 5]   # 번호는 다시 차례대로
