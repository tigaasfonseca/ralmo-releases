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
