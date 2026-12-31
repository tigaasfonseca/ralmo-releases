// Ralmo Editorial Web Interactions — 60fps Slideshow, Web Audio Visualizer, Reveal & Spotlight
(function () {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  // 1. Navbar scroll state (transparent over hero -> solid after scroll)
  const navbar = document.getElementById("topNavbar");
  const updateNav = () => {
    if (!navbar) return;
    if (window.scrollY > 48) {
      navbar.classList.remove("navbar--over-hero");
    } else if (document.getElementById("heroWrap")) {
      navbar.classList.add("navbar--over-hero");
    }
  };
  window.addEventListener("scroll", updateNav, { passive: true });
  updateNav();

  // 2. Theme handled globally by site/theme.js

  // 3. Mobile Drawer
  const menuBtn = document.getElementById("mobileMenuBtn");
  const drawer = document.getElementById("mobileDrawer");
  menuBtn?.addEventListener("click", () => {
    const open = drawer.classList.toggle("open");
    menuBtn.querySelector("use")?.setAttribute("href", open ? "#i-x" : "#i-menu");
  });
  drawer?.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      drawer.classList.remove("open");
      menuBtn?.querySelector("use")?.setAttribute("href", "#i-menu");
    })
  );

  // 4. Hero Cinematic Slideshow (crossfade + Ken Burns + progress bar)
  const SCENES = [
    { meta: "IBIRAPUERA, SP · 06:14 · Z2 BASE", zone: "Z2 · NO CONTROLE", clock: "00:34:18", pace: "04:52", hr: "146 BPM", cue: "Clara: “Paciência impecável em Z2. Ombros soltos até o km 8.”" },
    { meta: "ORLA DO RIO, RJ · 06:42 · LONGÃO", zone: "Z2 · RESISTÊNCIA", clock: "01:12:04", pace: "05:08", hr: "142 BPM", cue: "Lucas: “Ritmo constante na orla. Lembra da hidratação agora.”" },
    { meta: "PAULISTA, SP · 18:25 · LIMIAR Z4", zone: "Z4 · FIRME", clock: "00:26:50", pace: "04:19", hr: "168 BPM", cue: "Clara: “Quase lá! Faltam 90 segundos pra fechar o bloco forte.”" },
    { meta: "PISTA NOTURNA · 20:10 · TIRO Z5", zone: "Z5 · RECUPERAÇÃO", clock: "00:19:40", pace: "03:54", hr: "178 BPM", cue: "Lucas: “Tiro entregue! Respira fundo e caminha 60 segundos.”" }
  ];

  const heroWrap = document.getElementById("heroWrap");
  const slides = Array.from(document.querySelectorAll(".hero-slide"));
  const sceneTabs = Array.from(document.querySelectorAll(".scene-tab"));
  const SLIDE_MS = 7000;
  let activeScene = 0;
  let slideTimer = null;

  function applyScene(idx) {
    activeScene = ((idx % SCENES.length) + SCENES.length) % SCENES.length;
    slides.forEach((s, i) => s.classList.toggle("is-active", i === activeScene));
    sceneTabs.forEach((t, i) => {
      const isAct = i === activeScene;
      t.classList.toggle("is-active", isAct);
      t.setAttribute("aria-selected", String(isAct));
      if (isAct) {
        const bar = t.querySelector(".scene-bar i");
        if (bar) {
          bar.style.animation = "none";
          void bar.offsetWidth;
          bar.style.animation = "";
        }
      }
    });
    const d = SCENES[activeScene];
    const meta = document.getElementById("heroSceneMeta");
    const zone = document.getElementById("hudZone");
    const clock = document.getElementById("hudClock");
    const pace = document.getElementById("hudPace");
    const hr = document.getElementById("hudHr");
    const cue = document.getElementById("hudCue");
    if (meta) meta.textContent = d.meta;
    if (zone) zone.textContent = d.zone;
    if (clock) clock.textContent = d.clock;
    if (pace) pace.innerHTML = `${d.pace}<span>/KM</span>`;
    if (hr) hr.textContent = d.hr;
    if (cue) cue.textContent = d.cue;
  }

  function startAutoSlide() {
    if (prefersReduced || !slides.length) return;
    stopAutoSlide();
    slideTimer = setInterval(() => applyScene(activeScene + 1), SLIDE_MS);
  }
  function stopAutoSlide() {
    if (slideTimer) clearInterval(slideTimer);
    slideTimer = null;
  }

  sceneTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      applyScene(Number(tab.dataset.scene));
      startAutoSlide();
    });
  });

  const dockBar = document.querySelector(".hero-dock-bar");
  dockBar?.addEventListener("pointerenter", () => { heroWrap?.classList.add("is-paused"); stopAutoSlide(); });
  dockBar?.addEventListener("pointerleave", () => { heroWrap?.classList.remove("is-paused"); startAutoSlide(); });
  document.addEventListener("visibilitychange", () => (document.hidden ? stopAutoSlide() : startAutoSlide()));
  startAutoSlide();

  // 5. Scroll Reveal (IntersectionObserver) + Count-Up Numbers
  const revealEls = document.querySelectorAll("[data-reveal]");
  const countEls = document.querySelectorAll("[data-count]");
  const animateCount = (el) => {
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || "";
    if (prefersReduced) { el.textContent = target + suffix; return; }
    const start = performance.now();
    const dur = 950;
    const step = (now) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(2, -10 * t);
      el.textContent = Math.round(target * eased) + suffix;
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          entry.target.querySelectorAll?.("[data-count]").forEach(animateCount);
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -36px 0px" }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
    countEls.forEach(animateCount);
  }

  // 6. Subtle Cursor Spotlight on Cards (fine pointer only)
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".spotlight-card").forEach((card) => {
      let raf = 0;
      card.addEventListener("pointermove", (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--mx", `${e.clientX - r.left}px`);
          card.style.setProperty("--my", `${e.clientY - r.top}px`);
        });
      });
    });
  }

  // 7. Gentle Parallax on Interstitial Photo
  const pImg = document.getElementById("parallaxImg");
  if (pImg && !prefersReduced) {
    window.addEventListener("scroll", () => {
      const r = pImg.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      const pct = (r.top / window.innerHeight) * 24;
      pImg.style.transform = `translate3d(0, ${pct}px, 0)`;
    }, { passive: true });
  }

  // 8. Voice Studio — Real Web Audio API AnalyserNode + HiDPI Canvas
  const QUOTES = {
    clara: {
      sp: "“Boa, tô gostando de ver! Ritmo mó redondinho, coração tranquilo — segue firme que hoje o treino vai render demais, meu!”",
      rj: "“Coé, que corrida maneira, viu? Solta os ombros, mantém a respiração na maior paz e curte cada passo desse treino hoje!”",
      mg: "“Ô, trem bão demais da conta! Vai devagarim, sem pressa nenhuma, curtindo a passada macia pra sobrar energia lá na frente, viu?”",
      ba: "“Oxente, que energia massa nesse treino! Solta o sorriso, mantém a passada leve e deixa o ritmo fluir retado até o fim!”",
      ne: "“Tá arretado demais de acompanhar, visse? Sem se avexar, mantém essa cadência firme e o coração tranquilo que o resultado vem certo!”",
      rs: "“Bah, que disciplina tri boa de ver! Postura alinhada, respiração constante e foco total no teu objetivo — capricha nessa passada!”"
    },
    lucas: {
      sp: "“Aí sim, mano! Passada mó firme, batimento no controle e cabeça no treino — bora fechar esse bloco no capricho!”",
      rj: "“Coé, parceria! Tá encaixando um ritmo sinistro demais — mantém a respiração de boa e segue firme até o final!”",
      mg: "“Uai, sô, trem bão demais! Vai na manha, sem pressa, mantendo a passada macia e o coração tranquilo pra fechar bonito!”",
      ba: "“Oxe, massa demais esse ritmo, viu? Tá retado! Solta o corpo, mantém a vibe boa e deixa a passada fluir suave!”",
      ne: "“Arretado demais, visse? Sem se avexar — segura essa cadência constante e o coração controlado que hoje você fecha com moral!”",
      rs: "“Bah, tchê, que baita constância! Tá tri bom — postura firme, passada parelha e foco total pra construir evolução de verdade!”"
    },
    hot_start: "“Opa... calma na largada. Você saiu forte demais pro começo. Segura um pouquinho agora pra sobrar energia até o final.”",
    praise: "“Isso aí, disciplina impecável! Segurando o ritmo certinho você evolui mais rápido e sem risco de lesão.”"
  };
  const ACCENT_NAMES = { sp: "Paulista", rj: "Carioca", mg: "Mineiro", rs: "Gaúcho", ba: "Baiano", ne: "Nordestino" };

  let persona = "clara";
  let accent = "sp";
  let activeCue = null;

  const audioEl = document.getElementById("voiceAudio");
  const canvas = document.getElementById("voiceCanvas");
  const ctx2d = canvas?.getContext("2d");
  const playerLabel = document.getElementById("playerLabel");
  const playerTime = document.getElementById("playerTime");
  const playerQuote = document.getElementById("playerQuote");
  const playBtn = document.getElementById("playVoiceBtn");
  const playIcon = document.getElementById("playVoiceIcon");
  const playText = document.getElementById("playVoiceText");

  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let vizRaf = 0;

  function ensureAudioGraph() {
    if (!audioEl || audioCtx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioCtx = new AudioCtx();
    const src = audioCtx.createMediaElementSource(audioEl);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.82;
    src.connect(analyser);
    analyser.connect(audioCtx.destination);
    freqData = new Uint8Array(analyser.frequencyBinCount);
  }

  function resizeCanvas() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 420;
    const h = 96;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx2d?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawBars(values) {
    if (!canvas || !ctx2d) return;
    const w = canvas.clientWidth || 420;
    const h = 96;
    ctx2d.clearRect(0, 0, w, h);
    const count = 32;
    const gap = 5;
    const barW = (w - gap * (count - 1)) / count;
    const mid = h / 2;
    for (let i = 0; i < count; i++) {
      const v = values ? values[i] / 255 : 0.08 + 0.04 * Math.sin(i * 0.7);
      const barH = Math.max(4, v * (h - 14));
      ctx2d.fillStyle = values && v > 0.25 ? "#ff4a26" : "rgba(255, 74, 38, 0.36)";
      const x = i * (barW + gap);
      const y = mid - barH / 2;
      ctx2d.fillRect(x, y, barW, barH);
    }
  }

  function renderLoop() {
    if (!audioEl || audioEl.paused || audioEl.ended) {
      drawBars(null);
      return;
    }
    if (analyser && freqData) {
      analyser.getByteFrequencyData(freqData);
      drawBars(freqData);
    }
    vizRaf = requestAnimationFrame(renderLoop);
  }

  const fmtTime = (s) => {
    if (!Number.isFinite(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60).toString().padStart(2, "0");
    return `${m}:${sec}`;
  };

  function updateVoiceUi() {
    if (activeCue === "hot_start") {
      if (playerLabel) playerLabel.textContent = "Clara · Alerta de Largada Rápida";
      if (playerQuote) playerQuote.textContent = QUOTES.hot_start;
    } else if (activeCue === "praise") {
      if (playerLabel) playerLabel.textContent = "Clara · Elogio de Paciência Z2";
      if (playerQuote) playerQuote.textContent = QUOTES.praise;
    } else {
      const name = persona === "clara" ? "Clara" : "Lucas";
      if (playerLabel) playerLabel.textContent = `${name} · Sotaque ${ACCENT_NAMES[accent]}`;
      if (playerQuote) playerQuote.textContent = QUOTES[persona]?.[accent] || QUOTES.clara.sp;
    }
  }

  function setPlayBtnState(playing) {
    playIcon?.querySelector("use")?.setAttribute("href", playing ? "#i-pause" : "#i-play");
    if (playText) playText.textContent = playing ? "Pausar" : "Ouvir amostra";
  }

  function playTrack(path, cueKey) {
    if (!audioEl) return;
    activeCue = cueKey || null;
    updateVoiceUi();
    ensureAudioGraph();
    if (audioCtx?.state === "suspended") audioCtx.resume().catch(() => {});
    audioEl.src = path;
    audioEl.currentTime = 0;
    audioEl.play().then(() => {
      setPlayBtnState(true);
      cancelAnimationFrame(vizRaf);
      renderLoop();
    }).catch(() => setPlayBtnState(false));
  }

  audioEl?.addEventListener("timeupdate", () => {
    if (playerTime) playerTime.textContent = `${fmtTime(audioEl.currentTime)} / ${fmtTime(audioEl.duration)}`;
  });
  audioEl?.addEventListener("ended", () => { setPlayBtnState(false); drawBars(null); });
  audioEl?.addEventListener("pause", () => setPlayBtnState(false));

  resizeCanvas();
  drawBars(null);
  window.addEventListener("resize", () => { resizeCanvas(); drawBars(null); });

  document.querySelectorAll(".persona-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".persona-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      persona = btn.dataset.persona;
      activeCue = null;
      updateVoiceUi();
    });
  });

  document.querySelectorAll(".accent-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".accent-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      accent = btn.dataset.accent;
      playTrack(`audio/${persona}/accent_${accent}.m4a`, null);
    });
  });

  playBtn?.addEventListener("click", () => {
    if (!audioEl) return;
    if (!audioEl.paused && audioEl.src) {
      audioEl.pause();
    } else if (activeCue === "hot_start") {
      playTrack("audio/clara/cue_hot_start.m4a", "hot_start");
    } else if (activeCue === "praise") {
      playTrack("audio/clara/cue_patience_praise.m4a", "praise");
    } else {
      playTrack(`audio/${persona}/accent_${accent}.m4a`, null);
    }
  });

  document.getElementById("playHotStartBtn")?.addEventListener("click", () => playTrack("audio/clara/cue_hot_start.m4a", "hot_start"));
  document.getElementById("playPraiseBtn")?.addEventListener("click", () => playTrack("audio/clara/cue_patience_praise.m4a", "praise"));

  // 9. Pricing Switch
  const proPrice = document.getElementById("proPrice");
  const proSub = document.getElementById("proSub");
  document.querySelectorAll(".billing-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".billing-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      if (btn.dataset.plan === "annual") {
        if (proPrice) proPrice.innerHTML = 'R$ 12,49<small>/mês</small>';
        if (proSub) proSub.textContent = "Cobrado R$ 149,90/ano · Cancele quando quiser na Google Play.";
      } else {
        if (proPrice) proPrice.innerHTML = 'R$ 19,90<small>/mês</small>';
        if (proSub) proSub.textContent = "Sem fidelidade · Cancele quando quiser na Google Play.";
      }
    });
  });

  // 10. Auto-resolve latest direct APK download URL
  const apkLinks = document.querySelectorAll("[data-apk-download]");
  if (apkLinks.length && typeof fetch === "function") {
    fetch("https://api.github.com/repos/tigaasfonseca/ralmo-releases/releases/latest", {
      headers: { Accept: "application/vnd.github+json" }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((release) => {
        if (!release || !Array.isArray(release.assets)) return;
        const asset = release.assets.find(
          (a) =>
            a &&
            typeof a.name === "string" &&
            /^ralmo-mobile-.*\.apk$/i.test(a.name) &&
            typeof a.browser_download_url === "string" &&
            a.browser_download_url.startsWith("https://github.com/tigaasfonseca/ralmo-releases/releases/download/")
        );
        if (!asset) return;
        const label = release.tag_name
          ? `Download direto do APK Android (${release.tag_name})`
          : "Download direto do APK Android";
        apkLinks.forEach((link) => {
          link.setAttribute("href", asset.browser_download_url);
          link.setAttribute("title", label);
        });
      })
      .catch(() => {
        // Silent fallback: static APK link remains active.
      });
  }

  // 11. Google Play Closed-Testing Waitlist Modal (public.beta_waitlist)
  const wlModal = document.getElementById("waitlistModal");
  const wlForm = document.getElementById("waitlistForm");
  const wlAlert = document.getElementById("waitlistAlert");
  const wlSubmitBtn = document.getElementById("waitlistSubmitBtn");

  const openWaitlist = () => {
    if (wlAlert) {
      wlAlert.hidden = true;
      wlAlert.textContent = "";
      wlAlert.className = "auth-alert";
    }
    wlModal?.classList.add("open");
    setTimeout(() => document.getElementById("wlName")?.focus(), 80);
  };
  const closeWaitlist = () => wlModal?.classList.remove("open");

  document.querySelectorAll("[data-open-waitlist]").forEach((btn) => {
    btn.addEventListener("click", openWaitlist);
  });
  document.getElementById("closeWaitlistBtn")?.addEventListener("click", closeWaitlist);
  wlModal?.addEventListener("click", (e) => {
    if (e.target === wlModal) closeWaitlist();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && wlModal?.classList.contains("open")) closeWaitlist();
  });

  wlForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!wlAlert || !wlSubmitBtn) return;
    wlAlert.hidden = true;
    const fullName = (document.getElementById("wlName")?.value || "").trim();
    const gmail = (document.getElementById("wlGmail")?.value || "").trim().toLowerCase();
    const runnerLevel = document.getElementById("wlLevel")?.value || "BEGINNER";
    const mainSport = document.getElementById("wlSport")?.value || null;
    const watchModel = (document.getElementById("wlWatch")?.value || "").trim() || null;

    if (fullName.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(gmail)) {
      wlAlert.className = "auth-alert is-error";
      wlAlert.textContent = "Informe seu nome completo e um e-mail válido.";
      wlAlert.hidden = false;
      return;
    }

    wlSubmitBtn.disabled = true;
    wlSubmitBtn.textContent = "Enviando...";
    try {
      const resp = await fetch("https://deokorcpgmqhewqlraiu.supabase.co/rest/v1/beta_waitlist", {
        method: "POST",
        headers: {
          apikey: "sb_publishable_NYEpc9sZaIXRX14_tidgew_wML8sw9e",
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          full_name: fullName,
          gmail,
          runner_level: runnerLevel,
          watch_model: watchModel,
          main_sport: mainSport
        })
      });
      if (resp.status === 201 || resp.status === 200 || resp.status === 204) {
        wlAlert.className = "auth-alert is-success";
        wlAlert.textContent = "Você está na lista do teste fechado. O convite chega no seu Gmail.";
        wlAlert.hidden = false;
        wlForm.reset();
      } else if (resp.status === 409) {
        wlAlert.className = "auth-alert is-success";
        wlAlert.textContent = "Você está na lista do teste fechado. O convite chega no seu Gmail.";
        wlAlert.hidden = false;
        wlForm.reset();
      } else {
        throw new Error("Não foi possível salvar agora. Tente novamente em instantes.");
      }
    } catch (err) {
      wlAlert.className = "auth-alert is-error";
      wlAlert.textContent = err.message || "Falha de conexão. Tente novamente.";
      wlAlert.hidden = false;
    } finally {
      wlSubmitBtn.disabled = false;
      wlSubmitBtn.textContent = "Entrar na lista";
    }
  });
  // 12. Preserve signed-in visual state on landing page header & mobile drawer
  const activeSession = window.RalmoAuth?.getSession?.();
  if (activeSession?.user) {
    document.querySelectorAll(".nav-entrar").forEach((el) => {
      el.hidden = true;
    });
    const meta = activeSession.user.user_metadata || {};
    const rawName = String(meta.full_name || meta.display_name || "").trim();
    const firstName = rawName ? rawName.split(/\s+/)[0] : "";
    const panelLabel = firstName ? `Painel · ${firstName}` : "Meu Painel";
    document.querySelectorAll('.nav-actions a[href="dashboard.html"]').forEach((cta) => {
      cta.textContent = panelLabel;
    });
    document.querySelectorAll('#mobileDrawer a[href="entrar.html"]').forEach((link) => {
      link.setAttribute("href", "dashboard.html");
      link.textContent = "Meu Painel";
    });
  }
})();
