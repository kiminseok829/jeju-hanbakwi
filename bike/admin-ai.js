// 관리자 AI 에게 시키기: 말 → 서버(AI 제안) → 미리보기에서 고르기 → 적용.
// AI 답은 DB 에 바로 들어가지 않습니다. 서버가 검사한 제안만 보이고, 체크한 것만 /ai/apply 로 보냅니다.
// 그리기 계산은 admin-core.js(aiChangeTitle·aiChangeDiff), 서버 부르기는 admin-api.js. $·el·loadList 는 admin.js.

let aiChanges = []; // 지금 미리보기의 제안들

function aiBusy(on, text) {
  $("ai-ask").disabled = on;
  $("ai-apply").disabled = on;
  $("ai-msg").textContent = text || "";
}

function aiClear() {
  aiChanges = [];
  $("ai-preview").hidden = true;
  $("ai-list").replaceChildren();
  $("ai-skipped").replaceChildren();
}

function aiDiffRow(d) {
  const kids = [el("span", { className: "ai-field", textContent: d.label })];
  if (d.before !== null) kids.push(el("del", { textContent: d.before }));
  if (d.before !== null && d.after !== null) kids.push(document.createTextNode(" → "));
  if (d.after !== null) kids.push(el("ins", { textContent: d.after }));
  return el("div", { className: "ai-diff" }, kids);
}

function drawAiPreview(plan) {
  aiChanges = plan.changes;
  $("ai-summary").textContent = plan.summary || "";
  $("ai-list").replaceChildren(...aiChanges.map((ch, i) => {
    // 지우기는 기본으로 체크하지 않음 (한 번 더 보고 고르게)
    const box = el("input", { type: "checkbox", checked: ch.op !== "delete", id: `ai-ch-${i}` });
    box.dataset.index = String(i);
    return el("li", { className: `admin-ai-item op-${ch.op}` }, [
      el("label", { htmlFor: box.id }, [box, el("b", { textContent: ` ${aiChangeTitle(ch)}` })]),
      ...aiChangeDiff(ch).map(aiDiffRow),
      ch.reason ? el("small", { textContent: `까닭: ${ch.reason}` }) : "",
    ]);
  }));
  $("ai-skipped").replaceChildren(...plan.skipped.map((t) => el("li", { textContent: `빼 둔 것: ${t}` })));
  $("ai-preview").hidden = false;
  $("ai-apply").hidden = !aiChanges.length;
  aiBusy(false, aiChanges.length ? `바꿀 것 ${aiChanges.length}개 — 확인하고 적용을 눌러 주세요. (아직 반영 안 됨)` : "바꿀 것이 없어요.");
}

$("ai-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = $("ai-message").value.trim();
  if (!message) return;
  aiClear();
  aiBusy(true, "AI 가 바꿀 것을 고르는 중… (10초쯤)");
  const res = await adminRequest("POST", "/bike/admin/ai/plan", { message });
  if (handleAuthFail(res)) return aiBusy(false);
  if (!res.ok) return aiBusy(false, statusMessage(res.status, res.data?.detail));
  drawAiPreview(res.data);
});

$("ai-apply").addEventListener("click", async () => {
  const picked = [...$("ai-list").querySelectorAll("input[type=checkbox]:checked")].map((b) => aiChanges[Number(b.dataset.index)]);
  if (!picked.length) return void ($("ai-msg").textContent = "적용할 것을 하나 이상 골라 주세요.");
  if (picked.some((c) => c.op === "delete") && !confirm("지우기가 들어 있어요. 되돌릴 수 없는데 적용할까요?")) return;
  aiBusy(true, "적용하는 중…");
  const res = await adminRequest("POST", "/bike/admin/ai/apply", { changes: picked });
  if (handleAuthFail(res)) return aiBusy(false);
  if (!res.ok) return aiBusy(false, statusMessage(res.status, res.data?.detail));
  aiClear();
  const skipped = res.data.skipped.length ? ` (건너뜀 ${res.data.skipped.length}: ${res.data.skipped.join(", ")})` : "";
  aiBusy(false, `${res.data.applied}개를 반영했어요.${skipped}`);
  $("ai-message").value = "";
  loadList(); // 지금 탭 목록을 새로 받아 바뀐 것을 보여 줌
});

$("ai-cancel").addEventListener("click", () => { aiClear(); aiBusy(false, "취소했어요. 아무것도 바뀌지 않았어요."); });
