// 관리자 화면이 서버를 부르는 곳 (화면 파일 admin.js 는 fetch 를 직접 쓰지 않고 이 함수만 씁니다).
//
// 왜 remote.js 의 apiGet 을 안 쓰나?
//   apiGet 은 내 PC 서버가 안 되면 배포 서버로 옮겨 갑니다. 관리자 토큰은 그 토큰을 준 서버에서만 맞기 때문에
//   (서버마다 .env 가 다름) 중간에 서버가 바뀌면 403 이 납니다. 그래서 관리자는 처음 고른 서버 하나만 씁니다.
//   내 PC 에서 열면 내 PC 서버(8000), 배포 주소에서 열면 배포 서버. (ON_MY_PC · DEPLOYED_API 는 remote.js)

const ADMIN_API = ON_MY_PC ? "http://localhost:8000" : DEPLOYED_API;
const TOKEN_KEY = "bike-admin-token"; // 탭을 닫으면 사라지는 sessionStorage 에 둠

const adminToken = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (t) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

// → { ok, status, data }. 서버에 닿지 못하면 status 0. 예외를 던지지 않아 화면이 멈추지 않습니다.
async function adminRequest(method, path, body) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const token = adminToken.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetch(`${ADMIN_API}${path}`, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(10000),
    });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch (e) {
    console.warn("관리자 서버 요청 실패:", e.message);
    return { ok: false, status: 0, data: null };
  }
}
