(function () {
  const params = new URLSearchParams(window.location.search);
  const rawCode = (params.get("code") || "").trim().toUpperCase();
  const code = rawCode.replace(/[^A-Z0-9_-]/g, "").slice(0, 24);

  const codeEl = document.getElementById("inviteCodeDisplay");
  const kindEl = document.getElementById("inviteKind");
  const headingEl = document.getElementById("inviteHeading");
  const openAppBtn = document.getElementById("openAppBtn");
  const openPwaBtn = document.getElementById("openPwaBtn");
  const copyBtn = document.getElementById("copyCodeBtn");

  if (code) {
    codeEl.textContent = code;
    openAppBtn.href = `run.ralmo.app://join?code=${encodeURIComponent(code)}`;
    openPwaBtn.href = `aluno.html?code=${encodeURIComponent(code)}`;
    if (code.startsWith("ASS-")) {
      kindEl.textContent = "Convite de Assessoria";
      headingEl.textContent = "Conecte-se ao seu treinador";
    } else if (code.startsWith("EVT-")) {
      kindEl.textContent = "Check-in na Tenda";
      headingEl.textContent = "Confirme sua presença no evento";
    } else {
      kindEl.textContent = "Convite de Grupo";
      headingEl.textContent = "Corra junto no Ralmo";
    }
  } else {
    codeEl.textContent = "SEM CÓDIGO";
    headingEl.textContent = "Abra o Web App do Aluno";
  }

  copyBtn.addEventListener("click", async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      copyBtn.textContent = "Código copiado!";
      setTimeout(() => { copyBtn.textContent = "Copiar código"; }, 2200);
    } catch {
      copyBtn.textContent = code;
    }
  });
})();
