"""쉼터 늘리기 도구(bike/tools/make_spots.py)의 규칙.  실행: python -m unittest discover bike/tests

TourAPI 는 부르지 않습니다. 분류·들르는 길·소개 줄이기·뺄 곳·구간마다 고르는 규칙만 봅니다.
"""

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))

import make_spots as m  # noqa: E402


def cand(title, group="NA", dist=0.5, lic="Type1", image="http://img"):
    return {"title": title, "lclsSystm1": group, "route_km": dist, "cpyrhtDivCd": lic, "firstimage": image}


class 규칙(unittest.TestCase):
    def test_분류(self):
        self.assertEqual(m.kind_of("협재해수욕장", "NA"), "해변")
        self.assertEqual(m.kind_of("천지연폭포", "NA"), "폭포")
        self.assertEqual(m.kind_of("송악산", "NA"), "오름·산")
        self.assertEqual(m.kind_of("제주4.3평화공원", "VE"), "문화·역사")  # 문화시설은 이름과 관계없이
        self.assertEqual(m.kind_of("이름모를곳", "NA"), "바위·절벽")
        self.assertEqual(m.kind_of("월정리해안도로", "NA"), "해안도로")
        self.assertEqual(m.kind_of("산지천", "NA"), "공원·숲")  # '산' 이 들어 있어도 오름이 아님

    def test_들르는_길(self):
        self.assertEqual(m.detour_of(0.2), "길가")
        self.assertEqual(m.detour_of(1.2), "조금 들어감")
        self.assertEqual(m.detour_of(2.44), "멀리 들어감(약 2.4km)")

    def test_소개_줄이기(self):
        got = m.short_desc("첫 문장입니다.<br>둘째 문장도 있어요! " + "아주 긴 셋째 문장 " * 20)
        self.assertEqual(got, "첫 문장입니다. 둘째 문장도 있어요!")
        self.assertTrue(m.short_desc("가" * 300).endswith("…"))
        self.assertEqual(m.short_desc(""), "")

    def test_넣을_수_있는_곳(self):
        self.assertTrue(m.usable(cand("용머리해안")))
        self.assertTrue(m.usable(cand("박물관", group="VE", lic="Type3")))
        self.assertFalse(m.usable(cand("바다뷰 카페")))            # 가게
        self.assertFalse(m.usable(cand("용머리해안", lic="Type4")))  # 쓸 수 없는 사진
        self.assertFalse(m.usable(cand("용머리해안", image="")))      # 사진 없음
        self.assertFalse(m.usable(cand("레일바이크", group="LS")))   # 자연·역사·문화시설이 아님
        self.assertFalse(m.usable(cand("감귤체험농장", group="EX")))  # 체험은 대부분 영업장
        self.assertFalse(m.usable(cand("소심한 책방", group="VE")))    # 영업장 낱말
        self.assertFalse(m.usable(cand("아쿠아플라넷 제주", group="VE")))  # 영업장 이름 목록

    def test_구간마다_고르기_자연_먼저_가까운_순(self):
        cs = [cand("박물관", "VE", 0.1), cand("먼 해변", "NA", 1.4), cand("가까운 해변", "NA", 0.2)]
        self.assertEqual([c["title"] for c in m.pick_for_segment(cs, have=0)], ["가까운 해변", "먼 해변", "박물관"])

    def test_모자라면_3km_까지_많아야_30곳(self):
        near = [cand(f"가{i}", dist=1.0) for i in range(10)]
        far = [cand(f"나{i}", dist=2.5) for i in range(10)] + [cand("너무 멂", dist=3.5)]
        got = m.pick_for_segment(near + far, have=5)
        self.assertEqual(len(got), 15)  # 있던 5 + 15 = 20 까지만 먼 곳으로 채움
        self.assertNotIn("너무 멂", [c["title"] for c in got])
        many = [cand(f"다{i}", dist=0.5) for i in range(40)]
        self.assertEqual(len(m.pick_for_segment(many, have=6)), 24)  # 6 + 24 = 30


if __name__ == "__main__":
    unittest.main()
