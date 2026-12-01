// 일정 만들기 계산 (화면을 만지지 않는 순수 함수만) — plan.js 가 씁니다.
//
// 왜 AI 가 아니라 계산으로?
//   "어느 인증센터에서 하루를 끊을지" 는 거리만 알면 정확히 정할 수 있고, AI 는 가끔 틀리게 더합니다.
//   그래서 하루 나누기는 여기서 하고, AI 는 나중에 쉼터 고르기·설명만 맡깁니다.

// 출발 인증센터(start)부터 한 바퀴를 days 일로 나눕니다. 하루는 인증센터에서만 끝납니다.
// segKms: 구간 i(인증센터 i → i+1)의 km 10개. 하루 거리들이 평균에서 가장 덜 벗어나는(제곱합이 가장 작은) 끊는 곳을 고릅니다.
// 돌려주는 값: [{ day, from, to, segs: [구간 번호…], km }]  (from·to 는 인증센터 번호)
function splitDays(segKms, days, start = 0) {
  const n = segKms.length;
  const order = [...Array(n).keys()].map((k) => (start + k) % n); // 달리는 순서의 구간 번호
  const total = segKms.reduce((a, b) => a + b, 0);
  const mean = total / days;
  let best = null;

  // 끊는 위치 = 몇 번째 구간 뒤에서 쉬는지(1 ~ n-1). days-1 개를 고르는 모든 경우를 봅니다. (최대 9개 중 4개 = 126가지)
  const pick = (from, left, cuts) => {
    if (left === 0) {
      const bounds = [0, ...cuts, n];
      const kms = bounds.slice(1).map((b, d) => order.slice(bounds[d], b).reduce((a, i) => a + segKms[i], 0));
      const score = kms.reduce((a, k) => a + (k - mean) ** 2, 0);
      if (!best || score < best.score) best = { score, bounds };
      return;
    }
    for (let c = from; c <= n - left; c++) pick(c + 1, left - 1, [...cuts, c]);
  };
  pick(1, days - 1, []);

  return best.bounds.slice(1).map((b, d) => {
    const segs = order.slice(best.bounds[d], b);
    return {
      day: d + 1,
      from: segs[0],
      to: (segs[segs.length - 1] + 1) % n,
      segs,
      km: Math.round(segs.reduce((a, i) => a + segKms[i], 0) * 10) / 10,
    };
  });
}

// "3박 4일" 처럼 부르는 이름
const tripName = (days) => `${days - 1}박 ${days}일`;

if (typeof module !== "undefined") module.exports = { splitDays, tripName };
