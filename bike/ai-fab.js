// 어느 화면에서든 오른쪽 아래에 떠 있는 AI 버튼.
// 누르면 그 화면의 AI 입력칸(첫 화면: 검색창, 일정 창: 대화창)으로 데려가 바로 쓸 수 있게 커서를 둡니다.
// 입력칸이 없는 화면(루트 창)에서는 링크대로 첫 화면 검색창으로 넘어갑니다.
document.querySelectorAll(".ai-fab").forEach((fab) =>
  fab.addEventListener("click", (e) => {
    const input = document.getElementById(fab.dataset.focus || "");
    if (!input) return;
    e.preventDefault();
    input.scrollIntoView({ block: "center", behavior: "smooth" });
    input.focus({ preventScroll: true });
  }));
