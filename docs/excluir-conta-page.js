(async function () {
  const session = window.RalmoAuth ? await window.RalmoAuth.getValidSession() : null;
  const box = document.getElementById("selfDeleteSection");
  const info = document.getElementById("selfDeleteInfo");
  const btn = document.getElementById("selfDeleteBtn");
  const fb = document.getElementById("selfDeleteFeedback");
  if (!session || !box || !btn) return;
  box.hidden = false;
  info.textContent =
    "Você está conectado como " +
    (session.user?.email || "atleta") +
    ". Ao confirmar, sua conta e os dados ligados a ela serão removidos da nuvem. Veja acima o que pode permanecer.";
  btn.addEventListener("click", async () => {
    if (!window.confirm("Tem certeza que deseja excluir sua conta Ralmo definitivamente? Essa ação não pode ser desfeita.")) {
      return;
    }
    btn.disabled = true;
    btn.textContent = "Excluindo...";
    try {
      await window.RalmoAuth.deleteCloudAccount();
      fb.className = "auth-alert is-success";
      fb.textContent = "Conta excluída. Veja acima o que pode permanecer.";
      fb.hidden = false;
      btn.hidden = true;
    } catch (err) {
      fb.className = "auth-alert is-error";
      fb.textContent = err.message || "Falha ao excluir conta.";
      fb.hidden = false;
      btn.disabled = false;
      btn.textContent = "Excluir minha conta na nuvem agora";
    }
  });
})();
