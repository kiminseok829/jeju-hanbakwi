// 관리자 AI 에게 시키기: 말 → 서버(AI 제안) → 미리보기 → (더 말해서 고치기 …) → 확정(적용).
// AI 답은 DB 에 바로 들어가지 않습니다. 서버가 검사한 제안만 보이고, 체크한 것만 /ai/apply 로 보냅니다.
// 이어 말하기는 일정 짜기 대화처럼 앞 대화(aiHistory)와 지금 초안(aiChanges)을 함께 보내 AI 가 초안을 고치게 합니다.
// 그리기 계산은 admin-core.js(aiChangeTitle·aiChangeDiff), 서버 부르기는 admin-api.js. $·el·loadList 는 admin.js.

let aiChanges = []; // 지금 미리보기의 제안들 (= 이어 말할 때 보내는 초안)
let aiHistory = []; // 관리자와 AI 가 나눈 말 [{role, text}]

function drawAiChat() {
  $("ai-chat").replaceChildren(...aiHistory.map((h) =>
    el("li", { className: `ai-turn ${h.role}` }, [el("b", { textContent: h.role === "user" ? "나" : "AI" }), document.createTextNode(` ${h.text}`)])));
  $("ai-chat").hidden = !aiHistory.length;
  $("ai-chat").scrollTop = $("ai-chat").scrollHeight;
  // 초안이 있으면 "더 말하기" 로 (같은 칸에 고칠 점을 적음)
  const going = aiHistory.length > 0;
  $("ai-ask").textContent = going ? "더 말하기" : "AI 에게 묻기";
  $("ai-message").placeholder = going
    ? "더 고칠 점을 말해 주세요. 예) 우비 이유는 더 짧게 / 보조배터리도 넣어 줘 / 지우기는 빼 줘"
    : "예) 우비랑 보조배터리 준비물에 추가해 줘 / 준비물 분류 정리해 줘 / 용두암 한마디 다듬어 줘";
}

function aiBusy(on, text) {
  $("ai-ask").disabled = on;
  $("ai-apply").disabled = on;
  $("ai-msg").textContent = text || "";
}

function aiClear() {
  aiChanges = [];
  aiHistory = [];
  drawAiChat();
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
  aiBusy(false, aiChanges.length
    ? `초안 ${aiChanges.length}개 — 더 고칠 점은 위 칸에 말하고, 괜찮으면 확정을 눌러 주세요. (아직 반영 안 됨)`
    : "바꿀 것이 없어요. 다르게 말해 보세요.");
}

$("ai-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const message = $("ai-message").value.trim();
  if (!message) return;
  // 실패해도 지금 초안·대화는 그대로 둠 (다시 말할 수 있게)
  aiBusy(true, aiHistory.length ? "AI 가 초안을 고치는 중… (10초쯤)" : "AI 가 바꿀 것을 고르는 중… (10초쯤)");
  const res = await adminRequest("POST", "/bike/admin/ai/plan", { message, history: aiHistory, draft: aiChanges });
  if (handleAuthFail(res)) return aiBusy(false);
  if (!res.ok) return aiBusy(false, statusMessage(res.status, res.data?.detail));
  aiHistory = aiNextHistory(aiHistory, message, res.data.reply || res.data.summary);
  $("ai-message").value = "";
  drawAiChat();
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

$("ai-cancel").addEventListener("click", () => { aiClear(); aiBusy(false, "대화를 지웠어요. 아무것도 바뀌지 않았어요."); });
