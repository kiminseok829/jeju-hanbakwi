// 구간 카드의 "입체 미니 지도" 를 그리는 데 쓰는 계산 (화면을 만지지 않는 순수 함수만)
//
// 왜 따로 두나?
//   위경도 → 그림 좌표 바꾸기, 경사 나누기는 계산이라 화면 없이 확인할 수 있게 떼어 둡니다.
//   그리기는 app.js 의 courseMapSvg 가 합니다.

const MAP_W = 600;          // 그림 좌표계 너비 (섬 전체가 들어감)
const SLOPE_GRADE = 1.5;    // 경사도(%)가 이보다 크면 오르막, -이보다 작으면 내리막, 그 사이는 평지

// 섬 전체를 MAP_W 너비에 맞추는 변환을 만듭니다. 위도 1도와 경도 1도의 실제 길이가 달라 cos(위도)를 곱합니다.
function makeProjection(points) {
  const k = Math.cos((33.4 * Math.PI) / 180);
  const xs = points.map((p) => p[1] * k);
  const ys = points.map((p) => p[0]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const pad = 20, scale = (MAP_W - pad * 2) / (maxX - minX);
  return {
    height: Math.round((maxY - minY) * scale + pad * 2),
    toXY: ([lat, lng]) => [pad + (lng * k - minX) * scale, pad + (maxY - lat) * scale],
  };
}

// 점들이 상자(box: x, y, w, h) 안에 꽉 차도록 비율을 지켜 늘리고 가운데에 놓는 변환. 구간 확대 지도에 씁니다.
function fitBox(points, box, pad) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const x1 = Math.min(...xs), x2 = Math.max(...xs), y1 = Math.min(...ys), y2 = Math.max(...ys);
  const scale = Math.min((box.w - pad * 2) / Math.max(x2 - x1, 1e-9), (box.h - pad * 2) / Math.max(y2 - y1, 1e-9));
  const ox = box.x + (box.w - (x2 - x1) * scale) / 2 - x1 * scale;
  const oy = box.y + (box.h - (y2 - y1) * scale) / 2 - y1 * scale;
  return ([x, y]) => [x * scale + ox, y * scale + oy];
}

// 랜드마크 이름이 서로 겹치지 않게 고릅니다. 앞에 있을수록 먼저 뽑고,
// 이미 뽑은 것과 gap 보다, 피할 점(출발·도착 표시)과 avoidGap 보다 가까우면 건너뜁니다.
function pickSpaced(items, gap, max, avoid = [], avoidGap = gap) {
  const chosen = [];
  for (const it of items) {
    const far = (p, g) => Math.hypot(p[0] - it.xy[0], p[1] - it.xy[1]) >= g;
    if (chosen.length < max && chosen.every((c) => far(c.xy, gap)) && avoid.every((p) => far(p, avoidGap))) chosen.push(it);
  }
  return chosen;
}

// 꺾은선을 길이에 맞춰 n 개의 점으로 고르게 다시 찍습니다. (고도 자료 n 칸과 짝을 맞추려고)
function resample(poly, n) {
  const d = [0];
  for (let i = 1; i < poly.length; i++) d.push(d[i - 1] + Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]));
  const total = d[d.length - 1] || 1;
  const out = [];
  for (let k = 0; k < n; k++) {
    const t = (total * k) / (n - 1);
    let j = 1;
    while (j < poly.length - 1 && d[j] < t) j++;
    const seg = d[j] - d[j - 1] || 1, r = Math.min(1, Math.max(0, (t - d[j - 1]) / seg));
    out.push([poly[j - 1][0] + (poly[j][0] - poly[j - 1][0]) * r, poly[j - 1][1] + (poly[j][1] - poly[j - 1][1]) * r]);
  }
  return out;
}

// 고도 칸 사이마다 "up" · "down" · "flat" 을 정합니다.
// 카카오맵 고도는 들쭉날쭉해서 앞뒤 칸과 평균(3칸 이동평균)을 낸 뒤 경사도로 나눕니다.
function slopeKinds(profile, km) {
  const n = profile.length;
  const smooth = profile.map((_, i) => {
    const w = profile.slice(Math.max(0, i - 1), Math.min(n, i + 2));
    return w.reduce((a, b) => a + b, 0) / w.length;
  });
  const stepM = ((km || 1) * 1000) / (n - 1);
  return smooth.slice(1).map((h, i) => {
    const grade = ((h - smooth[i]) / stepM) * 100;
    return grade > SLOPE_GRADE ? "up" : grade < -SLOPE_GRADE ? "down" : "flat";
  });
}

// 브라우저 밖(node)에서 테스트할 수 있게 내보냅니다. 브라우저에서는 그냥 전역 함수로 씁니다.
if (typeof module !== "undefined") module.exports = { makeProjection, fitBox, pickSpaced, resample, slopeKinds, SLOPE_GRADE };
