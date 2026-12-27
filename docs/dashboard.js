// Ralmo Web Dashboard (Strava-level) — MapLibre GL JS + Supabase Auth/REST
(function () {
  const SUPABASE_URL = "https://deokorcpgmqhewqlraiu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_NYEpc9sZaIXRX14_tidgew_wML8sw9e";

  const STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";
  const STYLE_LIGHT = "https://tiles.openfreemap.org/styles/positron";

  const ZONE_COLORS = {
    1: "#64b5f6",
    2: "#2ee58b",
    3: "#ffd54f",
    4: "#ff8a3d",
    5: "#ff453a"
  };

  // Corridas ricas de demonstração (coordenadas reais do Brasil!)
  const DEMO_RUNS = [
    {
      id: "demo_ibi",
      athlete: "Tiago Fonseca",
      initials: "TF",
      title: "Rodagem Matinal · Parque Ibirapuera",
      dateLabel: "Hoje · 06:18 · Galaxy Watch7",
      distanceKm: 10.24,
      pace: "5:02/km",
      gap: "4:58/km",
      avgHr: 146,
      elev: "+64 m",
      grade: "Disciplina de Ouro · 93% no alvo",
      gradeColor: "#2ee58b",
      verdict: "Paciência impecável na Z2! Você segurou a largada e fechou os últimos 2 km mais rápido com batimento estável.",
      splits: [
        ["Km 1", "5:18/km", "Plano 5:14", "136 bpm"],
        ["Km 2", "5:09/km", "Plano 5:05", "141 bpm"],
        ["Km 3", "5:05/km", "Plano 5:01", "144 bpm"],
        ["Km 5", "4:58/km", "Plano 4:52", "148 bpm"],
        ["Km 8", "4:52/km", "Plano 4:49", "152 bpm"],
        ["Km 10", "4:44/km", "Plano 4:41", "156 bpm"]
      ],
      coords: [
        [-46.6576, -23.5874, 1], [-46.6542, -23.5892, 1], [-46.6512, -23.5912, 2],
        [-46.6501, -23.5880, 2], [-46.6524, -23.5844, 2], [-46.6562, -23.5825, 2],
        [-46.6606, -23.5831, 3], [-46.6632, -23.5861, 3], [-46.6621, -23.5896, 2],
        [-46.6584, -23.5904, 3], [-46.6556, -23.5888, 4], [-46.6576, -23.5874, 2]
      ]
    },
    {
      id: "demo_lagoa",
      athlete: "Tiago Fonseca",
      initials: "TF",
      title: "Longão Progressivo · Lagoa Rodrigo de Freitas",
      dateLabel: "Domingo · 06:45 · S24 GPS + Cinta BLE",
      distanceKm: 14.1,
      pace: "5:14/km",
      gap: "5:12/km",
      avgHr: 151,
      elev: "+38 m",
      grade: "Bom Controle · 84% no alvo",
      gradeColor: "#ffd54f",
      verdict: "Excelente constância ao redor da Lagoa! Nos últimos 3 km você encaixou o ritmo de meia maratona sem quebrar.",
      splits: [
        ["Km 1", "5:30/km", "Plano 5:29", "134 bpm"],
        ["Km 4", "5:20/km", "Plano 5:18", "145 bpm"],
        ["Km 8", "5:12/km", "Plano 5:11", "152 bpm"],
        ["Km 12", "4:58/km", "Plano 4:57", "160 bpm"],
        ["Km 14", "4:49/km", "Plano 4:48", "165 bpm"]
      ],
      coords: [
        [-43.2082, -22.9768, 1], [-43.2044, -22.9748, 2], [-43.2016, -22.9708, 2],
        [-43.2028, -22.9658, 2], [-43.2066, -22.9628, 2], [-43.2116, -22.9632, 3],
        [-43.2164, -22.9668, 3], [-43.2188, -22.9718, 3], [-43.2162, -22.9764, 4],
        [-43.2116, -22.9782, 4], [-43.2082, -22.9768, 2]
      ]
    },
    {
      id: "demo_barigui",
      athlete: "Tiago Fonseca",
      initials: "TF",
      title: "Tempo Run · Parque Barigui",
      dateLabel: "Quarta · 18:40 · Galaxy Watch7",
      distanceKm: 8.0,
      pace: "4:36/km",
      gap: "4:30/km",
      avgHr: 162,
      elev: "+72 m",
      grade: "Proteção Inteligente",
      gradeColor: "#ff8a3d",
      verdict: "No km 5 o coração subiu forte na ladeira — o guardião sugeriu tirar o pé e você fechou inteiro até o fim.",
      splits: [
        ["Km 1", "5:05/km", "Plano 4:59", "142 bpm"],
        ["Km 3", "4:29/km", "Plano 4:24", "164 bpm"],
        ["Km 5", "4:24/km", "Plano 4:16", "174 bpm"],
        ["Km 7", "4:31/km", "Plano 4:28", "167 bpm"],
        ["Km 8", "4:48/km", "Plano 4:46", "155 bpm"]
      ],
      coords: [
        [-49.3088, -25.4248, 1], [-49.3065, -25.4272, 2], [-49.3052, -25.4304, 3],
        [-49.3068, -25.4332, 4], [-49.3102, -25.4326, 5], [-49.3126, -25.4292, 4],
        [-49.3121, -25.4258, 3], [-49.3088, -25.4248, 2]
      ]
    }
  ];

  const maps = [];
  const root = document.documentElement;
  const themeToggle = document.getElementById("themeToggle");
  const feedContainer = document.getElementById("feedContainer");
  const authModal = document.getElementById("authModal");
  const authActionBtn = document.getElementById("authActionBtn");
  const bannerLoginBtn = document.getElementById("bannerLoginBtn");
  const switchDemoBtn = document.getElementById("switchDemoBtn");
  const modeBadge = document.getElementById("modeBadge");
  const modeDesc = document.getElementById("modeDesc");

  // Tema claro/escuro sincronizado com MapLibre
  const savedTheme = localStorage.getItem("ralmo_web_theme");
  let isLight = savedTheme === "light";
  if (isLight) {
    root.setAttribute("data-theme", "light");
    if (themeToggle) themeToggle.textContent = "🌙";
  }

  themeToggle?.addEventListener("click", () => {
    isLight = !isLight;
    if (isLight) {
      root.setAttribute("data-theme", "light");
      localStorage.setItem("ralmo_web_theme", "light");
      themeToggle.textContent = "🌙";
    } else {
      root.removeAttribute("data-theme");
      localStorage.setItem("ralmo_web_theme", "dark");
      themeToggle.textContent = "☀";
    }
    const targetStyle = isLight ? STYLE_LIGHT : STYLE_DARK;
    maps.forEach(({ map, run }) => {
      map.setStyle(targetStyle);
      map.once("style.load", () => addRouteLayers(map, run));
    });
  });

  function buildGeoJson(coords) {
    const features = [];
    let color = ZONE_COLORS[coords[0][2]] || "#ff5a36";
    let seg = [[coords[0][0], coords[0][1]]];
    for (let i = 1; i < coords.length; i++) {
      const c = coords[i];
      const nextColor = ZONE_COLORS[c[2]] || "#ff5a36";
      seg.push([c[0], c[1]]);
      if (nextColor !== color && seg.length >= 2) {
        features.push({
          type: "Feature",
          properties: { color },
          geometry: { type: "LineString", coordinates: seg }
        });
        color = nextColor;
        seg = [[c[0], c[1]]];
      }
    }
    if (seg.length >= 2) {
      features.push({
        type: "Feature",
        properties: { color },
        geometry: { type: "LineString", coordinates: seg }
      });
    }
    return { type: "FeatureCollection", features };
  }

  function addRouteLayers(map, run) {
    if (!run.coords || run.coords.length < 2) return;
    if (!map.getSource("route")) {
      map.addSource("route", { type: "geojson", data: buildGeoJson(run.coords) });
    }
    if (!map.getLayer("route-halo")) {
      map.addLayer({
        id: "route-halo",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": isLight ? "#ffffff" : "#0b0d12",
          "line-width": 8.5,
          "line-opacity": 0.55
        }
      });
    }
    if (!map.getLayer("route-line")) {
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": ["coalesce", ["get", "color"], "#ff5a36"],
          "line-width": 4.8
        }
      });
    }
    const first = run.coords[0];
    const last = run.coords[run.coords.length - 1];
    if (!map.getSource("endpoints")) {
      map.addSource("endpoints", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [
            { type: "Feature", properties: { color: "#2ee58b" }, geometry: { type: "Point", coordinates: [first[0], first[1]] } },
            { type: "Feature", properties: { color: "#ff5a36" }, geometry: { type: "Point", coordinates: [last[0], last[1]] } }
          ]
        }
      });
      map.addLayer({
        id: "endpoints-circle",
        type: "circle",
        source: "endpoints",
        paint: {
          "circle-radius": 6,
          "circle-color": ["get", "color"],
          "circle-stroke-width": 2,
          "circle-stroke-color": "#ffffff"
        }
      });
    }
    const bounds = run.coords.reduce(
      (b, c) => b.extend([c[0], c[1]]),
      new maplibregl.LngLatBounds([first[0], first[1]], [first[0], first[1]])
    );
    map.fitBounds(bounds, { padding: 38, duration: 0 });
  }

  function renderFeed(runs) {
    maps.forEach((m) => m.map.remove());
    maps.length = 0;

    if (!runs.length) {
      feedContainer.innerHTML = `
        <div class="dash-card" style="text-align:center;padding:42px 24px;">
          <h3 style="font-family:var(--font-display);font-size:1.25rem;margin-bottom:8px;">Nenhuma corrida sincronizada ainda</h3>
          <p style="color:var(--text-soft);font-size:0.92rem;margin-bottom:16px;">Abra o Ralmo no celular → <strong>Perfil → Sincronizar agora</strong> para enviar suas corridas reais para a nuvem!</p>
          <button class="btn btn-primary btn-sm" id="emptyDemoBtn" type="button">Ver demonstração com mapas reais</button>
        </div>
      `;
      document.getElementById("emptyDemoBtn")?.addEventListener("click", () => renderFeed(DEMO_RUNS));
      return;
    }

    feedContainer.innerHTML = runs
      .map(
        (run) => `
      <article class="activity-card">
        <div class="activity-head">
          <div class="activity-meta">
            <div class="activity-avatar">${run.initials}</div>
            <div>
              <strong style="font-size:0.95rem;">${run.athlete}</strong>
              <div style="font-size:0.78rem;color:var(--muted);">${run.dateLabel}</div>
            </div>
          </div>
          <span style="padding:4px 10px;border-radius:999px;font-size:0.74rem;font-weight:700;background:${run.gradeColor}22;color:${run.gradeColor};border:1px solid ${run.gradeColor}55;">
            ${run.grade}
          </span>
        </div>

        <h2 class="activity-title">${run.title}</h2>

        <div class="activity-metrics">
          <div class="act-metric"><span>Distância</span><strong>${run.distanceKm.toFixed(2).replace(".", ",")} km</strong></div>
          <div class="act-metric"><span>Ritmo</span><strong>${run.pace}</strong></div>
          <div class="act-metric"><span>Ritmo Plano</span><strong>${run.gap}</strong></div>
          <div class="act-metric"><span>FC Média</span><strong style="color:var(--coral)">${run.avgHr ? run.avgHr + " bpm" : "--"}</strong></div>
        </div>

        ${run.coords && run.coords.length >= 2 ? `<div class="activity-map" id="map_${run.id}"></div>` : ""}

        <div class="activity-foot">
          <div class="zone-legend">
            <span class="zone-dot"><i style="background:#64b5f6"></i>Z1</span>
            <span class="zone-dot"><i style="background:#2ee58b"></i>Z2</span>
            <span class="zone-dot"><i style="background:#ffd54f"></i>Z3</span>
            <span class="zone-dot"><i style="background:#ff8a3d"></i>Z4</span>
            <span class="zone-dot"><i style="background:#ff453a"></i>Z5</span>
          </div>
          ${run.splits?.length ? `<button class="btn btn-ghost btn-sm toggle-splits" data-id="${run.id}" type="button">Ver parciais</button>` : `<span style="color:var(--muted)">Subida ${run.elev}</span>`}
        </div>

        <div style="padding:10px 20px 14px;font-size:0.86rem;color:var(--text-soft);border-top:1px solid var(--border);">
          <strong style="color:var(--text);">Coach Ralmo:</strong> ${run.verdict}
        </div>

        ${
          run.splits?.length
            ? `<div class="splits-drawer" id="splits_${run.id}" style="display:none;">
                ${run.splits
                  .map(
                    (sp) => `<div class="split-row"><strong>${sp[0]}</strong><span>${sp[1]}</span><span style="color:var(--muted)">${sp[2]}</span><span style="text-align:right;color:var(--coral)">${sp[3]}</span></div>`
                  )
                  .join("")}
              </div>`
            : ""
        }
      </article>`
      )
      .join("");

    // Liga botões de parciais
    document.querySelectorAll(".toggle-splits").forEach((btn) => {
      btn.addEventListener("click", () => {
        const drawer = document.getElementById(`splits_${btn.dataset.id}`);
        if (!drawer) return;
        const open = drawer.style.display === "block";
        drawer.style.display = open ? "none" : "block";
        btn.textContent = open ? "Ver parciais" : "Ocultar parciais";
      });
    });

    // Inicializa MapLibre GL JS para cada corrida com GPS
    if (typeof maplibregl !== "undefined") {
      runs.forEach((run) => {
        if (!run.coords || run.coords.length < 2) return;
        const el = document.getElementById(`map_${run.id}`);
        if (!el) return;
        try {
          const map = new maplibregl.Map({
            container: el,
            style: isLight ? STYLE_LIGHT : STYLE_DARK,
            center: [run.coords[0][0], run.coords[0][1]],
            zoom: 13,
            attributionControl: false
          });
          map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
          map.on("load", () => addRouteLayers(map, run));
          maps.push({ map, run });
        } catch {
          el.innerHTML = `<div style="display:grid;place-items:center;height:100%;color:#9ba6bc;font-size:0.85rem;">Mapa interativo indisponível neste navegador.</div>`;
        }
      });
    }
  }

  // Modal de login Supabase real
  const openModal = () => authModal?.classList.add("open");
  const closeModal = () => authModal?.classList.remove("open");
  authActionBtn?.addEventListener("click", () => {
    if (authActionBtn.dataset.logged === "true") {
      localStorage.removeItem("ralmo_sb_session");
      location.reload();
    } else {
      openModal();
    }
  });
  bannerLoginBtn?.addEventListener("click", openModal);
  document.getElementById("closeModalBtn")?.addEventListener("click", closeModal);
  switchDemoBtn?.addEventListener("click", () => renderFeed(DEMO_RUNS));

  function formatPaceFromSec(sec) {
    if (!sec) return "--:--/km";
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60).toString().padStart(2, "0");
    return `${m}:${s}/km`;
  }

  async function loadRealSupabaseData(session) {
    const headers = {
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${session.access_token}`
    };
    const [profRes, runsRes] = await Promise.all([
      fetch(`${SUPABASE_URL}/rest/v1/athlete_profiles?user_id=eq.${session.user.id}&limit=1`, { headers }),
      fetch(`${SUPABASE_URL}/rest/v1/run_sessions?user_id=eq.${session.user.id}&order=started_at_ms.desc&limit=20`, { headers })
    ]);
    if (!profRes.ok || !runsRes.ok) throw new Error("Sessão expirada. Entre novamente.");
    const profiles = await profRes.json();
    const rawRuns = await runsRes.json();

    const prof = profiles[0];
    const displayName = prof?.display_name || session.user.email.split("@")[0];
    const initials = displayName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "AL";

    document.getElementById("athleteName").textContent = displayName;
    document.getElementById("athleteAvatar").textContent = initials;
    document.getElementById("athleteMeta").textContent = `${session.user.email} · Conectado na nuvem`;
    if (prof?.vdot) document.getElementById("statVdot").textContent = Number(prof.vdot).toFixed(1);
    document.getElementById("statRuns").textContent = String(rawRuns.length);

    modeBadge.textContent = "Conectado · Dados Reais da sua Conta";
    modeBadge.style.color = "var(--green)";
    modeDesc.textContent = `Sincronizado com Supabase São Paulo (sa-east-1) · ${rawRuns.length} corrida(s) encontrada(s).`;
    bannerLoginBtn.style.display = "none";
    switchDemoBtn.style.display = "inline-flex";
    authActionBtn.textContent = "Sair";
    authActionBtn.dataset.logged = "true";

    const mappedRuns = rawRuns.map((r) => ({
      id: r.id,
      athlete: displayName,
      initials,
      title: r.title || "Corrida Ralmo",
      dateLabel: new Date(r.started_at_ms).toLocaleDateString("pt-BR") + " · " + (r.source || "GPS"),
      distanceKm: (r.distance_meters || 0) / 1000,
      pace: formatPaceFromSec(r.avg_pace_sec_per_km),
      gap: formatPaceFromSec(r.avg_pace_sec_per_km),
      avgHr: r.avg_heart_rate_bpm,
      elev: `+${Math.round(r.elevation_gain_meters || 0)} m`,
      grade: r.guardian_grade_pt || (r.zone_compliance_percent != null ? `${r.zone_compliance_percent}% no alvo` : "Sincronizada"),
      gradeColor: "#2ee58b",
      verdict: r.guardian_verdict_pt || "Corrida restaurada da nuvem do Ralmo.",
      splits: [],
      coords: []
    }));
    renderFeed(mappedRuns);
  }

  document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("loginError");
    const submitBtn = document.getElementById("loginSubmitBtn");
    errEl.style.display = "none";
    submitBtn.disabled = true;
    submitBtn.textContent = "Conectando...";

    try {
      const email = document.getElementById("loginEmail").value.trim();
      const password = document.getElementById("loginPassword").value;
      const resp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ email, password })
      });
      const data = await resp.json();
      if (!resp.ok || !data.access_token) {
        throw new Error(data.msg || data.error_description || "E-mail ou senha inválidos.");
      }
      localStorage.setItem("ralmo_sb_session", JSON.stringify(data));
      closeModal();
      await loadRealSupabaseData(data);
    } catch (err) {
      errEl.textContent = err.message || "Falha ao conectar.";
      errEl.style.display = "block";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Entrar e carregar corridas";
    }
  });

  // Boot inicial: tenta restaurar sessão Supabase ou exibe Demo completo
  const cached = localStorage.getItem("ralmo_sb_session");
  if (cached) {
    try {
      loadRealSupabaseData(JSON.parse(cached)).catch(() => {
        localStorage.removeItem("ralmo_sb_session");
        renderFeed(DEMO_RUNS);
      });
    } catch {
      renderFeed(DEMO_RUNS);
    }
  } else {
    renderFeed(DEMO_RUNS);
  }
})();
