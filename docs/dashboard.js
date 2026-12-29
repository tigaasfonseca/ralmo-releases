// Ralmo Web Dashboard (Strava Pro / Whoop Web) — MapLibre Lazy-Init + SVG Charts + Supabase Auth/REST
(function () {
  const SUPABASE_URL = "https://deokorcpgmqhewqlraiu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_NYEpc9sZaIXRX14_tidgew_wML8sw9e";
  const STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";
  const STYLE_LIGHT = "https://tiles.openfreemap.org/styles/positron";

  const ZONE_COLORS = { 1: "#5cb6ff", 2: "#1ee884", 3: "#f5c84c", 4: "#ff8533", 5: "#ff4136" };

  const SPORT_META = {
    ROAD_RUN: { label: "Corrida", cls: "is-run", mode: "pace" },
    TRAIL_RUN: { label: "Trilha", cls: "is-run", mode: "pace" },
    TREADMILL_RUN: { label: "Esteira", cls: "is-run", mode: "pace" },
    WALKING: { label: "Caminhada", cls: "is-other", mode: "pace" },
    CYCLING_OUTDOOR: { label: "Ciclismo", cls: "is-bike", mode: "speed" },
    CYCLING_INDOOR: { label: "Spinning", cls: "is-bike", mode: "speed" },
    SWIM_POOL: { label: "Piscina", cls: "is-swim", mode: "swim" },
    SWIM_OPEN_WATER: { label: "Águas Abertas", cls: "is-swim", mode: "swim" },
    STRENGTH: { label: "Força", cls: "is-strength", mode: "hr" },
    HIIT_HYROX: { label: "HIIT / Hyrox", cls: "is-strength", mode: "hr" },
    MOBILITY_YOGA: { label: "Mobilidade", cls: "is-strength", mode: "hr" },
    COURT_SPORT: { label: "Quadra", cls: "is-other", mode: "hr" },
    TRIATHLON: { label: "Triathlon", cls: "is-other", mode: "speed" }
  };
  const sportMetaOf = (code) => SPORT_META[String(code || "ROAD_RUN").toUpperCase()] || SPORT_META.ROAD_RUN;
  const formatSpeedKmh = (distM, movingMs, paceSec) => {
    const ms = Number(movingMs) > 0 && Number(distM) > 0 ? Number(distM) / (Number(movingMs) / 1000) : paceSec > 0 ? 1000 / Number(paceSec) : 0;
    return ms > 0 ? `${(ms * 3.6).toFixed(1).replace(".", ",")} km/h` : "-- km/h";
  };

  const escapeHtml = (str) =>
    String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function isSafeAvatarUrl(url) {
    if (!url || typeof url !== "string") return false;
    try {
      const u = new URL(url);
      if (u.protocol !== "https:") return false;
      const allowedHosts = new Set([
        "deokorcpgmqhewqlraiu.supabase.co",
        "lh3.googleusercontent.com",
        "platform-lookaside.fbsbx.com",
        "graph.facebook.com"
      ]);
      if (!allowedHosts.has(u.hostname)) return false;
      if (
        u.hostname === "deokorcpgmqhewqlraiu.supabase.co" &&
        !u.pathname.startsWith("/storage/v1/object/public/avatars/")
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  const DEMO_WEEKS = [
    { label: "S-7", km: 18.4, runs: 3 },
    { label: "S-6", km: 22.0, runs: 3 },
    { label: "S-5", km: 26.5, runs: 4 },
    { label: "S-4", km: 19.2, runs: 3 },
    { label: "S-3", km: 30.8, runs: 4 },
    { label: "S-2", km: 34.1, runs: 4 },
    { label: "S-1", km: 28.3, runs: 3 },
    { label: "Atual", km: 32.3, runs: 3 }
  ];

  const DEMO_RUNS = [
    {
      id: "demo_ibi",
      category: "z2",
      startedAtMs: Date.now() - 8 * 3600_000,
      athlete: "Atleta Demo",
      initials: "AD",
      title: "Rodagem Matinal · Parque Ibirapuera",
      dateLabel: "HOJE · 06:18 · WEAR OS",
      distanceKm: 10.24,
      paceSec: 302,
      pace: "05:02/km",
      gap: "04:58/km",
      avgHr: 146,
      elev: "+64 m",
      grade: "Disciplina de Ouro · 93%",
      gradeCls: "grade-ok",
      coachCls: "",
      verdict: "Paciência impecável na Z2! Você segurou a largada e fechou os últimos 2 km mais rápido com batimento estável.",
      zoneDist: [12, 62, 18, 8, 0],
      splits: [
        { km: "Km 1", pace: "05:18", sec: 318, gap: "05:14", hr: 136 },
        { km: "Km 2", pace: "05:09", sec: 309, gap: "05:05", hr: 141 },
        { km: "Km 4", pace: "05:03", sec: 303, gap: "04:59", hr: 145 },
        { km: "Km 6", pace: "04:57", sec: 297, gap: "04:53", hr: 149 },
        { km: "Km 8", pace: "04:51", sec: 291, gap: "04:48", hr: 152 },
        { km: "Km 10", pace: "04:44", sec: 284, gap: "04:41", hr: 156 }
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
      category: "long",
      startedAtMs: Date.now() - 2 * 86400_000,
      athlete: "Atleta Demo",
      initials: "AD",
      title: "Longão Progressivo · Lagoa Rodrigo de Freitas",
      dateLabel: "DOMINGO · 06:45 · S24 GPS + CINTA BLE",
      distanceKm: 14.1,
      paceSec: 314,
      pace: "05:14/km",
      gap: "05:12/km",
      avgHr: 151,
      elev: "+38 m",
      grade: "Bom Controle · 84%",
      gradeCls: "grade-warn",
      coachCls: "warn",
      verdict: "Excelente constância ao redor da Lagoa. Nos últimos 3 km você encaixou o ritmo de meia maratona sem quebrar.",
      zoneDist: [8, 52, 28, 12, 0],
      splits: [
        { km: "Km 1", pace: "05:30", sec: 330, gap: "05:29", hr: 134 },
        { km: "Km 4", pace: "05:20", sec: 320, gap: "05:18", hr: 145 },
        { km: "Km 8", pace: "05:12", sec: 312, gap: "05:11", hr: 152 },
        { km: "Km 12", pace: "04:58", sec: 298, gap: "04:57", hr: 160 },
        { km: "Km 14", pace: "04:49", sec: 289, gap: "04:48", hr: 165 }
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
      category: "tempo",
      startedAtMs: Date.now() - 4 * 86400_000,
      athlete: "Atleta Demo",
      initials: "AD",
      title: "Tempo Run · Parque Barigui",
      dateLabel: "QUARTA · 18:40 · GARMIN · HEALTH CONNECT",
      distanceKm: 8.0,
      paceSec: 276,
      pace: "04:36/km",
      gap: "04:30/km",
      avgHr: 162,
      elev: "+72 m",
      grade: "Proteção Inteligente",
      gradeCls: "grade-protect",
      coachCls: "protect",
      verdict: "No km 5 o coração subiu forte na subida — o guardião sugeriu aliviar por 60s e você fechou inteiro até o fim.",
      zoneDist: [5, 22, 32, 29, 12],
      splits: [
        { km: "Km 1", pace: "05:05", sec: 305, gap: "04:59", hr: 142 },
        { km: "Km 3", pace: "04:29", sec: 269, gap: "04:24", hr: 164 },
        { km: "Km 5", pace: "04:24", sec: 264, gap: "04:16", hr: 174 },
        { km: "Km 7", pace: "04:31", sec: 271, gap: "04:28", hr: 167 },
        { km: "Km 8", pace: "04:48", sec: 288, gap: "04:46", hr: 155 }
      ],
      coords: [
        [-49.3088, -25.4248, 1], [-49.3065, -25.4272, 2], [-49.3052, -25.4304, 3],
        [-49.3068, -25.4332, 4], [-49.3102, -25.4326, 5], [-49.3126, -25.4292, 4],
        [-49.3121, -25.4258, 3], [-49.3088, -25.4248, 2]
      ]
    }
  ];

  let allRuns = DEMO_RUNS;
  let activeFilter = "all";
  let searchQuery = "";
  let sortMode = "recent";
  const activeMaps = new Map();
  let mapObserver = null;

  // Theme (managed by site/theme.js with cross-tab sync)
  let isLight = window.RalmoTheme ? window.RalmoTheme.isLight() : localStorage.getItem("ralmo_web_theme") === "light";
  let themeSwapSeq = 0;
  window.addEventListener("ralmo:themechange", (e) => {
    isLight = Boolean(e.detail?.isLight);
    const seq = ++themeSwapSeq;
    const targetStyle = isLight ? STYLE_LIGHT : STYLE_DARK;
    activeMaps.forEach(({ map, run }) => {
      map.setStyle(targetStyle);
      map.once("style.load", () => {
        if (seq !== themeSwapSeq) return;
        addRouteLayers(map, run);
      });
    });
  });

  // Mobile drawer
  const menuBtn = document.getElementById("mobileMenuBtn");
  const drawer = document.getElementById("mobileDrawer");
  menuBtn?.addEventListener("click", () => {
    const open = drawer.classList.toggle("open");
    menuBtn.querySelector("use")?.setAttribute("href", open ? "#i-x" : "#i-menu");
  });

  // Initial static progress widths (no inline style in HTML!)
  const setBar = (id, pct) => {
    const el = document.getElementById(id);
    if (el) el.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  };
  setBar("weekKmBar", 81);
  setBar("ch50Bar", 100);
  setBar("chDiscBar", 75);
  setBar("chElevBar", 80);

  // Interactive 8-Week SVG Chart with Goal Line & Tooltip
  function renderVolumeChart(weeks, goalKm = 40) {
    const svg = document.getElementById("volumeSvg");
    const tooltip = document.getElementById("volTooltip");
    if (!svg) return;
    const maxVal = Math.max(goalKm * 1.15, ...weeks.map((w) => w.km), 10);
    const plotH = 104;
    const baseY = 114;
    const goalY = baseY - (goalKm / maxVal) * plotH;

    let markup = `
      <line x1="0" y1="${baseY}" x2="280" y2="${baseY}" stroke="var(--line-strong)" stroke-width="1"/>
      <line x1="0" y1="${goalY.toFixed(1)}" x2="280" y2="${goalY.toFixed(1)}" stroke="var(--coral)" stroke-width="1" stroke-dasharray="4 4" opacity="0.65"/>
      <text x="278" y="${(goalY - 4).toFixed(1)}" text-anchor="end" font-family="JetBrains Mono" font-size="8.5" fill="var(--coral)">META ${goalKm}KM</text>
    `;
    const slotW = 280 / weeks.length;
    weeks.forEach((w, i) => {
      const barW = slotW - 10;
      const barH = Math.max(4, (w.km / maxVal) * plotH);
      const x = i * slotW + 5;
      const y = baseY - barH;
      const isLast = i === weeks.length - 1;
      markup += `
        <rect class="vol-bar" tabindex="0" data-label="${escapeHtml(w.label)}" data-km="${w.km.toFixed(1)}" data-runs="${w.runs}"
          x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}"
          fill="${isLast ? "#ff4a26" : "var(--surface-2)"}" stroke="${isLast ? "#ff4a26" : "var(--line-strong)"}" stroke-width="1"/>
        <text x="${(x + barW / 2).toFixed(1)}" y="132" text-anchor="middle" font-family="JetBrains Mono" font-size="8.5" fill="var(--muted)">${escapeHtml(w.label)}</text>
      `;
    });
    svg.innerHTML = markup;

    svg.querySelectorAll(".vol-bar").forEach((bar) => {
      const show = () => {
        if (!tooltip) return;
        tooltip.textContent = `${bar.dataset.label}: ${bar.dataset.km.replace(".", ",")} km · ${bar.dataset.runs} treino(s)`;
        tooltip.classList.add("show");
      };
      const hide = () => tooltip?.classList.remove("show");
      bar.addEventListener("pointerenter", show);
      bar.addEventListener("focus", show);
      bar.addEventListener("pointerleave", hide);
      bar.addEventListener("blur", hide);
    });
  }
  renderVolumeChart(DEMO_WEEKS, 40);

  // Dual Pace + HR Mini-Chart SVG inside Splits Accordion
  function buildDualSplitChartSvg(splits, runId) {
    if (!splits.length) return "";
    const minSec = Math.min(...splits.map((s) => s.sec)) - 12;
    const maxSec = Math.max(...splits.map((s) => s.sec)) + 12;
    const minHr = Math.min(...splits.map((s) => s.hr)) - 8;
    const maxHr = Math.max(...splits.map((s) => s.hr)) + 8;
    const w = 480;
    const h = 104;
    const slotW = w / splits.length;

    const bars = splits
      .map((s, i) => {
        const norm = (maxSec - s.sec) / Math.max(1, maxSec - minSec);
        const bh = 24 + norm * 60;
        const x = i * slotW + 10;
        const bw = slotW - 20;
        const infoText = `${s.km} · Ritmo ${s.pace}/km · Plano ${s.gap} · ${s.hr} bpm`;
        return `<rect class="split-pt" data-run="${escapeHtml(runId)}" data-info="${escapeHtml(infoText)}"
          x="${x.toFixed(1)}" y="${(h - bh - 14).toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}"
          fill="rgba(255,74,38,0.28)" stroke="#ff4a26" stroke-width="1"/>
          <text x="${(x + bw / 2).toFixed(1)}" y="100" text-anchor="middle" font-family="JetBrains Mono" font-size="9" fill="var(--muted)">${escapeHtml(s.km)}</text>`;
      })
      .join("");

    const linePts = splits
      .map((s, i) => {
        const x = i * slotW + slotW / 2;
        const normHr = (s.hr - minHr) / Math.max(1, maxHr - minHr);
        const y = h - 18 - normHr * 66;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

    const dots = splits
      .map((s, i) => {
        const x = i * slotW + slotW / 2;
        const normHr = (s.hr - minHr) / Math.max(1, maxHr - minHr);
        const y = h - 18 - normHr * 66;
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="var(--volt)" stroke="var(--surface)" stroke-width="1.5"/>`;
      })
      .join("");

    return `<svg class="dual-chart-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${bars}<polyline points="${linePts}" fill="none" stroke="var(--volt)" stroke-width="2"/>${dots}</svg>`;
  }

  // MapLibre GeoJSON Builder
  function buildGeoJson(coords) {
    const features = [];
    let color = ZONE_COLORS[coords[0][2]] || "#ff4a26";
    let seg = [[coords[0][0], coords[0][1]]];
    for (let i = 1; i < coords.length; i++) {
      const c = coords[i];
      const nextColor = ZONE_COLORS[c[2]] || "#ff4a26";
      seg.push([c[0], c[1]]);
      if (nextColor !== color && seg.length >= 2) {
        features.push({ type: "Feature", properties: { color }, geometry: { type: "LineString", coordinates: seg } });
        color = nextColor;
        seg = [[c[0], c[1]]];
      }
    }
    if (seg.length >= 2) {
      features.push({ type: "Feature", properties: { color }, geometry: { type: "LineString", coordinates: seg } });
    }
    return { type: "FeatureCollection", features };
  }

  function fitRunBounds(map, coords) {
    const first = coords[0];
    const bounds = coords.reduce((b, c) => b.extend([c[0], c[1]]), new maplibregl.LngLatBounds([first[0], first[1]], [first[0], first[1]]));
    map.fitBounds(bounds, { padding: 38, duration: 0 });
  }

  function addRouteLayers(map, run) {
    if (!run.coords || run.coords.length < 2) return;
    if (!map.getSource("route")) map.addSource("route", { type: "geojson", data: buildGeoJson(run.coords) });
    if (!map.getLayer("route-halo")) {
      map.addLayer({
        id: "route-halo", type: "line", source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": isLight ? "rgba(10,12,16,0.34)" : "#06070a", "line-width": isLight ? 7.5 : 8.5, "line-opacity": isLight ? 0.65 : 0.55 }
      });
    }
    if (!map.getLayer("route-line")) {
      map.addLayer({
        id: "route-line", type: "line", source: "route",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ["coalesce", ["get", "color"], "#ff4a26"], "line-width": 4.8 }
      });
    }
    if (!map.getSource("endpoints")) {
      const f = run.coords[0];
      const l = run.coords[run.coords.length - 1];
      map.addSource("endpoints", {
        type: "geojson",
        data: {
          type: "FeatureCollection",
          features: [
            { type: "Feature", properties: { color: "#1ee884" }, geometry: { type: "Point", coordinates: [f[0], f[1]] } },
            { type: "Feature", properties: { color: "#ff4a26" }, geometry: { type: "Point", coordinates: [l[0], l[1]] } }
          ]
        }
      });
      map.addLayer({
        id: "endpoints-circle", type: "circle", source: "endpoints",
        paint: { "circle-radius": 5.8, "circle-color": ["get", "color"], "circle-stroke-width": 2, "circle-stroke-color": "#fff" }
      });
    }
    fitRunBounds(map, run.coords);
  }

  function initMapForRun(run) {
    if (typeof maplibregl === "undefined" || activeMaps.has(run.id) || !run.coords || run.coords.length < 2) return;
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
      activeMaps.set(run.id, { map, run });
    } catch {
      el.innerHTML = `<div class="cmd-sub" style="padding:20px">Mapa indisponível neste navegador.</div>`;
    }
  }

  function getFilteredRuns() {
    let list = allRuns.filter((r) => {
      if (activeFilter === "z2" && r.category !== "z2") return false;
      if (activeFilter === "tempo" && r.category !== "tempo") return false;
      if (activeFilter === "long" && r.distanceKm < 10) return false;
      if (searchQuery && !r.title.toLowerCase().includes(searchQuery)) return false;
      return true;
    });
    if (sortMode === "distance") list = [...list].sort((a, b) => b.distanceKm - a.distanceKm);
    else if (sortMode === "pace") list = [...list].sort((a, b) => (a.paceSec || 9999) - (b.paceSec || 9999));
    else list = [...list].sort((a, b) => (b.startedAtMs || 0) - (a.startedAtMs || 0));
    return list;
  }

  function renderFeed() {
    const feed = document.getElementById("feedContainer");
    const countEl = document.getElementById("feedCount");
    activeMaps.forEach(({ map }) => map.remove());
    activeMaps.clear();
    mapObserver?.disconnect();

    const runs = getFilteredRuns();
    const totalKm = runs.reduce((acc, r) => acc + r.distanceKm, 0);
    if (countEl) countEl.textContent = `${runs.length} atividade(s) · ${totalKm.toFixed(1).replace(".", ",")} km no filtro`;

    if (!runs.length) {
      feed.innerHTML = `
        <div class="dash-card">
          <h3>Nenhuma corrida encontrada</h3>
          <p class="cmd-sub">Ajuste os filtros ou sincronize suas corridas pelo celular (Perfil → Sincronizar agora).</p>
        </div>`;
      return;
    }

    feed.innerHTML = runs
      .map((run) => {
        const z = run.zoneDist || [0, 100, 0, 0, 0];
        const minSplit = run.splits?.length ? Math.min(...run.splits.map((s) => s.sec)) : 0;
        const maxSplit = run.splits?.length ? Math.max(...run.splits.map((s) => s.sec)) : 1;
        return `
      <article class="activity-card">
        <div class="activity-head">
          <div class="activity-meta">
            <div class="activity-avatar">${isSafeAvatarUrl(run.avatarUrl) ? `<img src="${escapeHtml(run.avatarUrl)}" alt="" />` : escapeHtml(run.initials)}</div>
            <div>
              <div class="activity-athlete">${escapeHtml(run.athlete)} <span class="sport-badge ${sportMetaOf(run.sportType).cls}">${escapeHtml(sportMetaOf(run.sportType).label)}</span></div>
              <div class="activity-date">${escapeHtml(run.dateLabel)}</div>
            </div>
          </div>
          <span class="grade-tag ${run.gradeCls}">${escapeHtml(run.grade)}</span>
        </div>

        <h2 class="activity-title">${escapeHtml(run.title)}</h2>

        <div class="activity-metrics">
          <div class="act-metric"><span>Distância</span><strong>${run.distanceKm.toFixed(2).replace(".", ",")} km</strong></div>
          <div class="act-metric"><span>${sportMetaOf(run.sportType).mode === "speed" ? "Velocidade" : sportMetaOf(run.sportType).mode === "swim" ? "Ritmo 100m" : sportMetaOf(run.sportType).mode === "hr" ? "Esforço" : "Ritmo"}</span><strong>${escapeHtml(run.pace)}</strong></div>
          <div class="act-metric tier-gap-cell"><span>Ritmo Plano</span><strong>${escapeHtml(run.gap)}</strong></div>
          <div class="act-metric"><span>FC Média</span><strong class="hr-val">${run.avgHr ? escapeHtml(run.avgHr) + " bpm" : "--"}</strong></div>
        </div>

        ${
          run.coords?.length >= 2
            ? `<div class="activity-map-wrap" data-lazy-map="${escapeHtml(run.id)}">
                <div class="activity-map" id="map_${escapeHtml(run.id)}"></div>
                <button class="map-recenter-btn" data-recenter="${escapeHtml(run.id)}" type="button" title="Recentralizar rota" aria-label="Recentralizar rota">
                  <svg class="ico ico-sm"><use href="#i-crosshair"/></svg>
                </button>
                <div class="map-pill-legend">
                  <span class="zone-dot c1"><i></i>Z1</span>
                  <span class="zone-dot c2"><i></i>Z2</span>
                  <span class="zone-dot c3"><i></i>Z3</span>
                  <span class="zone-dot c4"><i></i>Z4</span>
                  <span class="zone-dot c5"><i></i>Z5</span>
                </div>
              </div>`
            : ""
        }

        <div class="zone-bar" aria-label="Distribuição por zona cardíaca">
          <span class="seg-1" style="width:${z[0]}%"></span>
          <span class="seg-2" style="width:${z[1]}%"></span>
          <span class="seg-3" style="width:${z[2]}%"></span>
          <span class="seg-4" style="width:${z[3]}%"></span>
          <span class="seg-5" style="width:${z[4]}%"></span>
        </div>

        <div class="activity-coach ${run.coachCls}">
          <svg class="ico ico-sm"><use href="#i-volume"/></svg>
          <div><strong>Coach Ralmo:</strong> ${escapeHtml(run.verdict)}</div>
        </div>

        <div class="activity-foot">
          <span>SUBIDA ${escapeHtml(run.elev)}</span>
          ${run.splits?.length ? `<button class="btn btn-outline btn-sm toggle-splits" data-id="${escapeHtml(run.id)}" type="button">Análise &amp; Parciais</button>` : `<span>SINCRONIZADA NA NUVEM</span>`}
        </div>

        ${
          run.splits?.length
            ? `<div class="splits-accordion" id="splits_${escapeHtml(run.id)}">
                <div class="splits-inner">
                  <div class="splits-pad">
                    <div class="dual-chart-readout" id="readout_${escapeHtml(run.id)}">Passe o cursor ou toque em uma barra para ver o detalhe do km</div>
                    ${buildDualSplitChartSvg(run.splits, run.id)}
                    ${run.splits
                      .map((s) => {
                        const pct = Math.round(52 + ((maxSplit - s.sec) / Math.max(1, maxSplit - minSplit)) * 48);
                        return `<div class="split-row">
                          <strong>${escapeHtml(s.km)}</strong>
                          <span>${escapeHtml(s.pace)}/km</span>
                          <div class="split-bar-track"><div class="split-bar-fill" style="width:${pct}%"></div></div>
                          <span>${escapeHtml(s.gap)}</span>
                          <span style="text-align:right;color:var(--coral)">${escapeHtml(s.hr)} bpm</span>
                        </div>`;
                      })
                      .join("")}
                  </div>
                </div>
              </div>`
            : ""
        }
      </article>`;
      })
      .join("");

    // Splits accordion
    document.querySelectorAll(".toggle-splits").forEach((btn) => {
      btn.addEventListener("click", () => {
        const acc = document.getElementById(`splits_${btn.dataset.id}`);
        if (!acc) return;
        const open = acc.classList.toggle("open");
        btn.textContent = open ? "Ocultar parciais" : "Análise & Parciais";
      });
    });

    // Split bar hover readout
    document.querySelectorAll(".split-pt").forEach((pt) => {
      pt.addEventListener("pointerenter", () => {
        const r = document.getElementById(`readout_${pt.dataset.run}`);
        if (r) r.textContent = pt.dataset.info;
      });
    });

    // Recenter buttons
    document.querySelectorAll("[data-recenter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = activeMaps.get(btn.dataset.recenter);
        if (item) fitRunBounds(item.map, item.run.coords);
      });
    });

    // Lazy-init MapLibre via IntersectionObserver
    if ("IntersectionObserver" in window) {
      mapObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = entry.target.dataset.lazyMap;
            const run = runs.find((r) => r.id === id);
            if (run) initMapForRun(run);
            mapObserver.unobserve(entry.target);
          });
        },
        { rootMargin: "220px" }
      );
      document.querySelectorAll("[data-lazy-map]").forEach((el) => mapObserver.observe(el));
    } else {
      runs.forEach(initMapForRun);
    }
  }

  // Filters, search & sort listeners
  document.querySelectorAll(".chip-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".chip-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeFilter = btn.dataset.filter;
      renderFeed();
    });
  });
  document.getElementById("feedSearch")?.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderFeed();
  });
  document.getElementById("feedSort")?.addEventListener("change", (e) => {
    sortMode = e.target.value;
    renderFeed();
  });

  // Auth modal & Supabase real loading
  const authModal = document.getElementById("authModal");
  const authActionBtn = document.getElementById("authActionBtn");
  const switchDemoBtn = document.getElementById("switchDemoBtn");
  const modeChip = document.getElementById("modeChip");

  const openModal = () => authModal?.classList.add("open");
  const closeModal = () => authModal?.classList.remove("open");
  authActionBtn?.addEventListener("click", () => {
    if (authActionBtn.dataset.logged === "true") {
      if (window.RalmoAuth) window.RalmoAuth.clearSession();
      else localStorage.removeItem("ralmo_sb_session");
      location.reload();
    } else openModal();
  });
  document.getElementById("closeModalBtn")?.addEventListener("click", closeModal);
  authModal?.addEventListener("click", (e) => {
    if (e.target === authModal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && authModal?.classList.contains("open")) closeModal();
  });
  const formatPace = (sec) => {
    if (!sec) return "--:--/km";
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = Math.round(sec % 60).toString().padStart(2, "0");
    return `${m}:${s}/km`;
  };

  let activeCloudSession = null;
  let showingDemoOverride = false;
  const demoRankingHtml = document.getElementById("groupRankingList")?.innerHTML || "";

  switchDemoBtn?.addEventListener("click", () => {
    if (!activeCloudSession) return;
    if (!showingDemoOverride) {
      showingDemoOverride = true;
      allRuns = DEMO_RUNS;
      renderVolumeChart(DEMO_WEEKS, 40);
      modeChip.textContent = "Modo Demo";
      modeChip.classList.remove("is-live");
      switchDemoBtn.textContent = "Voltar p/ Nuvem";
      if (document.getElementById("groupRankingList")) {
        document.getElementById("groupRankingList").innerHTML = demoRankingHtml;
      }
      renderFeed();
    } else {
      showingDemoOverride = false;
      switchDemoBtn.textContent = "Ver Demo";
      loadRealSupabaseData(activeCloudSession).catch(() => {});
    }
  });

  const GOAL_META = {
    COUCH_TO_5K: { title: "Do Zero aos 5K", sub: "Foco em constância e prazer" },
    FIVE_K: { title: "Desafio 5K", sub: "Base e evolução segura" },
    TEN_K: { title: "10K Performance", sub: "Resistência e ritmo estável" },
    FIFTEEN_K: { title: "São Silvestre 15K", sub: "Av. Paulista, SP · Ritmo firme" },
    EIGHTEEN_K: { title: "Volta da Pampulha 18K", sub: "Belo Horizonte, MG · Longão forte" },
    HALF_MARATHON: { title: "Meia Maratona 21K", sub: "Construção progressiva de base" },
    MARATHON: { title: "Maratona 42K", sub: "Foco total em economia e resistência" }
  };

  function calcWeekStreak(runs) {
    if (!runs.length) return 0;
    const DAY = 86_400_000;
    const now = Date.now();
    let streak = 0;
    for (let off = 0; off < 16; off++) {
      const start = now - (off + 1) * 7 * DAY;
      const end = now - off * 7 * DAY;
      const hasRun = runs.some((r) => r.started_at_ms >= start && r.started_at_ms < end);
      if (hasRun) streak++;
      else if (off > 0) break;
    }
    return streak;
  }

  async function loadRealSupabaseData(session) {
    let activeSession = session;
    activeCloudSession = activeSession;
    showingDemoOverride = false;
    const makeHeaders = (tok) => ({ apikey: SUPABASE_KEY, Authorization: `Bearer ${tok}` });
    const fetchCore = (s) => {
      const h = makeHeaders(s.access_token);
      return Promise.all([
        fetch(`${SUPABASE_URL}/rest/v1/athlete_profiles?user_id=eq.${encodeURIComponent(s.user.id)}&limit=1`, { headers: h }),
        fetch(`${SUPABASE_URL}/rest/v1/run_sessions?user_id=eq.${encodeURIComponent(s.user.id)}&order=started_at_ms.desc&limit=50`, { headers: h })
      ]);
    };
    let [profRes, runsRes] = await fetchCore(activeSession);
    if ((profRes.status === 401 || runsRes.status === 401) && window.RalmoAuth) {
      const refreshed = await window.RalmoAuth.refreshSession(activeSession);
      if (refreshed) {
        activeSession = refreshed;
        activeCloudSession = refreshed;
        [profRes, runsRes] = await fetchCore(activeSession);
      }
    }
    if (profRes.status === 401 || runsRes.status === 401) {
      const authErr = new Error("Sessão expirada. Entre novamente.");
      authErr.isAuthError = true;
      throw authErr;
    }
    if (!profRes.ok || !runsRes.ok) {
      throw new Error("Não foi possível carregar seus dados agora. Verifique sua conexão e tente novamente.");
    }
    const headers = makeHeaders(activeSession.access_token);
    session = activeSession;
    const profiles = await profRes.json();
    const rawRuns = await runsRes.json();

    const prof = profiles[0];
    const meta = session.user.user_metadata || {};
    const displayName = prof?.display_name || meta.full_name || meta.display_name || session.user.email.split("@")[0];
    const initials = displayName.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "AL";
    let activeAvatarUrl = prof?.avatar_url || meta.avatar_url || meta.picture || null;

    document.getElementById("athleteName").textContent = displayName;
    const headerAvatarEl = document.getElementById("athleteAvatar");
    const renderHeaderAvatar = (url) => {
      if (!headerAvatarEl) return;
      headerAvatarEl.classList.add("is-editable");
      headerAvatarEl.setAttribute("title", "Clique para trocar sua foto de perfil");
      headerAvatarEl.innerHTML = (isSafeAvatarUrl(url) ? `<img src="${escapeHtml(url)}" alt="Foto de perfil" />` : escapeHtml(initials)) +
        `<span class="avatar-cam-hint" aria-hidden="true">Foto</span>`;
    };
    renderHeaderAvatar(activeAvatarUrl);
    document.getElementById("athleteMeta").textContent = `${session.user.email} · Sincronizado na nuvem (Brasil)`;

    const avatarInput = document.getElementById("avatarFileInput");
    if (headerAvatarEl && avatarInput && !headerAvatarEl.dataset.avatarBound) {
      headerAvatarEl.dataset.avatarBound = "1";
      headerAvatarEl.addEventListener("click", () => {
        if (activeCloudSession) avatarInput.click();
      });
      avatarInput.addEventListener("change", async () => {
        const file = avatarInput.files?.[0];
        avatarInput.value = "";
        if (!file || !activeCloudSession) return;
        try {
          const validSession = window.RalmoAuth ? await window.RalmoAuth.getValidSession() : activeCloudSession;
          if (!validSession?.access_token) throw new Error("Entre novamente para atualizar sua foto.");
          const imgUrl = URL.createObjectURL(file);
          const img = await new Promise((resolve, reject) => {
            const i = new Image();
            i.onload = () => resolve(i);
            i.onerror = reject;
            i.src = imgUrl;
          });
          URL.revokeObjectURL(imgUrl);
          const size = 512;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
          if (!blob) throw new Error("Falha ao processar imagem.");

          const objectPath = `avatars/${validSession.user.id}/avatar.jpg`;
          const upRes = await fetch(`${SUPABASE_URL}/storage/v1/object/${objectPath}`, {
            method: "POST",
            headers: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${validSession.access_token}`,
              "Content-Type": "image/jpeg",
              "x-upsert": "true"
            },
            body: blob
          });
          if (!upRes.ok) throw new Error("Falha ao enviar foto para a nuvem.");

          const publicUrl = `${SUPABASE_URL}/storage/v1/object/public/${objectPath}?v=${Date.now()}`;
          await fetch(`${SUPABASE_URL}/rest/v1/athlete_profiles`, {
            method: "POST",
            headers: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${validSession.access_token}`,
              "Content-Type": "application/json",
              Prefer: "resolution=merge-duplicates,return=minimal"
            },
            body: JSON.stringify({ user_id: validSession.user.id, avatar_url: publicUrl })
          });

          activeAvatarUrl = publicUrl;
          renderHeaderAvatar(publicUrl);
          allRuns = allRuns.map((r) => ({ ...r, avatarUrl: publicUrl }));
          renderFeed();
        } catch (err) {
          alert(err.message || "Não foi possível atualizar a foto de perfil.");
        }
      });
    }

    // Zera indicadores de Prontidão Demo para nunca misturar com conta real
    const scoreEl = document.getElementById("readinessScore");
    const lblEl = document.getElementById("readinessLbl");
    const arcEl = document.getElementById("readinessArc");
    if (scoreEl) scoreEl.textContent = "--";
    if (lblEl) lblEl.textContent = "AGUARDANDO SYNC";
    if (arcEl) arcEl.setAttribute("stroke-dashoffset", "228");
    const bioSleep = document.getElementById("bioSleep");
    const bioHrv = document.getElementById("bioHrv");
    const bioRhr = document.getElementById("bioRhr");
    if (bioSleep) bioSleep.textContent = "--";
    if (bioHrv) bioHrv.textContent = "--";
    if (bioRhr) bioRhr.textContent = "--";
    document.getElementById("kpiReadiness").textContent = "--";

    document.getElementById("kpiVdot").textContent = prof?.vdot ? Number(prof.vdot).toFixed(1) : "--";
    const streak = calcWeekStreak(rawRuns);
    document.getElementById("kpiStreak").textContent = `${streak} sem`;

    const goalInfo = GOAL_META[String(prof?.goal || "").toUpperCase()] || { title: "Definir no app", sub: "Configure seu objetivo no celular" };
    const raceNameEl = document.getElementById("targetRaceName");
    const raceMetaEl = document.getElementById("targetRaceMeta");
    if (raceNameEl) raceNameEl.textContent = goalInfo.title;
    if (raceMetaEl) raceMetaEl.textContent = goalInfo.sub;

    if (!localStorage.getItem("ralmo_web_tier") && prof?.runner_level) {
      const lvl = String(prof.runner_level).toUpperCase();
      const mapped = lvl === "ADVANCED" ? "performance" : lvl === "INTERMEDIATE" ? "evolution" : "essential";
      applyViewTier(mapped, false);
    }

    modeChip.textContent = "Nuvem Ativa";
    modeChip.classList.add("is-live");
    switchDemoBtn.hidden = false;
    switchDemoBtn.textContent = "Ver Demo";
    authActionBtn.textContent = "Sair";
    authActionBtn.dataset.logged = "true";

    // Recalcula volume real das últimas 8 semanas a partir de rawRuns
    const now = Date.now();
    const DAY = 86_400_000;
    const realWeeks = [];
    for (let off = 7; off >= 0; off--) {
      const start = now - (off + 1) * 7 * DAY;
      const end = now - off * 7 * DAY;
      const wkRuns = rawRuns.filter((r) => r.started_at_ms >= start && r.started_at_ms < end);
      const km = wkRuns.reduce((a, r) => a + (r.distance_meters || 0) / 1000, 0);
      realWeeks.push({ label: off === 0 ? "Atual" : `S-${off}`, km: Math.round(km * 10) / 10, runs: wkRuns.length });
    }
    const thisWeekKm = realWeeks[realWeeks.length - 1].km;
    const prevWeekKm = realWeeks[realWeeks.length - 2].km;
    const targetKm = Math.max(15, Number(prof?.days_per_week || 3) * 6);
    document.getElementById("kpiWeekKm").textContent = `${thisWeekKm.toFixed(1).replace(".", ",")} / ${targetKm}`;
    document.getElementById("weekKmText").textContent = `${thisWeekKm.toFixed(1).replace(".", ",")} / ${targetKm} km`;
    const pct = Math.round((thisWeekKm / targetKm) * 100);
    document.getElementById("weekPctText").textContent = `${Math.min(999, pct)}%`;
    setBar("weekKmBar", pct);

    const volDeltaEl = document.getElementById("volDelta");
    if (volDeltaEl) {
      if (prevWeekKm > 0) {
        const delta = Math.round(((thisWeekKm - prevWeekKm) / prevWeekKm) * 100);
        volDeltaEl.textContent = `${delta >= 0 ? "+" : ""}${delta}%`;
      } else {
        volDeltaEl.textContent = thisWeekKm > 0 ? "NOVA" : "--";
      }
    }
    renderVolumeChart(realWeeks, targetKm);

    // Recalcula Desafios do Mês com corridas reais do mês atual
    const nowDate = new Date();
    const monthRuns = rawRuns.filter((r) => {
      const d = new Date(r.started_at_ms || 0);
      return d.getFullYear() === nowDate.getFullYear() && d.getMonth() === nowDate.getMonth();
    });
    const monthKm = monthRuns.reduce((a, r) => a + (r.distance_meters || 0) / 1000, 0);
    const monthElev = Math.round(monthRuns.reduce((a, r) => a + (r.elevation_gain_meters || 0), 0));
    const discDone = Math.min(4, streak);
    const ch50 = document.getElementById("ch50");
    const chDisc = document.getElementById("chDisc");
    const chElev = document.getElementById("chElev");
    if (ch50) ch50.textContent = `${monthKm.toFixed(1).replace(".", ",")}/50 km`;
    if (chDisc) chDisc.textContent = `${discDone}/4`;
    if (chElev) chElev.textContent = `${monthElev}/300 m`;
    setBar("ch50Bar", Math.round((monthKm / 50) * 100));
    setBar("chDiscBar", Math.round((discDone / 4) * 100));
    setBar("chElevBar", Math.round((monthElev / 300) * 100));

    // Isola Ranking do Grupo (sem mostrar nomes falsos do demo)
    const rankEl = document.getElementById("groupRankingList");
    if (rankEl) {
      rankEl.innerHTML = `<div class="rank-row me"><span>#1 ${escapeHtml(displayName)} (você)</span><span class="mono">${thisWeekKm.toFixed(1).replace(".", ",")} km</span></div>
        <p class="cmd-sub" style="margin-top:10px;font-size:0.78rem;">Crie ou entre em um grupo no app Android para disputar o ranking semanal com seus amigos.</p>`;
    }

    // Busca rotas reais (run_route_points) para as 5 corridas mais recentes
    const coordsBySession = new Map();
    const recentIds = rawRuns.slice(0, 5).map((r) => r.id).filter(Boolean);
    if (recentIds.length > 0) {
      try {
        const inClause = recentIds.map((id) => `"${String(id).replace(/"/g, "")}"`).join(",");
        const ptsRes = await fetch(
          `${SUPABASE_URL}/rest/v1/run_route_points?user_id=eq.${encodeURIComponent(session.user.id)}&session_id=in.(${encodeURIComponent(inClause)})&select=session_id,latitude,longitude,heart_rate_bpm&order=timestamp_ms.asc&limit=1500`,
          { headers }
        );
        if (ptsRes.ok) {
          const pts = await ptsRes.json();
          const maxHr = Number(prof?.max_hr || 190);
          pts.forEach((p) => {
            if (p.latitude == null || p.longitude == null) return;
            const hr = p.heart_rate_bpm ? Number(p.heart_rate_bpm) : 0;
            const pctHr = maxHr > 0 && hr > 0 ? hr / maxHr : 0;
            const z = pctHr >= 0.9 ? 5 : pctHr >= 0.8 ? 4 : pctHr >= 0.7 ? 3 : pctHr >= 0.6 ? 2 : 1;
            if (!coordsBySession.has(p.session_id)) coordsBySession.set(p.session_id, []);
            coordsBySession.get(p.session_id).push([Number(p.longitude), Number(p.latitude), z]);
          });
        }
      } catch {
        // Non-blocking: card renders cleanly without map if points unavailable
      }
    }

    allRuns = rawRuns.map((r) => {
      const km = (r.distance_meters || 0) / 1000;
      const comp = r.zone_compliance_percent;
      const gradeCls = comp == null ? "grade-ok" : comp >= 80 ? "grade-ok" : comp >= 55 ? "grade-warn" : "grade-protect";
      const coords = coordsBySession.get(r.id) || [];
      const zCounts = [0, 0, 0, 0, 0];
      coords.forEach((c) => { zCounts[(c[2] || 2) - 1]++; });
      const zTotal = zCounts.reduce((a, b) => a + b, 0);
      const zoneDist = zTotal > 0 ? zCounts.map((n) => Math.round((n / zTotal) * 100)) : [0, 0, 0, 0, 0];
      const sm = sportMetaOf(r.sport_type);
      const primaryStr =
        sm.mode === "speed"
          ? formatSpeedKmh(r.distance_meters, r.moving_ms || r.elapsed_ms, r.avg_pace_sec_per_km)
          : sm.mode === "swim"
          ? (r.avg_pace_sec_per_km ? formatPace(Math.round(r.avg_pace_sec_per_km / 10)).replace("/km", "/100m") : "--:--")
          : sm.mode === "hr"
          ? (r.avg_heart_rate_bpm ? `${r.avg_heart_rate_bpm} bpm` : "Indoor")
          : formatPace(r.avg_pace_sec_per_km);
      return {
        id: r.id,
        sportType: r.sport_type || "ROAD_RUN",
        category: km >= 10 ? "long" : "z2",
        startedAtMs: r.started_at_ms || 0,
        athlete: displayName,
        initials,
        avatarUrl: activeAvatarUrl,
        title: r.title || "Treino Ralmo",
        dateLabel: new Date(r.started_at_ms).toLocaleDateString("pt-BR") + " · " + (r.source || "GPS"),
        distanceKm: km,
        paceSec: r.avg_pace_sec_per_km,
        pace: primaryStr,
        gap: sm.mode === "pace" ? formatPace(r.avg_pace_sec_per_km) : "—",
        avgHr: r.avg_heart_rate_bpm,
        elev: `+${Math.round(r.elevation_gain_meters || 0)} m`,
        grade: r.guardian_grade_pt || (comp != null ? `${comp}% no alvo` : "Sincronizada"),
        gradeCls,
        coachCls: gradeCls === "grade-warn" ? "warn" : gradeCls === "grade-protect" ? "protect" : "",
        verdict: r.guardian_verdict_pt || "Corrida restaurada da nuvem do Ralmo.",
        zoneDist,
        splits: [],
        coords
      };
    });
    renderFeed();
  }

  // Progressive Web View Tier (Essencial | Evolução | Performance)
  const dashPage = document.querySelector(".dash-page");
  const tierButtons = Array.from(document.querySelectorAll("#webTierSwitcher .tier-btn"));
  function applyViewTier(nextTier, persist = true) {
    const valid = ["essential", "evolution", "performance"].includes(nextTier) ? nextTier : "performance";
    dashPage?.setAttribute("data-view-tier", valid);
    tierButtons.forEach((b) => {
      const act = b.dataset.tier === valid;
      b.classList.toggle("is-active", act);
      b.setAttribute("aria-selected", String(act));
    });
    if (persist) {
      try { localStorage.setItem("ralmo_web_tier", valid); } catch {}
    }
  }
  tierButtons.forEach((btn) => btn.addEventListener("click", () => applyViewTier(btn.dataset.tier, true)));
  applyViewTier(localStorage.getItem("ralmo_web_tier") || "performance", false);

  // Recovery Modal (when coming back from password-reset email)
  const recoveryModal = document.getElementById("recoveryModal");
  document.getElementById("closeRecoveryBtn")?.addEventListener("click", () => {
    recoveryModal?.classList.remove("open");
    try { sessionStorage.removeItem("ralmo_pending_recovery"); } catch {}
  });
  document.getElementById("recoveryForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("recoveryError");
    const okEl = document.getElementById("recoverySuccess");
    const btn = document.getElementById("recoverySubmitBtn");
    errEl.style.display = "none";
    okEl.hidden = true;
    const pw = document.getElementById("newPasswordInput").value;
    if (pw.length < 6) {
      errEl.textContent = "A senha precisa ter pelo menos 6 caracteres.";
      errEl.style.display = "block";
      return;
    }
    btn.disabled = true;
    btn.textContent = "Salvando...";
    try {
      await window.RalmoAuth.updatePassword(pw);
      okEl.textContent = "Senha atualizada com sucesso!";
      okEl.hidden = false;
      setTimeout(() => recoveryModal?.classList.remove("open"), 1200);
    } catch (err) {
      errEl.textContent = err.message || "Falha ao salvar nova senha.";
      errEl.style.display = "block";
    } finally {
      btn.disabled = false;
      btn.textContent = "Salvar nova senha";
    }
  });

  if (window.RalmoAuth) {
    window.RalmoAuth.mountAuthWidget(document.getElementById("dashAuthWidget"), {
      onSuccess: async (session) => {
        closeModal();
        await loadRealSupabaseData(session);
      }
    });
  }

  // Boot (Strava-style auth gate: redirects to entrar.html unless ?demo=1 or authenticated)
  (async () => {
    const isDemoRequested = new URLSearchParams(window.location.search).get("demo") === "1";
    const demoBanner = document.getElementById("demoBanner");
    let session = null;
    if (window.RalmoAuth) {
      session = (await window.RalmoAuth.consumeHashSession()) || (await window.RalmoAuth.getValidSession());
      if (sessionStorage.getItem("ralmo_pending_recovery") === "1") {
        recoveryModal?.classList.add("open");
      }
    }

    if (session) {
      if (demoBanner) demoBanner.hidden = true;
      try {
        await loadRealSupabaseData(session);
      } catch (err) {
        if (err && err.isAuthError === true) {
          if (window.RalmoAuth) window.RalmoAuth.clearSession();
          if (!isDemoRequested) {
            window.location.replace("entrar.html");
            return;
          }
          if (demoBanner) demoBanner.hidden = false;
          renderFeed();
        } else {
          console.warn("Falha temporária ao carregar dados da nuvem:", err);
          if (modeChip) modeChip.textContent = "Reconectando...";
          if (authActionBtn) {
            authActionBtn.textContent = "Sair";
            authActionBtn.dataset.logged = "true";
          }
          const feed = document.getElementById("feedContainer");
          if (feed) {
            feed.innerHTML = `
              <div class="dash-card">
                <h3>Falha temporária de conexão</h3>
                <p class="cmd-sub">Sua conta continua conectada, mas não foi possível atualizar seus treinos agora.</p>
                <button class="btn btn-coral btn-sm" id="retryCloudBtn" type="button" style="margin-top:12px;">Tentar novamente</button>
              </div>`;
            document.getElementById("retryCloudBtn")?.addEventListener("click", () => location.reload());
          }
        }
      }
    } else if (isDemoRequested) {
      if (demoBanner) demoBanner.hidden = false;
      renderFeed();
    } else {
      window.location.replace("entrar.html");
    }
  })();
})();
