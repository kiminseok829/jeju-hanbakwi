// 관리자 화면 그리기와 누르기. 계산은 admin-core.js, 서버 부르기는 admin-api.js.
// 서버가 준 글자는 모두 textContent 로 넣습니다 (자료 안의 글자가 화면 코드로 실행되지 않게).

const $ = (id) => document.getElementById(id);

const state = { kind: "spots", items: [], next: null, query: null, editing: null }; // editing: 고치는 줄 (새로 추가면 null)
// next: 다음 쪽 커서(없으면 마지막 쪽), query: 지금 목록의 찾기 조건 ("더 보기" 는 같은 조건으로 이어 받음)

function el(tag, props = {}, children = []) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// ---------------------------------------------------------------- 로그인 · 로그아웃

function showLoggedIn(on) {
  $("admin-login").hidden = on;
  $("admin-panel").hidden = !on;
  $("admin-who").hidden = !on;
  $("admin-logout").hidden = !on;
}

// 401·403 이면 토큰을 버리고 로그인 화면으로 (서버가 "관리자 아님" 이라고 했으니까)
function handleAuthFail(res) {
  if (res.status !== 401 && res.status !== 403) return false;
  adminToken.clear();
  showLoggedIn(false);
  $("login-msg").textContent = statusMessage(res.status);
  return true;
}

$("admin-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("login-btn").disabled = true;
  $("login-msg").textContent = "확인하는 중…";
  const res = await adminRequest("POST", "/bike/admin/login", { username: $("login-user").value, password: $("login-pass").value });
  $("login-btn").disabled = false;
  $("login-pass").value = "";
  if (!res.ok) {
    // 서버에 못 닿으면 어느 서버를 불렀는지도 알려 줌 (내 PC 에서는 서버를 따로 켜야 해서 자주 헷갈림)
    const where = res.status === 0 ? ` (부른 서버: ${ADMIN_API}${ON_MY_PC ? " — start.cmd 로 서버를 켜 주세요" : ""})` : "";
    $("login-msg").textContent = res.status === 401 ? "아이디 또는 비밀번호가 틀렸어요." : statusMessage(res.status, res.data?.detail) + where;
    return;
  }
  adminToken.set(res.data.token);
  $("login-msg").textContent = "";
  showLoggedIn(true);
  loadList();
});

$("admin-logout").addEventListener("click", () => {
  adminToken.clear();
  showLoggedIn(false);
  $("login-msg").textContent = "로그아웃했어요.";
});

// ---------------------------------------------------------------- 탭 · 찾기 · 목록

function drawTabs() {
  $("admin-tabs").replaceChildren(...Object.entries(KINDS).map(([kind, info]) => {
    const tab = el("button", { type: "button", className: "admin-tab", textContent: info.label });
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", String(kind === state.kind));
    tab.addEventListener("click", () => {
      state.kind = kind;
      $("search-q").value = "";
      drawTabs();
      loadList();
    });
    return tab;
  }));
  $("search-seg").hidden = state.kind !== "spots";
  $("add-btn").hidden = !KINDS[state.kind].canCreate;
}

function drawSegmentFilter() {
  const opts = [el("option", { value: "", textContent: "모든 구간" })];
  for (let i = 1; i <= 10; i++) opts.push(el("option", { value: String(i), textContent: `${i}구간` }));
  $("search-seg").replaceChildren(...opts);
}

// more=true 면 "더 보기": 같은 찾기 조건으로 다음 쪽을 받아 아래에 이어 붙입니다.
async function loadList(more = false) {
  const kind = state.kind;
  if (!more) {
    state.query = { q: $("search-q").value, segment: $("search-seg").value };
    state.items = [];
    state.next = null;
    $("admin-list").replaceChildren();
  }
  $("list-msg").textContent = "불러오는 중…";
  $("list-more").hidden = true;
  const res = await adminRequest("GET", listQuery(kind, { ...state.query, cursor: more ? state.next : null }));
  if (kind !== state.kind) return; // 그사이 다른 탭을 눌렀으면 버림
  if (handleAuthFail(res)) return;
  if (!res.ok) { $("list-msg").textContent = statusMessage(res.status, res.data?.detail); return; }
  state.items = [...state.items, ...res.data.items];
  state.next = res.data.next_cursor || null;
  $("list-msg").textContent = state.items.length
    ? `${KINDS[kind].label} ${res.data.total}개 중 ${state.items.length}개` : "찾는 자료가 없어요.";
  $("list-more").hidden = !state.next;
  drawList();
}

