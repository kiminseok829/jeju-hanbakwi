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

// 구간마다 지나는 점들(위경도): 인증센터 → 길가 쉼터들(길 순서) → 다음 인증센터.
// 실제 자전거길 좌표가 없어 쉼터를 길잡이로 쓰는 "개략도" 입니다. 길에서 들어가는 곳은 빼서 지그재그를 줄입니다.
function routeLatLngs(checkpoints, spots) {
  return checkpoints.map((cp, i) => {
    const next = checkpoints[(i + 1) % checkpoints.length];
    const mids = spots.filter((s) => s.seg === i && s.detour === "길가").map((s) => [s.lat, s.lng]);
    return [[cp.lat, cp.lng], ...mids, [next.lat, next.lng]];
  });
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
if (typeof module !== "undefined") module.exports = { makeProjection, routeLatLngs, resample, slopeKinds, SLOPE_GRADE };
