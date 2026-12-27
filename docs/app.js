// Ralmo Flagship Landing Page Interactions
(function () {
  // 1. Tema claro / escuro persistente
  const root = document.documentElement;
  const toggleBtn = document.getElementById("themeToggle");
  const savedTheme = localStorage.getItem("ralmo_web_theme");
  if (savedTheme === "light") {
    root.setAttribute("data-theme", "light");
    if (toggleBtn) toggleBtn.textContent = "🌙";
  }
  toggleBtn?.addEventListener("click", () => {
    const isLight = root.getAttribute("data-theme") === "light";
    if (isLight) {
      root.removeAttribute("data-theme");
      localStorage.setItem("ralmo_web_theme", "dark");
      toggleBtn.textContent = "☀";
    } else {
      root.setAttribute("data-theme", "light");
      localStorage.setItem("ralmo_web_theme", "light");
      toggleBtn.textContent = "🌙";
    }
  });

  // 2. Telemetria animada sutil no hero (S24 + Watch7)
  const heroPace = document.getElementById("heroPace");
  const heroHr = document.getElementById("heroHr");
  const heroDist = document.getElementById("heroDist");
  const watchHr = document.getElementById("watchHr");
  const watchPace = document.getElementById("watchPace");
  const frames = [
    { pace: "4:52", hr: 146, dist: "7,42 km" },
    { pace: "4:50", hr: 147, dist: "7,44 km" },
    { pace: "4:54", hr: 145, dist: "7,45 km" },
    { pace: "4:51", hr: 146, dist: "7,47 km" }
  ];
  let idx = 0;
  setInterval(() => {
    idx = (idx + 1) % frames.length;
    const f = frames[idx];
    if (heroPace) heroPace.textContent = f.pace;
    if (heroHr) heroHr.textContent = `${f.hr} bpm`;
    if (heroDist) heroDist.textContent = f.dist;
    if (watchHr) watchHr.textContent = String(f.hr);
    if (watchPace) watchPace.textContent = `${f.pace}/km`;
  }, 2400);

  // 3. Estúdio de Voz Real (áudios .m4a de estúdio do Ralmo!)
  const QUOTES = {
    sp: "“Bora, campeão! Ritmo firme na Z2, solta o ombro e confia no treino!”",
    rj: "“Manda ver, parceiro! Tá voando baixo, mas mantém a respiração tranquila na boa!”",
    mg: "“Vai devagarinho, uai! Hoje o foco é curtir a rodagem e guardar perna pro final.”",
    rs: "“Bah, que disciplina tri boa! Mantém o ritmo constante que o resultado vem.”",
    ba: "“Isso aí, massa demais! Ritmo leve, energia boa e sorriso no rosto até o fim.”",
    ne: "“Arrochado no controle, visse? Segura o passo firme que hoje o treino tá lindo!”",
    hot_start: "“Ei, saiu forte demais logo na largada! Tira um pouquinho o pé pra sobrar energia até o final.”"
  };

  let persona = "clara";
  let accent = "sp";
  let currentAudio = null;

  const waveBars = document.getElementById("waveBars");
  const playerLabel = document.getElementById("playerLabel");
  const playerQuote = document.getElementById("playerQuote");
  const playBtn = document.getElementById("playVoiceBtn");
  const hotStartBtn = document.getElementById("playHotStartBtn");

  const accentNames = {
    sp: "Paulista",
    rj: "Carioca",
    mg: "Mineiro",
    rs: "Gaúcho",
    ba: "Baiano",
    ne: "Nordestino"
  };

  function updateVoiceUi(isCue) {
    const pName = persona === "clara" ? "Clara" : "Lucas";
    if (playerLabel) {
      playerLabel.textContent = isCue
        ? `${pName} · Alerta de Largada Rápida`
        : `${pName} · Sotaque ${accentNames[accent]}`;
    }
    if (playerQuote) {
      playerQuote.textContent = isCue ? QUOTES.hot_start : QUOTES[accent];
    }
  }

  function playClip(path, isCue) {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    }
    updateVoiceUi(isCue);
    const audio = new Audio(path);
    currentAudio = audio;
    waveBars?.classList.add("playing");
    audio.onended = () => waveBars?.classList.remove("playing");
    audio.onerror = () => waveBars?.classList.remove("playing");
    audio.play().catch(() => waveBars?.classList.remove("playing"));
  }

  document.querySelectorAll(".persona-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".persona-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      persona = btn.dataset.persona;
      updateVoiceUi(false);
    });
  });

  document.querySelectorAll(".accent-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".accent-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      accent = btn.dataset.accent;
      playClip(`audio/${persona}/accent_${accent}.m4a`, false);
    });
  });

  playBtn?.addEventListener("click", () => {
    playClip(`audio/${persona}/accent_${accent}.m4a`, false);
  });

  hotStartBtn?.addEventListener("click", () => {
    playClip(`audio/clara/cue_hot_start.m4a`, true);
  });

  // 4. Switch de cobrança Anual <-> Mensal
  const proPrice = document.getElementById("proPrice");
  const proSub = document.getElementById("proSub");
  document.querySelectorAll(".billing-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".billing-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (btn.dataset.plan === "annual") {
        if (proPrice) proPrice.innerHTML = 'R$ 12,49<span style="font-size:1rem;color:var(--muted);font-weight:600">/mês</span>';
        if (proSub) proSub.textContent = "Cobrado R$ 149,90/ano · Cancele quando quiser na Google Play.";
      } else {
        if (proPrice) proPrice.innerHTML = 'R$ 19,90<span style="font-size:1rem;color:var(--muted);font-weight:600">/mês</span>';
        if (proSub) proSub.textContent = "Sem fidelidade · Cancele quando quiser na Google Play.";
      }
    });
  });
})();