function drawList() {
  const kind = state.kind;
  $("admin-list").replaceChildren(...state.items.map((row) => {
    const edit = el("button", { type: "button", className: "btn btn-line", textContent: "고치기" });
    edit.addEventListener("click", () => openEditor(row));
    const actions = [edit];
    if (KINDS[kind].canCreate) {
      const del = el("button", { type: "button", className: "btn admin-danger", textContent: "지우기" });
      del.addEventListener("click", () => removeRow(row));
      actions.push(del);
    }
    return el("li", { className: "admin-row" }, [
      el("div", { className: "admin-row-text" }, [
        el("b", { textContent: rowTitle(kind, row) }),
        el("small", { textContent: rowSub(kind, row) }),
      ]),
      el("div", { className: "admin-row-actions" }, actions),
    ]);
  }));
}

$("admin-search").addEventListener("submit", (e) => { e.preventDefault(); loadList(); });
$("search-seg").addEventListener("change", () => loadList());
$("list-more").addEventListener("click", () => loadList(true));

// ---------------------------------------------------------------- 지우기

async function removeRow(row) {
  const name = rowTitle(state.kind, row);
  if (!confirm(`"${name}" 을(를) 지울까요? 되돌릴 수 없어요.`)) return;
  const res = await adminRequest("DELETE", `/bike/admin/${state.kind}/${encodeURIComponent(row.id)}`);
  if (handleAuthFail(res)) return;
  if (!res.ok && res.status !== 404) { $("list-msg").textContent = statusMessage(res.status, res.data?.detail); return; }
  await loadList();
  $("list-msg").textContent = `"${name}" 을(를) 지웠어요.`;
}

// ---------------------------------------------------------------- 추가 · 고치기 창

function fieldInput(f, value, locked) {
  const id = `f-${f.name}`;
  let input;
  if (f.type === "bool") input = el("input", { id, type: "checkbox", checked: Boolean(value) });
  else if (f.type === "longtext") input = el("textarea", { id, rows: 3, value: value ?? "" });
  else {
    input = el("input", { id, value: value ?? "" });
    if (f.type === "int" || f.type === "float") { input.type = "number"; input.step = f.type === "int" ? "1" : "any"; }
  }
  input.name = f.name;
  input.required = Boolean(f.required) && f.type !== "bool";
  input.disabled = locked;
  return el("label", { className: f.type === "bool" ? "admin-field check" : "admin-field" },
    f.type === "bool" ? [input, f.label] : [f.label, input]);
}

function openEditor(row) {
  const kind = state.kind;
  state.editing = row;
  const form = row ? toForm(kind, row) : {};
  $("edit-title").textContent = row ? `${KINDS[kind].label} 고치기 — ${rowTitle(kind, row)}` : `${KINDS[kind].label} 새로 추가`;
  $("edit-fields").replaceChildren(...KINDS[kind].fields.map((f) => fieldInput(f, form[f.name], Boolean(row && f.lockOnEdit))));
  $("edit-msg").textContent = "";
  $("edit-dialog").showModal();
}

$("add-btn").addEventListener("click", () => openEditor(null));
$("edit-cancel").addEventListener("click", () => $("edit-dialog").close());

$("edit-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const kind = state.kind;
  const values = {};
  for (const f of KINDS[kind].fields) {
    const input = $(`f-${f.name}`);
    values[f.name] = f.type === "bool" ? input.checked : input.value;
  }
  const body = toBody(kind, values);
  const row = state.editing;
  if (row && "id" in row && KINDS[kind].fields.some((f) => f.name === "id")) body.id = row.id; // 번호는 그대로
  $("edit-save").disabled = true;
  $("edit-msg").textContent = "저장하는 중…";
  const res = row
    ? await adminRequest("PUT", `/bike/admin/${kind}/${encodeURIComponent(row.id)}`, body)
    : await adminRequest("POST", `/bike/admin/${kind}`, body);
  $("edit-save").disabled = false;
  if (handleAuthFail(res)) { $("edit-dialog").close(); return; }
  if (!res.ok) { $("edit-msg").textContent = statusMessage(res.status, res.data?.detail); return; }
  $("edit-dialog").close();
  await loadList();
  $("list-msg").textContent = `"${rowTitle(kind, res.data)}" 을(를) 저장했어요.`;
});

// ---------------------------------------------------------------- 시작

drawSegmentFilter();
drawTabs();
if (adminToken.get()) { showLoggedIn(true); loadList(); } // 기한이 지났으면 loadList 가 403 을 받고 로그인으로 돌려보냄
