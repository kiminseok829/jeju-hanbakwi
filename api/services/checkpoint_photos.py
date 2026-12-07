"""인증센터 숙소 카드의 사진. 웹(bike/data.js 의 CHECKPOINTS photo·photoNote·credit)과 같은 사진을 앱도 쓰게 합니다.

왜 DB 가 아니라 표인가: 사진 파일은 웹 저장소(bike/images)에 있고 10장뿐이라, 테이블을 늘리지 않고
웹 배포 주소를 그대로 가리킵니다. 사진을 바꾸면 bike/data.js 와 이 표를 함께 고칩니다.
"""

SITE = "https://jeju-hanbakwi-bike.vercel.app"  # 웹 배포 주소 (공개 주소라 비밀 아님)

_KOGL = ("한국관광공사 · 공공누리 제1유형", "https://www.kogl.or.kr/info/licenseType1.do")

# 인증센터 이름 → (사진 경로, 사진 속 장소, (출처, 출처 주소))
PHOTOS: dict[str, tuple[str, str, tuple[str, str]]] = {
    "용두암": ("images/checkpoints/T228853.jpg", "용두암", _KOGL),
    "다락쉼터": ("images/checkpoints/T2791501.jpg", "애월해안도로", _KOGL),
    "해거름마을공원": ("images/checkpoints/T127490.jpg", "협재해수욕장", _KOGL),
    "송악산": ("images/checkpoints/T3013283.jpg", "송악산둘레길", _KOGL),
    "법환바당": ("images/checkpoints/T127048.jpg", "법환 앞바다 범섬·문섬", _KOGL),
    "쇠소깍": ("images/checkpoints/T129617.jpg", "쇠소깍", _KOGL),
    "표선해변": ("images/spots/S048.jpg", "표선해수욕장", (
        "Jocelyndurrey This photo was taken with LG G3 · CC BY-SA 4.0",
        "https://commons.wikimedia.org/wiki/File:%ED%91%9C%EC%84%A0%ED%95%B4%EB%B9%84%EC%B9%98%ED%95%B4%EB%B3%80_(1).jpg",
    )),
    "성산일출봉": ("images/checkpoints/T126435.jpg", "성산일출봉", _KOGL),
    "김녕성세기해변": ("images/checkpoints/T129400.jpg", "김녕해수욕장", _KOGL),
    "함덕서우봉해변": ("images/spots/S021.jpg", "함덕해수욕장", (
        "Hong Da Hyeon · CC0", "https://commons.wikimedia.org/wiki/File:Hamdeok_Beach.jpg",
    )),
}


def with_photo(checkpoint: dict) -> dict:
    """인증센터 하나에 사진 칸을 붙여 돌려줍니다. 표에 없는 이름이면 사진 칸은 None."""
    photo = PHOTOS.get(checkpoint.get("name", ""))
    if photo is None:
        return {**checkpoint, "image_url": None, "image_credit": None, "image_source_url": None, "photo_note": None}
    path, note, (credit, source) = photo
    return {**checkpoint, "image_url": f"{SITE}/{path}", "image_credit": credit,
            "image_source_url": source, "photo_note": note}
