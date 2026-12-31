// Ralmo Assessorias — Cockpit do Treinador (Supabase Multi-Tenant + Modo Demo)
(function () {
  "use strict";

  const SUPABASE_URL = "https://deokorcpgmqhewqlraiu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_NYEpc9sZaIXRX14_tidgew_wML8sw9e";

  const ZONE_COLORS = {
    Z1: "#3B82F6",
    Z2: "#16A34A",
    Z3: "#EAB308",
    Z4: "#F97316",
    Z5: "#EF4444"
  };

  const ZONE_HEIGHTS = { Z1: 38, Z2: 54, Z3: 70, Z4: 86, Z5: 100 };

  const SPORT_META = {
    ROAD_RUN: { label: "Corrida", cls: "is-run", mode: "pace", isRunning: true },
    TRAIL_RUN: { label: "Trilha", cls: "is-run", mode: "pace", isRunning: true },
    TREADMILL_RUN: { label: "Esteira", cls: "is-run", mode: "pace", isRunning: true },
    WALKING: { label: "Caminhada", cls: "is-other", mode: "pace", isRunning: false },
    CYCLING_OUTDOOR: { label: "Ciclismo", cls: "is-bike", mode: "speed", isRunning: false },
    CYCLING_INDOOR: { label: "Spinning", cls: "is-bike", mode: "speed", isRunning: false },
    SWIM_POOL: { label: "Piscina", cls: "is-swim", mode: "swim", isRunning: false },
    SWIM_OPEN_WATER: { label: "Águas Abertas", cls: "is-swim", mode: "swim", isRunning: false },
    STRENGTH: { label: "Força", cls: "is-strength", mode: "hr", isRunning: false },
    HIIT_HYROX: { label: "HIIT / Hyrox", cls: "is-strength", mode: "hr", isRunning: false },
    MOBILITY_YOGA: { label: "Mobilidade", cls: "is-strength", mode: "hr", isRunning: false },
    COURT_SPORT: { label: "Quadra", cls: "is-other", mode: "hr", isRunning: false },
    TRIATHLON: { label: "Triathlon", cls: "is-other", mode: "speed", isRunning: false }
  };
  function sportMetaOf(code) {
    return SPORT_META[String(code || "ROAD_RUN").toUpperCase()] || SPORT_META.ROAD_RUN;
  }
  function isRunningSport(code) {
    return Boolean(sportMetaOf(code).isRunning);
  }
  function isStrengthLikeSport(code) {
    return code === "STRENGTH" || code === "HIIT_HYROX" || code === "MOBILITY_YOGA" || code === "COURT_SPORT";
  }
  function formatMetricForRun(r) {
    const sm = sportMetaOf(r.sport_type);
    if (sm.mode === "speed") {
      const durSec = (Number(r.moving_ms || r.elapsed_ms) || 0) / 1000;
      const ms = durSec > 0 && Number(r.distance_meters) > 0 ? Number(r.distance_meters) / durSec : r.avg_pace_sec_per_km > 0 ? 1000 / Number(r.avg_pace_sec_per_km) : 0;
      return ms > 0 ? `${(ms * 3.6).toFixed(1).replace(".", ",")} km/h` : "-- km/h";
    }
    if (sm.mode === "swim") {
      return r.avg_pace_sec_per_km ? `${formatPace(Math.round(r.avg_pace_sec_per_km / 10))}/100m` : "--:--";
    }
    if (sm.mode === "hr") {
      return r.avg_heart_rate_bpm ? `${r.avg_heart_rate_bpm} bpm` : "Indoor";
    }
    return r.avg_pace_sec_per_km ? `${formatPace(r.avg_pace_sec_per_km)}/km` : "--:--";
  }

  const STEP_TYPES = [
    { value: "WARMUP", label: "Aquecimento" },
    { value: "EASY", label: "Leve / Base" },
    { value: "TEMPO", label: "Limiar / Ritmo" },
    { value: "INTERVAL", label: "Tiro" },
    { value: "RECOVERY", label: "Recuperação" },
    { value: "COOLDOWN", label: "Volta à calma" }
  ];

  const WORKOUT_PRESETS = [
    {
      id: "base_z2",
      label: "Rodagem Z2",
      title: "Rodagem Base Z2",
      focus: "Base aeróbica",
      note: "Ritmo leve, respiração solta. Conversa tranquila o treino inteiro!",
      blocks: [
        { type: "WARMUP", title: "Trote solto", targetZone: "Z1", mode: "dur", value: 300 },
        { type: "EASY", title: "Rodagem Z2", targetZone: "Z2", mode: "dur", value: 1800 },
        { type: "COOLDOWN", title: "Desaquecimento", targetZone: "Z1", mode: "dur", value: 300 }
      ]
    },
    {
      id: "limiar_20",
      label: "Limiar 20'",
      title: "Limiar Anaeróbico 20'",
      focus: "Limiar Z4",
      note: "Segure firme nos 20 min de Z4 sem disparar na largada. Fecha forte!",
      blocks: [
        { type: "WARMUP", title: "Aquecimento", targetZone: "Z1", mode: "dur", value: 600 },
        { type: "TEMPO", title: "Bloco Limiar", targetZone: "Z4", mode: "dur", value: 1200 },
        { type: "COOLDOWN", title: "Volta à calma", targetZone: "Z1", mode: "dur", value: 600 }
      ]
    },
    {
      id: "noruegues_4x4",
      label: "Norueguês 4×4'",
      title: "Norueguês 4×4' (VO2)",
      focus: "VO2 Máx",
      note: "Quatro blocos fortes e constantes. Na pausa, caminhe ou trote bem leve para baixar a FC.",
      blocks: [
        { type: "WARMUP", title: "Aquecimento", targetZone: "Z2", mode: "dur", value: 600 },
        { type: "INTERVAL", title: "Tiro 1 · 4'", targetZone: "Z4", mode: "dur", value: 240 },
        { type: "RECOVERY", title: "Recuperação", targetZone: "Z1", mode: "dur", value: 180 },
        { type: "INTERVAL", title: "Tiro 2 · 4'", targetZone: "Z4", mode: "dur", value: 240 },
        { type: "RECOVERY", title: "Recuperação", targetZone: "Z1", mode: "dur", value: 180 },
        { type: "INTERVAL", title: "Tiro 3 · 4'", targetZone: "Z5", mode: "dur", value: 240 },
        { type: "RECOVERY", title: "Recuperação", targetZone: "Z1", mode: "dur", value: 180 },
        { type: "INTERVAL", title: "Tiro 4 · 4'", targetZone: "Z5", mode: "dur", value: 240 },
        { type: "COOLDOWN", title: "Desaquecimento", targetZone: "Z1", mode: "dur", value: 480 }
      ]
    },
    {
      id: "fartlek_10x1",
      label: "Fartlek 10×1'",
      title: "Fartlek Sueco 10×1'",
      focus: "Velocidade",
      note: "Variações rápidas de 1 minuto com passada leve na volta.",
      blocks: [
        { type: "WARMUP", title: "Aquecimento", targetZone: "Z1", mode: "dur", value: 600 },
        { type: "INTERVAL", title: "Forte 1'", targetZone: "Z5", mode: "dur", value: 60 },
        { type: "RECOVERY", title: "Solta 1'", targetZone: "Z2", mode: "dur", value: 60 },
        { type: "INTERVAL", title: "Forte 1'", targetZone: "Z5", mode: "dur", value: 60 },
        { type: "RECOVERY", title: "Solta 1'", targetZone: "Z2", mode: "dur", value: 60 },
        { type: "INTERVAL", title: "Forte 1'", targetZone: "Z5", mode: "dur", value: 60 },
        { type: "RECOVERY", title: "Solta 1'", targetZone: "Z2", mode: "dur", value: 60 },
        { type: "COOLDOWN", title: "Volta à calma", targetZone: "Z1", mode: "dur", value: 480 }
      ]
    },
    {
      id: "longao_prog",
      label: "Longão Prog.",
      title: "Longão Progressivo 12 km",
      focus: "Resistência",
      note: "Primeiros 8 km sobrando em Z2. Só aperte os últimos 4 km em Z3.",
      blocks: [
        { type: "WARMUP", title: "Início solto", targetZone: "Z1", mode: "dist", value: 1000 },
        { type: "EASY", title: "Corpo em Z2", targetZone: "Z2", mode: "dist", value: 7000 },
        { type: "TEMPO", title: "Progressão Z3", targetZone: "Z3", mode: "dist", value: 3000 },
        { type: "COOLDOWN", title: "Soltura", targetZone: "Z1", mode: "dist", value: 1000 }
      ]
    },
    {
      id: "regen",
      label: "Regenerativo",
      sportType: "ROAD_RUN",
      title: "Regenerativo Pós-Prova",
      focus: "Recuperação",
      note: "Zero pressa hoje! Esse treino serve apenas para soltar as pernas e acelerar a recuperação.",
      blocks: [
        { type: "EASY", title: "Trote bem leve", targetZone: "Z1", mode: "dur", value: 1500 },
        { type: "COOLDOWN", title: "Caminhada final", targetZone: "Z1", mode: "dur", value: 300 }
      ]
    },
    {
      id: "bike_base_z2",
      label: "Bike Base Z2 60'",
      sportType: "CYCLING_OUTDOOR",
      title: "Bike Base Z2 60'",
      focus: "Base aeróbica bike",
      note: "Cadência girando leve (85–95 rpm), sem forçar em subida. Ótimo estímulo sem impacto.",
      blocks: [
        { type: "WARMUP", title: "Giro solto", targetZone: "Z1", mode: "dur", value: 600 },
        { type: "EASY", title: "Base constante", targetZone: "Z2", mode: "dur", value: 2400 },
        { type: "COOLDOWN", title: "Soltura", targetZone: "Z1", mode: "dur", value: 600 }
      ]
    },
    {
      id: "strength_30",
      label: "Força & Blindagem 30'",
      sportType: "STRENGTH",
      title: "Força & Blindagem 30'",
      focus: "Prevenção de lesões",
      note: "Execução controlada focada em glúteo, core e panturrilha para blindar sua passada.",
      blocks: [
        { type: "WARMUP", title: "Ativação / mobilidade", targetZone: "Z1", mode: "dur", value: 300 },
        { type: "TEMPO", title: "Circuito principal", targetZone: "Z2", mode: "dur", value: 1200 },
        { type: "COOLDOWN", title: "Alongamento leve", targetZone: "Z1", mode: "dur", value: 300 }
      ],
      exercises: [
        { name: "Agachamento Búlgaro", sets: 3, reps: "10/perna", load: "Corpo/Halter" },
        { name: "Elevação de Panturrilha", sets: 3, reps: "15", load: "Unilateral" },
        { name: "Prancha Abdominal", sets: 3, reps: "45s", load: "Peso corporal" }
      ]
    },
    {
      id: "hiit_hyrox",
      label: "HIIT / Hyrox 30'",
      sportType: "HIIT_HYROX",
      title: "HIIT / Hyrox 30'",
      focus: "Capacidade metabólica",
      note: "Blocos intensos com pausa controlada. Foque em manter a qualidade do movimento.",
      blocks: [
        { type: "WARMUP", title: "Aquecimento dinâmico", targetZone: "Z1", mode: "dur", value: 360 },
        { type: "INTERVAL", title: "Bloco Forte", targetZone: "Z4", mode: "dur", value: 240 },
        { type: "RECOVERY", title: "Pausa ativa", targetZone: "Z2", mode: "dur", value: 120 },
        { type: "INTERVAL", title: "Bloco Forte", targetZone: "Z4", mode: "dur", value: 240 },
        { type: "RECOVERY", title: "Pausa ativa", targetZone: "Z2", mode: "dur", value: 120 },
        { type: "INTERVAL", title: "Finalização", targetZone: "Z5", mode: "dur", value: 240 },
        { type: "COOLDOWN", title: "Volta à calma", targetZone: "Z1", mode: "dur", value: 300 }
      ]
    },
    {
      id: "swim_1500",
      label: "Natação Técnica 1500m",
      sportType: "SWIM_POOL",
      title: "Natação Técnica 1500m",
      focus: "Braçada & aeróbico",
      note: "Respiração bilateral e deslize longo na água. Use os intervalos para recuperar a técnica.",
      blocks: [
        { type: "WARMUP", title: "Aquecimento livre", targetZone: "Z1", mode: "dist", value: 300 },
        { type: "EASY", title: "Educativos técnicos", targetZone: "Z2", mode: "dist", value: 400 },
        { type: "TEMPO", title: "Série aeróbica", targetZone: "Z3", mode: "dist", value: 600 },
        { type: "COOLDOWN", title: "Soltura costas/livre", targetZone: "Z1", mode: "dist", value: 200 }
      ]
    }
  ];

  const DEMO_ASSESSORIA = {
    id: "demo-assessoria",
    name: "Ralmo Demo Club",
    city_state: "São Paulo, SP",
    cref: "",
    invite_code: "ASS-DEMO",
    plan_tier: "scale",
    max_athletes: 200,
    branding: { primaryColor: "#FF4A26", instagram: "ralmodemorun" }
  };

  const DEMO_ROSTER = [
    {
      user_id: "d1",
      display_name: "Camila Rocha",
      squad_label: "21K",
      consent: true,
      vdot: 43.2,
      max_hr: 189,
      resting_hr: 53,
      weekly_km: 38.4,
      compliance: 68,
      traffic_light: "red",
      reason: "Incômodo leve no joelho + FC alta no último treino",
      next_workout_id: "dw1",
      next_workout_title: "Tiros 6×1000m (Z4)",
      runs: [
        { id: "dr1", title: "Rodagem Parque Villa-Lobos", date: "Hoje · 06:15", km: 8.2, pace: "5:28", hr: 164, compliance: 68, grade: "Atenção ao esforço" }
      ],
      route: [[-46.7235, -23.5471], [-46.7212, -23.5453], [-46.7185, -23.5468], [-46.7196, -23.5499], [-46.7235, -23.5471]]
    },
    {
      user_id: "d2",
      display_name: "Rafael Mendes",
      squad_label: "10K",
      consent: true,
      vdot: 47.8,
      max_hr: 193,
      resting_hr: 49,
      weekly_km: 41.0,
      compliance: 81,
      traffic_light: "yellow",
      reason: "ACWR 1.38 · carga semanal subiu rápido",
      next_workout_id: "dw2",
      next_workout_title: "Limiar 20' (Z4)",
      runs: [
        { id: "dr2", title: "Tempo Run Marginal", date: "Ontem · 06:40", km: 10.0, pace: "4:39", hr: 169, compliance: 81, grade: "Bom controle" }
      ],
      route: [[-46.6576, -23.5874], [-46.6524, -23.5858], [-46.6499, -23.5892], [-46.6548, -23.5914], [-46.6576, -23.5874]]
    },
    {
      user_id: "d3",
      display_name: "Juliana Alves",
      squad_label: "5K",
      consent: true,
      vdot: 39.5,
      max_hr: 186,
      resting_hr: 58,
      weekly_km: 19.6,
      compliance: 95,
      traffic_light: "green",
      reason: "Disciplina impecável em Z2 nas últimas 3 semanas",
      next_workout_id: "dw3",
      next_workout_title: "Progressivo 5 km",
      runs: [
        { id: "dr3", title: "Base Z2 Ibirapuera", date: "Hoje · 07:05", km: 5.5, pace: "5:54", hr: 141, compliance: 95, grade: "Disciplina de Ouro" }
      ],
      route: [[-46.6584, -23.5881], [-46.6549, -23.5854], [-46.6522, -23.5877], [-46.6558, -23.5906], [-46.6584, -23.5881]]
    },
    {
      user_id: "d4",
      display_name: "Bruno Carvalho",
      squad_label: "42K",
      consent: true,
      vdot: 52.1,
      max_hr: 184,
      resting_hr: 45,
      weekly_km: 64.2,
      compliance: 92,
      traffic_light: "green",
      reason: "Desacoplamento cardíaco de apenas +2.1% no longão",
      next_workout_id: "dw4",
      next_workout_title: "Longão 24 km (Maratona)",
      runs: [
        { id: "dr4", title: "Longão USP + Ciclovia", date: "Dom · 05:50", km: 22.0, pace: "4:52", hr: 151, compliance: 92, grade: "Disciplina de Ouro" }
      ],
      route: [[-46.7290, -23.5605], [-46.7210, -23.5582], [-46.7160, -23.5635], [-46.7240, -23.5665], [-46.7290, -23.5605]]
    },
    {
      user_id: "d5",
      display_name: "Larissa Souza",
      squad_label: "Iniciantes",
      consent: true,
      vdot: 32.0,
      max_hr: 191,
      resting_hr: 66,
      weekly_km: 11.4,
      compliance: 88,
      traffic_light: "yellow",
      reason: "Largada acelerada nos primeiros 500 m",
      next_workout_id: "dw5",
      next_workout_title: "Caminhada + Trote 30'",
      runs: [
        { id: "dr5", title: "Trote Guiado 0→5K", date: "Ontem · 19:10", km: 3.6, pace: "7:12", hr: 156, compliance: 88, grade: "No ritmo" }
      ],
      route: [[-46.6632, -23.5642], [-46.6601, -23.5625], [-46.6579, -23.5649], [-46.6612, -23.5666], [-46.6632, -23.5642]]
    },
    {
      user_id: "d6",
      display_name: "Pedro Henrique",
      squad_label: "10K",
      consent: false,
      vdot: null,
      max_hr: null,
      resting_hr: null,
      weekly_km: null,
      compliance: null,
      traffic_light: "green",
      reason: "Aguardando opt-in LGPD no app para liberar telemetria",
      next_workout_id: null,
      next_workout_title: "Rodagem Base Z2",
      runs: [],
      route: []
    }
  ];

  const DEMO_INBOX = [
    {
      id: "fb1",
      athlete_name: "Camila Rocha",
      squad: "21K",
      workout_title: "Rodagem Parque Villa-Lobos",
      when: "Hoje · 07:02",
      compliance_percent: 68,
      rpe: 8,
      pain_level: 1,
      traffic_light: "red",
      athlete_comment: "Senti o joelho direito pesar no km 6 e o batimento subiu mesmo reduzindo.",
      coach_comment: ""
    },
    {
      id: "fb2",
      athlete_name: "Rafael Mendes",
      squad: "10K",
      workout_title: "Tempo Run Marginal",
      when: "Ontem · 07:45",
      compliance_percent: 81,
      rpe: 7,
      pain_level: 0,
      traffic_light: "yellow",
      athlete_comment: "Fechei os últimos 2 km bem forte! Pernas um pouco pesadas hoje.",
      coach_comment: ""
    },
    {
      id: "fb3",
      athlete_name: "Juliana Alves",
      squad: "5K",
      workout_title: "Base Z2 Ibirapuera",
      when: "Hoje · 08:10",
      compliance_percent: 95,
      rpe: 4,
      pain_level: 0,
      traffic_light: "green",
      athlete_comment: "A voz da Clara segurou muito minha largada! Terminei inteira.",
      coach_comment: ""
    }
  ];

  const state = {
    isDemo: true,
    session: null,
    assessoria: null,
    roster: [],
    inbox: [],
    health: [],
    events: [],
    workouts: [],
    invoices: [],
    staff: [],
    selectedSportType: "ROAD_RUN",
    strengthExercises: [],
    calWeekOffset: 0,
    calSquadFilter: "all",
    activeTab: "roster",
    squadFilter: "Todos",
    searchQuery: "",
    activePresetId: "limiar_20",
    blocks: [],
    selectedInboxIdx: 0,
    activeModalAthlete: null,
    mapInstance: null
  };

  function $(id) { return document.getElementById(id); }

  function esc(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function safeHex(val) {
    const s = String(val || "").trim();
    return /^#[0-9A-Fa-f]{6}$/.test(s) ? s.toUpperCase() : "#FF4A26";
  }

  function showToast(msg, isError) {
    const el = $("assToast");
    if (!el) return;
    el.hidden = false;
    el.textContent = msg;
    el.classList.toggle("is-error", Boolean(isError));
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.hidden = true; }, 4200);
  }

  function formatTodayIso(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function headers(token, extra) {
    return Object.assign(
      {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      extra || {}
    );
  }

  async function apiFetch(path, options) {
    const token = state.session?.access_token;
    if (!token) throw new Error("not_authenticated");
    const resp = await fetch(`${SUPABASE_URL}${path}`, Object.assign({}, options, {
      headers: headers(token, options && options.headers)
    }));
    const text = await resp.text();
    let json = null;
    try { json = text ? JSON.parse(text) : null; } catch { json = null; }
    if (!resp.ok) {
      throw new Error((json && (json.message || json.hint || json.error)) || `HTTP ${resp.status}`);
    }
    return json;
  }

  function lightMeta(light) {
    if (light === "red") return { label: "Atenção", cls: "is-red", dot: "🔴", rank: 0 };
    if (light === "yellow") return { label: "Observar", cls: "is-yellow", dot: "🟡", rank: 1 };
    return { label: "No ritmo", cls: "is-green", dot: "🟢", rank: 2 };
  }

  function initials(name) {
    const parts = String(name || "A").trim().split(/\s+/).filter(Boolean);
    return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "A";
  }

  function calcVdotPaces(vdot) {
    const v = Math.max(25, Math.min(75, Number(vdot) || 40));
    const baseEasy = Math.round(450 - (v - 30) * 4.6);
    return {
      Z1: [baseEasy + 45, baseEasy + 85],
      Z2: [baseEasy, baseEasy + 35],
      Z3: [baseEasy - 42, baseEasy - 18],
      Z4: [baseEasy - 72, baseEasy - 50],
      Z5: [baseEasy - 102, baseEasy - 78]
    };
  }

  function initHeaderAndMenu() {
    const btn = $("mobileMenuBtn");
    const drawer = $("mobileDrawer");
    if (btn && drawer) {
      btn.addEventListener("click", () => drawer.classList.toggle("open"));
    }
    const authBtn = $("coachAuthBtn");
    if (authBtn && state.session?.user) {
      const label = state.session.user.email ? state.session.user.email.split("@")[0] : "Minha conta";
      authBtn.textContent = label;
      authBtn.href = "dashboard.html";
    }
  }

  async function boot() {
    const auth = window.RalmoAuth;
    let sess = auth ? auth.getSession() : null;
    if (sess && auth && auth.getValidSession) {
      sess = (await auth.getValidSession()) || sess;
    }
    state.session = sess;
    initHeaderAndMenu();
    bindEvents();

    const params = new URLSearchParams(window.location.search);
    const forceDemo = params.get("demo") === "1";

    if ($("wbDate")) $("wbDate").value = formatTodayIso(0);
    loadPreset(state.activePresetId);

    if (!sess || forceDemo) {
      enterDemoMode();
      return;
    }

    try {
      await loadRealAssessoria();
    } catch (err) {
      showToast(`Não foi possível carregar sua assessoria (${err.message}). Abrindo Modo Demo.`, true);
      enterDemoMode();
    }
  }

  function enterDemoMode() {
    state.isDemo = true;
    state.assessoria = JSON.parse(JSON.stringify(DEMO_ASSESSORIA));
    state.roster = JSON.parse(JSON.stringify(DEMO_ROSTER));
    state.inbox = JSON.parse(JSON.stringify(DEMO_INBOX));
    state.staff = [
      { user_id: "coach-1", display_name: "Coach Tiago", role: "owner", status: "active" },
      { user_id: "coach-2", display_name: "Profa. Beatriz Lima", role: "assistant_coach", status: "active" }
    ];
    state.health = [
      { user_id: "d1", display_name: "Camila Rocha", parq_cleared: true, emergency_contact_name: "Lucas Rocha", emergency_contact_phone: "(11) 99123-4411", medical_cert_status: "approved", medical_cert_expires_at: "2027-06-15", medical_cert_path: null },
      { user_id: "d2", display_name: "Rafael Mendes", parq_cleared: true, emergency_contact_name: "Ana Mendes", emergency_contact_phone: "(11) 98444-2200", medical_cert_status: "pending", medical_cert_expires_at: "2027-03-20", medical_cert_path: "demo/atestado.pdf" },
      { user_id: "d3", display_name: "Juliana Alves", parq_cleared: true, emergency_contact_name: "Paulo Alves", emergency_contact_phone: "(11) 97222-9911", medical_cert_status: "approved", medical_cert_expires_at: "2027-09-10", medical_cert_path: null },
      { user_id: "d4", display_name: "Bruno Carvalho", parq_cleared: true, emergency_contact_name: "Carla Carvalho", emergency_contact_phone: "(11) 99988-1122", medical_cert_status: "expired", medical_cert_expires_at: "2026-11-30", medical_cert_path: null },
      { user_id: "d5", display_name: "Larissa Souza", parq_cleared: false, emergency_contact_name: "—", emergency_contact_phone: "—", medical_cert_status: "missing", medical_cert_expires_at: null, medical_cert_path: null }
    ];
    state.events = [
      { id: "de1", title: "Longão da Equipe · Ibirapuera", event_type: "longao", event_date: formatTodayIso(5), start_time_label: "06:30", location_name: "Portão 7 · Parque Ibirapuera", tent_notes: "Hidratação, melzinho e guarda-volumes.", checkin_code: "EVT-IBI72K", going_count: 14, checked_in_count: 0 },
      { id: "de2", title: "Tenda Oficial · São Silvestre", event_type: "prova", event_date: "2026-12-31", start_time_label: "06:00", location_name: "Av. Paulista · Alt. MASP", tent_notes: "Foto oficial da equipe às 06:45.", checkin_code: "EVT-SS26SP", going_count: 22, checked_in_count: 5 }
    ];
    state.workouts = [
      { id: "dw1", athlete_user_id: "d1", athlete_name: "Camila Rocha", squad_label: "21K", scheduled_date: formatTodayIso(0), title: "Tiros 6×1000m (Z4)", primary_zone: "Z4", estimated_km: 8.5, status: "scheduled" },
      { id: "dw2", athlete_user_id: "d2", athlete_name: "Rafael Mendes", squad_label: "10K", scheduled_date: formatTodayIso(1), title: "Limiar 20' (Z4)", primary_zone: "Z4", estimated_km: 9.0, status: "scheduled" },
      { id: "dw3", athlete_user_id: "d3", athlete_name: "Juliana Alves", squad_label: "5K", scheduled_date: formatTodayIso(1), title: "Rodagem Base Z2", primary_zone: "Z2", estimated_km: 5.5, status: "scheduled" },
      { id: "dw4", athlete_user_id: "d4", athlete_name: "Bruno Carvalho", squad_label: "42K", scheduled_date: formatTodayIso(2), title: "Progressivo 14 km", primary_zone: "Z3", estimated_km: 14.0, status: "scheduled" },
      { id: "dw5", athlete_user_id: "d5", athlete_name: "Larissa Souza", squad_label: "Iniciantes", scheduled_date: formatTodayIso(3), title: "Caminhada + Trote 30'", primary_zone: "Z2", estimated_km: 3.8, status: "scheduled" },
      { id: "dw6", athlete_user_id: "d4", athlete_name: "Bruno Carvalho", squad_label: "42K", scheduled_date: formatTodayIso(5), title: "Longão 24 km (Maratona)", primary_zone: "Z2", estimated_km: 24.0, status: "scheduled" }
    ];
    const demoMonth = currentMonthIso();
    const demoPix = buildPixBrCode({ key: "exemplo@exemplo.invalid", beneficiary: "RALMO DEMO CLUB", city: "SAO PAULO", amountReais: 150, txid: `RALMO${demoMonth.replace("-", "")}` });
    state.assessoria.branding.pix = { key: "exemplo@exemplo.invalid", beneficiary: "RALMO DEMO CLUB", city: "SAO PAULO", defaultFee: 150, dueDay: 10 };
    state.invoices = [
      { id: "di1", athlete_user_id: "d1", athlete_name: "Camila Rocha", reference_month: demoMonth, amount_cents: 15000, due_date: `${demoMonth}-10`, status: "paid", pix_payload: demoPix },
      { id: "di2", athlete_user_id: "d2", athlete_name: "Rafael Mendes", reference_month: demoMonth, amount_cents: 15000, due_date: `${demoMonth}-10`, status: "pending", pix_payload: demoPix },
      { id: "di3", athlete_user_id: "d3", athlete_name: "Juliana Alves", reference_month: demoMonth, amount_cents: 15000, due_date: `${demoMonth}-10`, status: "paid", pix_payload: demoPix },
      { id: "di4", athlete_user_id: "d4", athlete_name: "Bruno Carvalho", reference_month: demoMonth, amount_cents: 18000, due_date: `${demoMonth}-05`, status: "overdue", pix_payload: buildPixBrCode({ key: "exemplo@exemplo.invalid", beneficiary: "RALMO DEMO CLUB", city: "SAO PAULO", amountReais: 180, txid: `RALMO${demoMonth.replace("-", "")}B` }) },
      { id: "di5", athlete_user_id: "d5", athlete_name: "Larissa Souza", reference_month: demoMonth, amount_cents: 15000, due_date: `${demoMonth}-10`, status: "pending", pix_payload: demoPix }
    ];
    $("assDemoBanner").hidden = false;
    $("assSetupSection").hidden = true;
    $("assCockpit").hidden = false;
    renderAll();
  }

  function showSetupForm() {
    $("assDemoBanner").hidden = true;
    $("assCockpit").hidden = true;
    $("assSetupSection").hidden = false;
  }

  async function loadRealAssessoria() {
    const uid = state.session.user.id;
    const memberships = await apiFetch(
      `/rest/v1/assessoria_members?user_id=eq.${encodeURIComponent(uid)}&status=eq.active&role=in.(owner,head_coach,assistant_coach)&select=assessoria_id,role,assessorias(*)&limit=1`
    );

    if (!Array.isArray(memberships) || memberships.length === 0 || !memberships[0].assessorias) {
      showSetupForm();
      return;
    }

    state.isDemo = false;
    state.assessoria = memberships[0].assessorias;
    $("assDemoBanner").hidden = true;
    $("assSetupSection").hidden = true;
    $("assCockpit").hidden = false;

    await refreshRealData();
    renderAll();
  }

  async function refreshRealData() {
    const aid = state.assessoria.id;
    const [members, staffRows] = await Promise.all([
      apiFetch(
        `/rest/v1/assessoria_members?assessoria_id=eq.${encodeURIComponent(aid)}&status=eq.active&role=eq.athlete&select=user_id,display_name,squad_label,assigned_coach_id,share_telemetry_consent,joined_at`
      ),
      apiFetch("/rest/v1/rpc/list_assessoria_staff", {
        method: "POST",
        body: JSON.stringify({ p_assessoria_id: aid })
      }).catch(() => [])
    ]);
    state.staff = Array.isArray(staffRows) ? staffRows : [];
    const athleteIds = (members || []).map((m) => m.user_id);

    let profilesMap = {};
    let sessionsByUser = {};
    let checkinsBySession = {};
    let workoutsByUser = {};
    const fortyTwoDaysAgoMs = Date.now() - 42 * 86400000;

    if (athleteIds.length > 0) {
      const idList = athleteIds.map((id) => encodeURIComponent(id)).join(",");
      const [profiles, sessions, checkins, workouts] = await Promise.all([
        apiFetch(`/rest/v1/athlete_profiles?user_id=in.(${idList})&select=user_id,vdot,max_hr,resting_hr`).catch(() => []),
        apiFetch(`/rest/v1/run_sessions?user_id=in.(${idList})&started_at_ms=gte.${fortyTwoDaysAgoMs}&order=started_at_ms.desc&limit=500`).catch(() => []),
        apiFetch(`/rest/v1/post_run_checkins?user_id=in.(${idList})&limit=120`).catch(() => []),
        apiFetch(`/rest/v1/prescribed_workouts?assessoria_id=eq.${encodeURIComponent(aid)}&status=in.(scheduled,softened)&order=scheduled_date.asc&limit=200`).catch(() => [])
      ]);

      (profiles || []).forEach((p) => { profilesMap[p.user_id] = p; });
      (checkins || []).forEach((c) => { checkinsBySession[`${c.user_id}:${c.session_id}`] = c; });
      (sessions || []).forEach((s) => {
        if (!sessionsByUser[s.user_id]) sessionsByUser[s.user_id] = [];
        sessionsByUser[s.user_id].push(s);
      });
      (workouts || []).forEach((w) => {
        if (!workoutsByUser[w.athlete_user_id]) workoutsByUser[w.athlete_user_id] = [];
        workoutsByUser[w.athlete_user_id].push(w);
      });
    }

    const weekAgoMs = Date.now() - 7 * 86400000;
    state.roster = (members || []).map((m) => {
      const consent = Boolean(m.share_telemetry_consent);
      const prof = profilesMap[m.user_id] || null;
      const runs = sessionsByUser[m.user_id] || [];
      const latestRun = runs[0] || null;
      const latestCheckin = latestRun ? checkinsBySession[`${m.user_id}:${latestRun.id}`] : null;
      const weekSessions = runs.filter((r) => r.started_at_ms >= weekAgoMs);
      const weeklyKm = consent
        ? Math.round(
            weekSessions
              .filter((r) => isRunningSport(r.sport_type))
              .reduce((acc, r) => acc + (r.distance_meters || 0) / 1000, 0) * 10
          ) / 10
        : null;
      const weeklySessions = consent ? weekSessions.length : null;
      const compliance = consent && latestRun && latestRun.zone_compliance_percent != null
        ? latestRun.zone_compliance_percent
        : null;
      const pain = latestCheckin ? Number(latestCheckin.pain_level || 0) : 0;
      const rpe = latestCheckin ? Number(latestCheckin.rpe || 0) : 0;

      let light = "green";
      let reason = consent ? "Evolução consistente dentro do planejado" : "Aguardando opt-in LGPD no app";
      if (consent) {
        if (pain >= 2 || (compliance != null && compliance < 65) || rpe >= 9) {
          light = "red";
          reason = pain >= 2 ? "Dor reportada no check-in pós-treino" : "Aderência baixa ou esforço muito alto no último treino";
        } else if (pain === 1 || (compliance != null && compliance < 82) || rpe >= 8) {
          light = "yellow";
          reason = pain === 1 ? "Incômodo leve reportado" : "Vale observar carga e recuperação";
        }
      }

      const nextW = (workoutsByUser[m.user_id] || [])[0] || null;
      return {
        user_id: m.user_id,
        display_name: m.display_name || "Atleta",
        squad_label: m.squad_label || "Geral",
        assigned_coach_id: m.assigned_coach_id || "",
        consent,
        vdot: prof ? Number(prof.vdot) : null,
        max_hr: prof ? prof.max_hr : null,
        resting_hr: prof ? prof.resting_hr : null,
        weekly_km: weeklyKm,
        weekly_sessions: weeklySessions,
        compliance,
        traffic_light: light,
        reason,
        next_workout_id: nextW ? nextW.id : null,
        next_workout_title: nextW ? nextW.title : null,
        runs42d: runs,
        runs: runs.slice(0, 8).map((r) => ({
          id: r.id,
          sport_type: r.sport_type || "ROAD_RUN",
          title: r.title,
          date: new Date(r.started_at_ms).toLocaleDateString("pt-BR"),
          km: Math.round((r.distance_meters || 0) / 100) / 10,
          pace: formatMetricForRun(r),
          hr: r.avg_heart_rate_bpm || "--",
          compliance: r.zone_compliance_percent,
          grade: r.guardian_grade_pt || "Sincronizado"
        })),
        route: []
      };
    });

    const fbRows = await apiFetch(
      `/rest/v1/workout_feedback?assessoria_id=eq.${encodeURIComponent(aid)}&order=created_at.desc&limit=40`
    ).catch(() => []);
    const rosterById = {};
    state.roster.forEach((a) => { rosterById[a.user_id] = a; });

    state.inbox = (fbRows || []).map((f) => ({
      id: f.id,
      athlete_name: rosterById[f.athlete_user_id]?.display_name || "Atleta",
      squad: rosterById[f.athlete_user_id]?.squad_label || "Geral",
      workout_title: f.session_id ? `Sessão ${f.session_id.slice(0, 8)}` : "Treino prescrito",
      when: new Date(f.created_at).toLocaleDateString("pt-BR"),
      compliance_percent: f.compliance_percent,
      rpe: f.rpe,
      pain_level: f.pain_level,
      traffic_light: f.traffic_light || "green",
      athlete_comment: f.athlete_comment || "Sem observação registrada.",
      coach_comment: f.coach_comment || ""
    }));

    const calFrom = formatTodayIso(-14);
    const calTo = formatTodayIso(42);
    const [anamRows, eventRows, calWorkoutRows, invoiceRows] = await Promise.all([
      apiFetch(`/rest/v1/athlete_anamnesis?assessoria_id=eq.${encodeURIComponent(aid)}`).catch(() => []),
      apiFetch(`/rest/v1/team_events?assessoria_id=eq.${encodeURIComponent(aid)}&order=event_date.asc&limit=40`).catch(() => []),
      apiFetch(`/rest/v1/prescribed_workouts?assessoria_id=eq.${encodeURIComponent(aid)}&scheduled_date=gte.${calFrom}&scheduled_date=lte.${calTo}&order=scheduled_date.asc&limit=200`).catch(() => []),
      apiFetch(`/rest/v1/athlete_invoices?assessoria_id=eq.${encodeURIComponent(aid)}&order=due_date.desc&limit=120`).catch(() => [])
    ]);
    state.workouts = (calWorkoutRows || []).map((w) => ({
      id: w.id,
      athlete_user_id: w.athlete_user_id,
      athlete_name: rosterById[w.athlete_user_id]?.display_name || "Atleta",
      squad_label: rosterById[w.athlete_user_id]?.squad_label || "Geral",
      scheduled_date: w.scheduled_date,
      title: w.title,
      focus_label: w.focus_label || "Treino prescrito",
      primary_zone: w.primary_zone || "Z2",
      estimated_km: Number(w.estimated_km || 0),
      estimated_min: Number(w.estimated_min || 30),
      coach_note_pt: w.coach_note_pt || null,
      sport_type: w.sport_type || "ROAD_RUN",
      sport_extras: w.sport_extras || {},
      steps_json: w.steps_json || [],
      status: w.status || "scheduled"
    }));
    state.invoices = (invoiceRows || []).map((inv) => ({
      id: inv.id,
      athlete_user_id: inv.athlete_user_id,
      athlete_name: rosterById[inv.athlete_user_id]?.display_name || "Atleta",
      reference_month: inv.reference_month,
      amount_cents: Number(inv.amount_cents || 0),
      due_date: inv.due_date,
      status: inv.status || "pending",
      pix_payload: inv.pix_payload || null,
      paid_at: inv.paid_at || null
    }));
    const anamMap = {};
    (anamRows || []).forEach((a) => { anamMap[a.user_id] = a; });
    state.health = state.roster.map((r) => {
      const a = anamMap[r.user_id] || {};
      return {
        user_id: r.user_id,
        display_name: r.display_name,
        parq_cleared: Boolean(a.parq_cleared),
        emergency_contact_name: a.emergency_contact_name || "—",
        emergency_contact_phone: a.emergency_contact_phone || "—",
        medical_cert_status: a.medical_cert_status || "missing",
        medical_cert_expires_at: a.medical_cert_expires_at || null,
        medical_cert_path: a.medical_cert_path || null
      };
    });

    const eventIds = (eventRows || []).map((e) => e.id);
    let checkinsByEvent = {};
    if (eventIds.length > 0) {
      const ciRows = await apiFetch(
        `/rest/v1/team_event_checkins?event_id=in.(${eventIds.map(encodeURIComponent).join(",")})&select=event_id,rsvp_status,checked_in_at`
      ).catch(() => []);
      (ciRows || []).forEach((ci) => {
        if (!checkinsByEvent[ci.event_id]) checkinsByEvent[ci.event_id] = { going: 0, checkedIn: 0 };
        if (ci.rsvp_status === "going") checkinsByEvent[ci.event_id].going++;
        if (ci.checked_in_at) checkinsByEvent[ci.event_id].checkedIn++;
      });
    }
    state.events = (eventRows || []).map((ev) => ({
      id: ev.id,
      title: ev.title,
      event_type: ev.event_type,
      event_date: ev.event_date,
      start_time_label: ev.start_time_label || "06:30",
      location_name: ev.location_name,
      tent_notes: ev.tent_notes || "",
      checkin_code: ev.checkin_code,
      going_count: checkinsByEvent[ev.id]?.going || 0,
      checked_in_count: checkinsByEvent[ev.id]?.checkedIn || 0
    }));
  }

  function formatPace(sec) {
    const s = Math.round(Number(sec) || 0);
    if (s <= 0 || s > 3599) return "--:--";
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function renderAll() {
    renderHeader();
    renderRoster();
    renderBuilderPresets();
    renderBuilderBlocks();
    renderAthleteSelect();
    renderInbox();
    renderHealth();
    renderEvents();
    renderCalendar();
    renderFinance();
    renderSettings();
  }

  function currentMonthIso() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  function shiftDateIso(dateIso, deltaDays) {
    const parts = String(dateIso || "").split("-").map(Number);
    if (parts.length !== 3) return dateIso;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    d.setDate(d.getDate() + deltaDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function formatBrl(cents) {
    const v = (Number(cents) || 0) / 100;
    return `R$ ${v.toFixed(2).replace(".", ",")}`;
  }

  function formatMonthBr(ym) {
    const parts = String(ym || "").split("-");
    return parts.length === 2 ? `${parts[1]}/${parts[0]}` : String(ym || "");
  }

  function asciiClean(str, maxLen) {
    return String(str || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z0-9 \-]/g, "")
      .trim()
      .toUpperCase()
      .slice(0, maxLen);
  }

  function pixTlv(id, value) {
    const s = String(value || "");
    return `${id}${String(s.length).padStart(2, "0")}${s}`;
  }

  function crc16Ccitt(payload) {
    let crc = 0xFFFF;
    for (let i = 0; i < payload.length; i++) {
      crc ^= (payload.charCodeAt(i) << 8);
      for (let j = 0; j < 8; j++) {
        crc = (crc & 0x8000) ? (((crc << 1) ^ 0x1021) & 0xFFFF) : ((crc << 1) & 0xFFFF);
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
  }

  function buildPixBrCode({ key, beneficiary, city, amountReais, txid }) {
    const cleanKey = String(key || "").trim();
    if (!cleanKey) return "";
    const merchName = asciiClean(beneficiary || "RALMO ASSESSORIA", 25) || "ASSESSORIA";
    const merchCity = asciiClean(city || "BRASIL", 15) || "BRASIL";
    const cleanTxid = String(txid || "RALMO").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 25) || "RALMO";
    const amt = Number(amountReais);
    const gui = pixTlv("00", "br.gov.bcb.pix");
    const keyField = pixTlv("01", cleanKey);
    const merchantInfo = pixTlv("26", gui + keyField);
    const body = [
      pixTlv("00", "01"),
      merchantInfo,
      pixTlv("52", "0000"),
      pixTlv("53", "986"),
      amt > 0 ? pixTlv("54", amt.toFixed(2)) : "",
      pixTlv("58", "BR"),
      pixTlv("59", merchName),
      pixTlv("60", merchCity),
      pixTlv("62", pixTlv("05", cleanTxid)),
      "6304"
    ].join("");
    return body + crc16Ccitt(body);
  }

  function getMondayOfWeek(offsetWeeks) {
    const now = new Date();
    const day = now.getDay(); // 0=Dom
    const diff = day === 0 ? -6 : 1 - day;
    const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff + (offsetWeeks || 0) * 7);
    return mon;
  }

  function renderCalendar() {
    const grid = $("calendarGrid");
    if (!grid) return;
    const mon = getMondayOfWeek(state.calWeekOffset);
    const dayNames = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    const todayIso = formatTodayIso(0);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      days.push({ label: dayNames[i], ddmm: `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`, iso });
    }
    if ($("calRangeLabel")) {
      $("calRangeLabel").textContent = `${days[0].ddmm} – ${days[6].ddmm}`;
    }
    const filter = state.calSquadFilter || "all";
    const items = (state.workouts || []).filter((w) => filter === "all" || w.squad_label === filter);

    grid.innerHTML = days.map((day) => {
      const dayItems = items.filter((w) => w.scheduled_date === day.iso);
      const cardsHtml = dayItems.length
        ? dayItems.map((w) => {
            const zColor = ZONE_COLORS[w.primary_zone] || "#FF4A26";
            const sm = sportMetaOf(w.sport_type);
            return `
              <article class="ass-cal-card" draggable="true" data-workout-id="${esc(w.id)}" style="border-left-color:${zColor};">
                <div style="display:flex;justify-content:space-between;gap:4px;align-items:center;">
                  <span class="sport-badge ${sm.cls}" style="font-size:0.58rem;padding:1px 6px;">${esc(sm.label)}</span>
                </div>
                <div class="ass-cal-card-title">${esc(w.title)}</div>
                <div class="ass-cal-card-meta">${esc(w.athlete_name)} · ${esc(w.squad_label)} · ${esc(w.primary_zone)}</div>
                <div class="ass-cal-card-actions">
                  <button class="ass-cal-mini-btn" type="button" data-cal-action="move" data-id="${esc(w.id)}" data-delta="-1" title="Adiar -1 dia">-1d</button>
                  <button class="ass-cal-mini-btn" type="button" data-cal-action="move" data-id="${esc(w.id)}" data-delta="1" title="Mover +1 dia">+1d</button>
                  <button class="ass-cal-mini-btn" type="button" data-cal-action="clone" data-id="${esc(w.id)}" title="Clonar para +7 dias">+7d</button>
                  <button class="ass-cal-mini-btn is-danger" type="button" data-cal-action="delete" data-id="${esc(w.id)}" title="Remover">×</button>
                </div>
              </article>
            `;
          }).join("")
        : `<div class="ass-cal-empty">Solte um treino aqui</div>`;
      return `
        <div class="ass-cal-col ${day.iso === todayIso ? "is-today" : ""}" data-cal-date="${day.iso}">
          <div class="ass-cal-col-head">
            <span class="ass-cal-day">${day.label}</span>
            <span class="ass-cal-date">${day.ddmm}</span>
          </div>
          ${cardsHtml}
        </div>
      `;
    }).join("");
  }

  async function moveCalendarWorkout(workoutId, targetDateIso) {
    const w = state.workouts.find((x) => x.id === workoutId);
    if (!w || !targetDateIso || w.scheduled_date === targetDateIso) return;
    if (state.isDemo) {
      w.scheduled_date = targetDateIso;
      renderCalendar();
      showToast(`Treino movido para ${targetDateIso} (Demo).`);
      return;
    }
    try {
      await apiFetch(`/rest/v1/prescribed_workouts?id=eq.${encodeURIComponent(workoutId)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ scheduled_date: targetDateIso })
      });
      w.scheduled_date = targetDateIso;
      renderCalendar();
      showToast(`Treino reagendado para ${targetDateIso}!`);
    } catch (err) {
      showToast(`Erro ao mover treino: ${err.message}`, true);
    }
  }

  async function cloneCalendarWorkout(workoutId) {
    const w = state.workouts.find((x) => x.id === workoutId);
    if (!w) return;
    const nextDate = shiftDateIso(w.scheduled_date, 7);
    if (state.isDemo) {
      state.workouts.push(Object.assign({}, w, { id: `dw_${Date.now()}`, scheduled_date: nextDate, status: "scheduled" }));
      renderCalendar();
      showToast(`Treino clonado para ${nextDate} (Demo).`);
      return;
    }
    try {
      const payload = {
        assessoria_id: state.assessoria.id,
        coach_user_id: state.session.user.id,
        athlete_user_id: w.athlete_user_id,
        scheduled_date: nextDate,
        title: w.title,
        focus_label: w.focus_label || "Treino prescrito",
        primary_zone: w.primary_zone || "Z2",
        estimated_km: w.estimated_km || 5,
        estimated_min: w.estimated_min || 30,
        coach_note_pt: w.coach_note_pt || null,
        sport_type: w.sport_type || "ROAD_RUN",
        sport_extras: w.sport_extras || {},
        steps_json: w.steps_json || [],
        status: "scheduled"
      };
      const rows = await apiFetch("/rest/v1/prescribed_workouts", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(payload)
      });
      const created = Array.isArray(rows) ? rows[0] : rows;
      state.workouts.push(Object.assign({}, w, { id: created.id, scheduled_date: nextDate, status: "scheduled" }));
      renderCalendar();
      showToast(`Treino clonado para ${nextDate}!`);
    } catch (err) {
      showToast(`Erro ao clonar treino: ${err.message}`, true);
    }
  }

  async function deleteCalendarWorkout(workoutId) {
    const w = state.workouts.find((x) => x.id === workoutId);
    if (!w) return;
    if (state.isDemo) {
      state.workouts = state.workouts.filter((x) => x.id !== workoutId);
      renderCalendar();
      showToast("Treino removido (Demo).");
      return;
    }
    try {
      await apiFetch(`/rest/v1/prescribed_workouts?id=eq.${encodeURIComponent(workoutId)}`, {
        method: "DELETE",
        headers: { Prefer: "return=minimal" }
      });
      state.workouts = state.workouts.filter((x) => x.id !== workoutId);
      renderCalendar();
      showToast("Treino removido.");
    } catch (err) {
      showToast(`Erro ao remover treino: ${err.message}`, true);
    }
  }

  function invoiceStatusMeta(status) {
    if (status === "paid") return { label: "Pago", cls: "is-green" };
    if (status === "overdue") return { label: "Atrasado", cls: "is-red" };
    if (status === "waived") return { label: "Isento", cls: "is-yellow" };
    if (status === "canceled") return { label: "Cancelado", cls: "is-yellow" };
    return { label: "Em aberto", cls: "is-yellow" };
  }

  function renderFinance() {
    const kpiEl = $("financeKpis");
    const listEl = $("invoicesList");
    if (!kpiEl || !listEl) return;

    const pixCfg = (state.assessoria && state.assessoria.branding && state.assessoria.branding.pix) || {};
    if ($("pixKey") && !$("pixKey").value) $("pixKey").value = pixCfg.key || "";
    if ($("pixBeneficiary") && !$("pixBeneficiary").value) $("pixBeneficiary").value = pixCfg.beneficiary || state.assessoria?.name || "";
    if ($("pixCity") && !$("pixCity").value) $("pixCity").value = pixCfg.city || (state.assessoria?.city_state || "BRASIL").split(",")[0];
    if ($("pixDefaultFee") && pixCfg.defaultFee) $("pixDefaultFee").value = Number(pixCfg.defaultFee).toFixed(2);
    if ($("pixDueDay") && pixCfg.dueDay) $("pixDueDay").value = String(pixCfg.dueDay);
    if ($("pixMonth") && !$("pixMonth").value) $("pixMonth").value = currentMonthIso();

    const invs = state.invoices || [];
    const paidCents = invs.filter((i) => i.status === "paid").reduce((s, i) => s + i.amount_cents, 0);
    const pendingCents = invs.filter((i) => i.status === "pending").reduce((s, i) => s + i.amount_cents, 0);
    const overdueCents = invs.filter((i) => i.status === "overdue").reduce((s, i) => s + i.amount_cents, 0);
    const activeTotal = invs.filter((i) => i.status !== "waived" && i.status !== "canceled").length;
    const paidCount = invs.filter((i) => i.status === "paid").length;
    const rate = activeTotal > 0 ? Math.round((paidCount / activeTotal) * 100) : 0;

    kpiEl.innerHTML = `
      <div class="ass-fin-kpi"><span>Recebido</span><strong class="is-volt">${formatBrl(paidCents)}</strong></div>
      <div class="ass-fin-kpi"><span>Em aberto</span><strong>${formatBrl(pendingCents)}</strong></div>
      <div class="ass-fin-kpi"><span>Atrasado</span><strong class="is-coral">${formatBrl(overdueCents)}</strong></div>
      <div class="ass-fin-kpi"><span>Adimplência</span><strong>${rate}%</strong></div>
    `;

    if (invs.length === 0) {
      listEl.innerHTML = `<div class="ass-empty">Nenhuma cobrança gerada ainda. Configure sua chave Pix e clique em "Gerar cobranças do mês".</div>`;
      return;
    }

    listEl.innerHTML = invs.map((inv) => {
      const meta = invoiceStatusMeta(inv.status);
      const waText = encodeURIComponent(
        `Olá ${inv.athlete_name}! Segue a mensalidade de ${formatMonthBr(inv.reference_month)} da ${state.assessoria?.name || "assessoria"} (${formatBrl(inv.amount_cents)}, venc. ${inv.due_date}).` +
        (inv.pix_payload ? `\n\nPix Copia e Cola:\n${inv.pix_payload}` : "")
      );
      return `
        <div class="ass-fin-row">
          <div>
            <strong>${esc(inv.athlete_name)}</strong>
            <span class="ass-light-pill ${meta.cls}" style="margin-left:8px;">${esc(meta.label)}</span>
            <div class="ass-fin-row-meta mono">${esc(formatMonthBr(inv.reference_month))} · ${formatBrl(inv.amount_cents)} · Venc. ${esc(inv.due_date)}</div>
          </div>
          <div class="ass-fin-row-actions">
            ${inv.status !== "paid" ? `<button class="btn btn-coral btn-sm" type="button" data-inv-action="paid" data-id="${esc(inv.id)}">Marcar pago</button>` : ""}
            ${inv.invoice_url ? `<a class="btn btn-outline btn-sm" href="${esc(inv.invoice_url)}" target="_blank" rel="noopener noreferrer">Abrir Boleto/Link</a>` : (inv.status !== "paid" ? `<button class="btn btn-outline btn-sm" type="button" data-inv-action="asaas-charge" data-id="${esc(inv.id)}">Emitir Asaas</button>` : "")}
            ${inv.pix_payload ? `<button class="btn btn-outline btn-sm" type="button" data-inv-action="copy-pix" data-id="${esc(inv.id)}">Copiar Pix</button>` : ""}
            <a class="btn btn-outline btn-sm" href="https://wa.me/?text=${waText}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
            ${inv.status !== "waived" && inv.status !== "paid" ? `<button class="btn btn-outline btn-sm" type="button" data-inv-action="waived" data-id="${esc(inv.id)}">Isentar</button>` : ""}
          </div>
        </div>
      `;
    }).join("");
  }

  async function savePixConfig() {
    const key = ($("pixKey").value || "").trim();
    const beneficiary = ($("pixBeneficiary").value || "").trim() || state.assessoria?.name || "ASSESSORIA";
    const city = ($("pixCity").value || "").trim() || "BRASIL";
    const defaultFee = Math.max(1, Number($("pixDefaultFee").value) || 150);
    const dueDay = Math.min(28, Math.max(1, Number($("pixDueDay").value) || 10));
    state.assessoria.branding = Object.assign({}, state.assessoria.branding, {
      pix: { key, beneficiary, city, defaultFee, dueDay }
    });
    if (state.isDemo) {
      showToast("Configuração Pix salva no modo Demo!");
      return;
    }
    try {
      await apiFetch(`/rest/v1/assessorias?id=eq.${encodeURIComponent(state.assessoria.id)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ branding: state.assessoria.branding })
      });
      showToast("Configuração Pix salva!");
    } catch (err) {
      showToast(`Erro ao salvar Pix: ${err.message}`, true);
    }
  }

  async function generateMonthlyInvoices() {
    const key = ($("pixKey").value || "").trim();
    const beneficiary = ($("pixBeneficiary").value || "").trim() || state.assessoria?.name || "ASSESSORIA";
    const city = ($("pixCity").value || "").trim() || "BRASIL";
    const fee = Math.max(1, Number($("pixDefaultFee").value) || 150);
    const dueDay = Math.min(28, Math.max(1, Number($("pixDueDay").value) || 10));
    const refMonth = ($("pixMonth").value || "").trim() || currentMonthIso();
    const dueDate = `${refMonth}-${String(dueDay).padStart(2, "0")}`;
    const amountCents = Math.round(fee * 100);
    const pixPayload = key ? buildPixBrCode({
      key,
      beneficiary,
      city,
      amountReais: fee,
      txid: `RALMO${refMonth.replace("-", "")}`
    }) : null;

    await savePixConfig();

    if (state.isDemo) {
      let created = 0;
      state.roster.forEach((a) => {
        const exists = state.invoices.some((i) => i.athlete_user_id === a.user_id && i.reference_month === refMonth);
        if (!exists) {
          state.invoices.unshift({
            id: `di_${Date.now()}_${created}`,
            athlete_user_id: a.user_id,
            athlete_name: a.display_name,
            reference_month: refMonth,
            amount_cents: amountCents,
            due_date: dueDate,
            status: "pending",
            pix_payload: pixPayload
          });
          created++;
        }
      });
      renderFinance();
      showToast(`${created} cobrança(s) gerada(s) para ${formatMonthBr(refMonth)} (Demo)!`);
      return;
    }

    try {
      const res = await apiFetch("/rest/v1/rpc/generate_monthly_invoices", {
        method: "POST",
        body: JSON.stringify({
          p_assessoria_id: state.assessoria.id,
          p_reference_month: refMonth,
          p_amount_cents: amountCents,
          p_due_date: dueDate,
          p_pix_payload: pixPayload
        })
      });
      await refreshRealData();
      renderFinance();
      showToast(`${res?.created_count || 0} cobrança(s) gerada(s) para ${formatMonthBr(refMonth)}!`);
    } catch (err) {
      showToast(`Erro ao gerar cobranças: ${err.message}`, true);
    }
  }

  async function updateInvoiceStatus(invoiceId, newStatus) {
    const inv = state.invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    const paidAt = newStatus === "paid" ? new Date().toISOString() : null;
    if (state.isDemo) {
      inv.status = newStatus;
      inv.paid_at = paidAt;
      renderFinance();
      showToast(`Cobrança de ${inv.athlete_name} atualizada (Demo).`);
      return;
    }
    try {
      await apiFetch(`/rest/v1/athlete_invoices?id=eq.${encodeURIComponent(invoiceId)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: newStatus, paid_at: paidAt, updated_at: new Date().toISOString() })
      });
      inv.status = newStatus;
      inv.paid_at = paidAt;
      renderFinance();
      showToast(`Status atualizado para ${invoiceStatusMeta(newStatus).label}!`);
    } catch (err) {
      showToast(`Erro ao atualizar cobrança: ${err.message}`, true);
    }
  }

  function certBadgeMeta(status) {
    if (status === "approved") return { label: "Válido", cls: "is-green" };
    if (status === "pending") return { label: "Aguardando aprovação", cls: "is-yellow" };
    if (status === "expired") return { label: "Vencido", cls: "is-red" };
    return { label: "Pendente", cls: "is-red" };
  }

  function buildQrSvg(code) {
    // Gerador real ISO/IEC 18004 (Byte mode, ECC Level M, versoes 1..3 -> ate 42 bytes, zero CDN externo)
    const text = String(code || "EVT-000000");
    const utf8 = typeof TextEncoder !== "undefined"
      ? Array.from(new TextEncoder().encode(text))
      : Array.from(unescape(encodeURIComponent(text))).map((c) => c.charCodeAt(0));
    const specs = [
      { ver: 1, size: 21, dataBytes: 16, eccBytes: 10, align: [] },
      { ver: 2, size: 25, dataBytes: 28, eccBytes: 16, align: [18] },
      { ver: 3, size: 29, dataBytes: 44, eccBytes: 26, align: [22] }
    ];
    const spec = specs.find((sp) => utf8.length <= sp.dataBytes - 2) || specs[2];
    const payloadBytes = utf8.slice(0, spec.dataBytes - 2);
    const size = spec.size;

    // 1. Codifica bitstream (Mode 0100 + length 8-bit + bytes + terminator + pad 0xEC/0x11)
    const bits = [];
    const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    pushBits(0b0100, 4);
    pushBits(payloadBytes.length, 8);
    payloadBytes.forEach((b) => pushBits(b, 8));
    const maxBits = spec.dataBytes * 8;
    pushBits(0, Math.min(4, maxBits - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      data.push(byte);
    }
    const pads = [0xEC, 0x11];
    for (let p = 0; data.length < spec.dataBytes; p++) data.push(pads[p & 1]);

    // 2. Reed-Solomon sobre GF(256) pol = 0x11D
    const exp = new Uint8Array(512);
    const log = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      exp[i] = x;
      log[x] = i;
      x = (x << 1) ^ (x & 0x80 ? 0x11D : 0);
    }
    for (let i = 255; i < 512; i++) exp[i] = exp[i - 255];
    const gfMul = (a, b) => (a === 0 || b === 0 ? 0 : exp[log[a] + log[b]]);
    let gen = [1];
    for (let i = 0; i < spec.eccBytes; i++) {
      const next = new Array(gen.length + 1).fill(0);
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= gfMul(gen[j], exp[i]);
      }
      gen = next;
    }
    const ecc = new Array(spec.eccBytes).fill(0);
    for (const d of data) {
      const factor = d ^ ecc[0];
      ecc.shift();
      ecc.push(0);
      for (let j = 0; j < spec.eccBytes; j++) ecc[j] ^= gfMul(gen[j + 1], factor);
    }
    const allBytes = data.concat(ecc);

    // 3. Monta matriz com finder, separadores, timing, alignment e dark module
    const mat = Array.from({ length: size }, () => Array(size).fill(null));
    const isFunc = Array.from({ length: size }, () => Array(size).fill(false));
    const setFunc = (r, c, v) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mat[r][c] = v;
        isFunc[r][c] = true;
      }
    };
    const drawFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const inCore = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setFunc(r0 + r, c0 + c, inCore && (border || center));
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }
    for (const center of spec.align) {
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(center + dr, center + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
    // Reserva format info + dark module
    for (let i = 0; i < 9; i++) {
      if (!isFunc[8][i]) setFunc(8, i, false);
      if (!isFunc[i][8]) setFunc(i, 8, false);
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, false);
      setFunc(size - 1 - i, 8, false);
    }
    setFunc(4 * spec.ver + 9, 8, true);

    // 4. Preenche dados em zigue-zague (mask 0: (r + c) % 2 === 0)
    const stream = [];
    allBytes.forEach((b) => pushBitsTo(stream, b, 8));
    function pushBitsTo(arr, val, n) { for (let i = n - 1; i >= 0; i--) arr.push((val >>> i) & 1); }
    let bi = 0;
    let up = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col -= 1;
      for (let step = 0; step < size; step++) {
        const r = up ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (isFunc[r][c]) continue;
          const raw = bi < stream.length ? stream[bi++] === 1 : false;
          const masked = ((r + c) % 2 === 0) ? !raw : raw;
          mat[r][c] = masked;
        }
      }
      up = !up;
    }

    // 5. Format Info BCH(15,5) para ECC M (00) + Mask 0 (000) XOR 0x5412
    const fmtData = (0b00 << 3) | 0b000;
    let rem = fmtData << 10;
    for (let i = 14; i >= 10; i--) {
      if (rem & (1 << i)) rem ^= 0x537 << (i - 10);
    }
    const fmt = ((fmtData << 10) | rem) ^ 0x5412;
    const fmtBit = (i) => ((fmt >>> i) & 1) === 1;
    // Copia 1 (ao redor do finder superior esquerdo)
    const coords1 = [
      [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
      [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
    ];
    coords1.forEach(([r, c], i) => { mat[r][c] = fmtBit(14 - i); });
    // Copia 2 (finder inferior esquerdo + superior direito)
    for (let i = 0; i < 7; i++) mat[size - 1 - i][8] = fmtBit(14 - i);
    for (let i = 0; i < 8; i++) mat[8][size - 8 + i] = fmtBit(7 - i);

    const quiet = 4;
    const total = size + quiet * 2;
    let rects = "";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (mat[r][c]) rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#0E1015"/>`;
      }
    }
    return `<svg viewBox="0 0 ${total} ${total}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#FFFFFF"/>${rects}</svg>`;
  }

  function renderHealth() {
    const kpiEl = $("healthKpis");
    const listEl = $("healthList");
    if (!listEl) return;
    const approved = state.health.filter((h) => h.medical_cert_status === "approved").length;
    const pending = state.health.filter((h) => h.medical_cert_status === "pending").length;
    const missing = state.health.length - approved - pending;
    if (kpiEl) {
      kpiEl.innerHTML = `<span>Válidos: <strong>${approved}</strong></span><span>Aprovar: <strong>${pending}</strong></span><span>Pendentes: <strong>${missing}</strong></span>`;
    }
    if (!state.health.length) {
      listEl.innerHTML = `<div class="ass-empty"><strong>Nenhum atleta cadastrado</strong><p>Assim que seus alunos entrarem com o código, o PAR-Q e atestado aparecem aqui.</p></div>`;
      return;
    }
    listEl.innerHTML = state.health.map((h) => {
      const meta = certBadgeMeta(h.medical_cert_status);
      return `
        <article class="ass-athlete-row ${meta.cls}">
          <div class="ass-athlete-main">
            <div class="ass-athlete-avatar">${esc(initials(h.display_name))}</div>
            <div class="ass-athlete-info">
              <div class="ass-athlete-top">
                <strong>${esc(h.display_name)}</strong>
                <span class="ass-light-pill ${meta.cls}">${esc(meta.label)}</span>
                <span class="ass-squad-pill">${h.parq_cleared ? "PAR-Q OK" : "PAR-Q Pendente"}</span>
              </div>
              <p class="ass-athlete-reason">Emergência: ${esc(h.emergency_contact_name)} · ${esc(h.emergency_contact_phone)}${h.medical_cert_expires_at ? ` · Validade: ${esc(h.medical_cert_expires_at)}` : ""}</p>
            </div>
          </div>
          <div></div>
          <div class="ass-athlete-actions">
            ${h.medical_cert_path ? `<button class="btn btn-outline btn-sm" type="button" data-health-action="signed-url" data-uid="${esc(h.user_id)}">Ver atestado (60s)</button>` : ""}
            ${h.medical_cert_status === "pending" ? `<button class="btn btn-coral btn-sm" type="button" data-health-action="approve" data-uid="${esc(h.user_id)}">Aprovar</button>` : ""}
          </div>
        </article>
      `;
    }).join("");
  }

  function renderEvents() {
    const el = $("eventsList");
    if (!el) return;
    if (!state.events.length) {
      el.innerHTML = `<div class="ass-empty"><strong>Sem eventos agendados</strong><p>Crie um longão ou ponto de tenda ao lado para gerar o QR de check-in.</p></div>`;
      return;
    }
    el.innerHTML = state.events.map((ev) => `
      <article class="ass-event-card">
        <div>
          <div class="ass-athlete-top">
            <strong>${esc(ev.title)}</strong>
            <span class="ass-squad-pill">${esc((ev.event_type || "longao").toUpperCase())}</span>
            <span class="ass-code-pill">${esc(ev.checkin_code)}</span>
          </div>
          <p class="ass-event-meta">${esc(ev.event_date)} · ${esc(ev.start_time_label)} · ${esc(ev.location_name)}</p>
          ${ev.tent_notes ? `<p class="ass-athlete-reason">${esc(ev.tent_notes)}</p>` : ""}
          <div class="ass-event-stats mono">
            <span>Confirmados: <strong>${ev.going_count}</strong></span>
            <span>Check-ins na tenda: <strong>${ev.checked_in_count}</strong></span>
          </div>
        </div>
        <div class="ass-event-actions">
          <div class="ass-qr-mini">${buildQrSvg(ev.checkin_code)}</div>
          <button class="btn btn-outline btn-sm" type="button" data-ev-action="copy" data-code="${esc(ev.checkin_code)}">Copiar</button>
          <button class="btn btn-coral btn-sm" type="button" data-ev-action="qr" data-id="${esc(ev.id)}">QR Tenda</button>
        </div>
      </article>
    `).join("");
  }

  function computeLoadSeries(athlete) {
    // 42 dias EWMA real por timestamp (started_at_ms) unificado entre TODOS os esportes
    const daily = new Array(42).fill(0);
    const seed = String(athlete.user_id || "a").split("").reduce((s, c) => s + c.charCodeAt(0), 0);
    const baseWeekly = athlete.weekly_km || 28;
    const nowMs = Date.now();
    if (state.isDemo) {
      for (let i = 0; i < 42; i++) {
        const wave = 0.72 + 0.38 * Math.sin((i + seed) * 0.45);
        const isRest = (i + seed) % 7 === 0 || (i + seed) % 7 === 3;
        daily[i] = isRest ? 0 : Math.round((baseWeekly / 4.2) * 10 * wave);
      }
    } else if (Array.isArray(athlete.runs42d)) {
      const maxHr = Math.max(150, Number(athlete.max_hr) || 190);
      const restHr = Math.max(35, Number(athlete.resting_hr) || 55);
      athlete.runs42d.forEach((r) => {
        const daysAgo = Math.floor((nowMs - Number(r.started_at_ms || 0)) / 86400000);
        if (daysAgo < 0 || daysAgo > 41) return;
        const idx = 41 - daysAgo;
        const durMin = Math.max(1, (Number(r.moving_ms || r.elapsed_ms) || 1800000) / 60000);
        const hr = Number(r.avg_heart_rate_bpm) || 0;
        const hrReserve = hr > restHr ? Math.min(1.0, Math.max(0.15, (hr - restHr) / Math.max(40, maxHr - restHr))) : 0.6;
        // TRIMP simplificado unificado para corrida, bike, natação, força e HIIT
        const trimp = Math.round(durMin * hrReserve * 1.45);
        daily[idx] += trimp;
      });
    }
    let ctl = state.isDemo ? 28 : Math.max(1, daily.slice(0, 14).reduce((a, b) => a + b, 0) / 14);
    let atl = ctl;
    const series = [];
    for (let i = 0; i < 42; i++) {
      const load = daily[i];
      ctl = ctl + (load - ctl) / 42;
      atl = atl + (load - atl) / 7;
      series.push({ day: i, ctl, atl, tsb: ctl - atl, acwr: atl / Math.max(ctl, 1) });
    }
    return series;
  }

  function renderLoadChart(athlete) {
    const chartEl = $("athleteLoadChart");
    const verdictEl = $("athleteLoadVerdict");
    if (!chartEl) return;
    const series = computeLoadSeries(athlete);
    const last = series[series.length - 1];
    const maxVal = Math.max(60, ...series.map((p) => Math.max(p.ctl, p.atl))) * 1.15;
    const w = 560;
    const h = 140;
    const pad = 12;
    const xOf = (i) => pad + (i / 41) * (w - pad * 2);
    const yOf = (v) => h - pad - (Math.max(0, v) / maxVal) * (h - pad * 2);
    const ctlPts = series.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.ctl).toFixed(1)}`).join(" ");
    const atlPts = series.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.atl).toFixed(1)}`).join(" ");
    const acwr = last.acwr;
    let verdict = `ACWR ${acwr.toFixed(2)} · Zona ideal`;
    let cls = "mono ass-load-verdict";
    if (acwr > 1.35) { verdict = `ACWR ${acwr.toFixed(2)} · Risco de sobrecarga`; cls += " is-risk"; }
    else if (acwr > 1.2) { verdict = `ACWR ${acwr.toFixed(2)} · Atenção`; cls += " is-warn"; }
    if (verdictEl) { verdictEl.textContent = verdict; verdictEl.className = cls; }
    chartEl.innerHTML = `
      <svg class="ass-load-svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
        <line x1="${pad}" y1="${yOf(maxVal * 0.5).toFixed(1)}" x2="${w - pad}" y2="${yOf(maxVal * 0.5).toFixed(1)}" stroke="rgba(148,163,184,0.22)" stroke-dasharray="4 4"/>
        <polyline fill="none" stroke="#26C6DA" stroke-width="2.5" points="${ctlPts}"/>
        <polyline fill="none" stroke="#FF4A26" stroke-width="2.5" points="${atlPts}"/>
      </svg>
      <div class="ass-load-legend mono">
        <span><i style="background:#26C6DA"></i>CTL (Base 42d): <strong>${last.ctl.toFixed(1)}</strong></span>
        <span><i style="background:#FF4A26"></i>ATL (Fadiga 7d): <strong>${last.atl.toFixed(1)}</strong></span>
        <span>TSB (Forma): <strong>${last.tsb >= 0 ? "+" : ""}${last.tsb.toFixed(1)}</strong></span>
      </div>
    `;
  }

  function renderHeader() {
    const a = state.assessoria;
    if (!a) return;
    const brandColor = safeHex(a.branding?.primaryColor);
    const badge = $("assBrandBadge");
    badge.textContent = initials(a.name);
    badge.style.background = brandColor;

    $("assTitle").textContent = a.name;
    const isPersonal = a.branding?.orgMode === "personal";
    $("assPlanBadge").textContent = state.isDemo ? (isPersonal ? "Demo · Personal" : "Demo") : `${isPersonal ? "PERSONAL · " : ""}${(a.plan_tier || "solo").toUpperCase()} · até ${a.max_athletes || 5}`;
    const rosterTabBtn = document.querySelector(".ass-tab[data-tab='roster']");
    if (rosterTabBtn) rosterTabBtn.textContent = isPersonal ? "Meus Alunos" : "Semáforo & Elenco";
    $("assCodePill").textContent = a.invite_code || "ASS-DEMO";
    const metaParts = [a.city_state || "Brasil"];
    if (a.cref) metaParts.push(`CREF ${a.cref}`);
    if (a.branding?.instagram) metaParts.push(`@${a.branding.instagram.replace(/^@+/, "")}`);
    $("assMeta").textContent = metaParts.join(" · ");

    const activeCount = state.roster.length;
    const comps = state.roster.filter((r) => r.compliance != null).map((r) => r.compliance);
    const avgComp = comps.length ? Math.round(comps.reduce((x, y) => x + y, 0) / comps.length) : 0;
    const alerts = state.roster.filter((r) => r.traffic_light === "red" || r.traffic_light === "yellow").length;
    const pendingInbox = state.inbox.filter((f) => !f.coach_comment).length;

    $("kpiAthletes").textContent = String(activeCount);
    $("kpiCompliance").textContent = comps.length ? `${avgComp}%` : "--";
    $("kpiAlerts").textContent = String(alerts);
    $("kpiInbox").textContent = String(pendingInbox);
    $("inboxCountBadge").textContent = String(pendingInbox);
  }

  function renderRoster() {
    const listEl = $("rosterList");
    if (!listEl) return;
    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.roster
      .filter((a) => state.squadFilter === "Todos" || a.squad_label === state.squadFilter)
      .filter((a) => !q || a.display_name.toLowerCase().includes(q) || a.reason.toLowerCase().includes(q))
      .sort((a, b) => lightMeta(a.traffic_light).rank - lightMeta(b.traffic_light).rank);

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="ass-empty"><strong>Nenhum atleta encontrado</strong><p>Compartilhe o código <code>${esc(state.assessoria?.invite_code || "")}</code> na aba Convite para adicionar alunos.</p></div>`;
      return;
    }

    listEl.innerHTML = filtered.map((a) => {
      const meta = lightMeta(a.traffic_light);
      const canSoften = a.traffic_light !== "green" && (a.next_workout_id || state.isDemo);
      return `
        <article class="ass-athlete-row ${meta.cls}" data-athlete-id="${esc(a.user_id)}">
          <div class="ass-athlete-main">
            <div class="ass-athlete-avatar">${esc(initials(a.display_name))}</div>
            <div class="ass-athlete-info">
              <div class="ass-athlete-top">
                <strong>${esc(a.display_name)}</strong>
                <span class="ass-squad-pill">${esc(a.squad_label)}</span>
                <span class="ass-light-pill ${meta.cls}">${meta.dot} ${esc(meta.label)}</span>
              </div>
              <p class="ass-athlete-reason">${esc(a.reason)}</p>
            </div>
          </div>
          <div class="ass-athlete-stats">
            <div><span>Semana</span><strong>${a.weekly_km != null ? `${a.weekly_km.toFixed(1).replace(".", ",")} km` : "—"}</strong></div>
            <div><span>Fôlego</span><strong>${a.vdot != null ? a.vdot.toFixed(1) : "—"}</strong></div>
            <div><span>Alvo</span><strong>${a.compliance != null ? `${a.compliance}%` : "—"}</strong></div>
          </div>
          <div class="ass-athlete-actions">
            ${canSoften ? `<button class="btn btn-outline btn-sm" type="button" data-action="soften" data-athlete-id="${esc(a.user_id)}">Aliviar treino</button>` : ""}
            <button class="btn btn-coral btn-sm" type="button" data-action="xray" data-athlete-id="${esc(a.user_id)}">Raio-X</button>
          </div>
        </article>
      `;
    }).join("");
  }

  function loadPreset(presetId) {
    const preset = WORKOUT_PRESETS.find((p) => p.id === presetId) || WORKOUT_PRESETS[0];
    state.activePresetId = preset.id;
    state.selectedSportType = preset.sportType || "ROAD_RUN";
    state.blocks = preset.blocks.map((b, i) => Object.assign({ id: `blk_${i}_${Date.now()}` }, b));
    state.strengthExercises = Array.isArray(preset.exercises)
      ? preset.exercises.map((ex, i) => Object.assign({ id: `ex_${i}_${Date.now()}` }, ex))
      : [{ id: `ex_0_${Date.now()}`, name: "Agachamento", sets: 3, reps: "10", load: "" }];
    if ($("wbSportType")) $("wbSportType").value = state.selectedSportType;
    if ($("wbTitle")) $("wbTitle").value = preset.title;
    if ($("wbCoachNote")) $("wbCoachNote").value = preset.note;
    renderBuilderPresets();
    renderBuilderBlocks();
    renderStrengthBox();
  }

  function renderStrengthBox() {
    const box = $("wbStrengthBox");
    const list = $("wbStrengthList");
    if (!box || !list) return;
    const show = isStrengthLikeSport(state.selectedSportType);
    box.hidden = !show;
    if (!show) return;
    list.innerHTML = state.strengthExercises.map((ex, idx) => `
      <div class="ass-strength-row" data-ex-idx="${idx}">
        <input type="text" data-ex-field="name" value="${esc(ex.name)}" placeholder="Exercício" />
        <input type="number" data-ex-field="sets" min="1" max="20" value="${Number(ex.sets) || 3}" placeholder="Séries" />
        <input type="text" data-ex-field="reps" value="${esc(ex.reps)}" placeholder="Reps" />
        <input type="text" data-ex-field="load" value="${esc(ex.load)}" placeholder="Carga" />
        <button class="icon-btn ass-del-btn" type="button" data-action="remove-ex" data-idx="${idx}" aria-label="Remover exercício">
          <svg class="ico ico-sm"><use href="#i-trash"/></svg>
        </button>
      </div>
    `).join("");
  }

  function renderBuilderPresets() {
    const row = $("presetRow");
    if (!row) return;
    row.innerHTML = WORKOUT_PRESETS.map((p) => `
      <button class="ass-chip ${p.id === state.activePresetId ? "is-active" : ""}" type="button" data-preset="${esc(p.id)}">${esc(p.label)}</button>
    `).join("");
  }

  function estimateTotals() {
    let totalSec = 0;
    let totalKm = 0;
    let maxZone = 1;
    state.blocks.forEach((b) => {
      const zNum = Number(String(b.targetZone).replace("Z", "")) || 2;
      if (zNum > maxZone) maxZone = zNum;
      const paceSec = zNum >= 5 ? 255 : zNum === 4 ? 280 : zNum === 3 ? 310 : zNum === 2 ? 345 : 395;
      if (b.mode === "dist") {
        const m = Math.max(100, Number(b.value) || 1000);
        totalKm += m / 1000;
        totalSec += (m / 1000) * paceSec;
      } else {
        const s = Math.max(15, Number(b.value) || 300);
        totalSec += s;
        totalKm += s / paceSec;
      }
    });
    return {
      minutes: Math.max(1, Math.round(totalSec / 60)),
      km: Math.round(totalKm * 10) / 10,
      primaryZone: `Z${Math.min(5, Math.max(1, maxZone))}`
    };
  }

  function renderBuilderBlocks() {
    const chart = $("wbChartPreview");
    const list = $("wbBlocksList");
    if (!chart || !list) return;

    chart.innerHTML = state.blocks.map((b) => {
      const w = b.mode === "dist" ? Math.max(1, (Number(b.value) || 1000) / 300) : Math.max(1, (Number(b.value) || 300) / 60);
      const h = ZONE_HEIGHTS[b.targetZone] || 54;
      const c = ZONE_COLORS[b.targetZone] || "#16A34A";
      return `<span class="ass-bar-seg" title="${esc(b.title)} (${esc(b.targetZone)})" style="flex:${w.toFixed(1)};height:${h}%;background:${c};"></span>`;
    }).join("");

    list.innerHTML = state.blocks.map((b, idx) => {
      const valDisplay = b.mode === "dist" ? Number(b.value) || 1000 : Math.round((Number(b.value) || 300) / 60);
      return `
        <div class="ass-block-row" data-idx="${idx}">
          <span class="ass-block-dot" style="background:${ZONE_COLORS[b.targetZone] || "#16A34A"};"></span>
          <input type="text" data-field="title" value="${esc(b.title)}" placeholder="Nome do bloco" />
          <select data-field="type">
            ${STEP_TYPES.map((t) => `<option value="${t.value}" ${b.type === t.value ? "selected" : ""}>${t.label}</option>`).join("")}
          </select>
          <select data-field="targetZone">
            ${["Z1", "Z2", "Z3", "Z4", "Z5"].map((z) => `<option value="${z}" ${b.targetZone === z ? "selected" : ""}>${z}</option>`).join("")}
          </select>
          <select data-field="mode">
            <option value="dur" ${b.mode === "dur" ? "selected" : ""}>min</option>
            <option value="dist" ${b.mode === "dist" ? "selected" : ""}>m</option>
          </select>
          <input type="number" class="ass-num-input" data-field="value" min="1" max="50000" value="${valDisplay}" />
          <button class="icon-btn ass-del-btn" type="button" data-action="remove-block" data-idx="${idx}" aria-label="Remover bloco">
            <svg class="ico ico-sm"><use href="#i-trash"/></svg>
          </button>
        </div>
      `;
    }).join("");

    const totals = estimateTotals();
    $("wbSummaryTitle").textContent = ($("wbTitle")?.value || "Treino sem título").trim();
    $("wbTotalMin").textContent = `${totals.minutes} min`;
    $("wbTotalKm").textContent = `${totals.km.toFixed(1).replace(".", ",")} km`;
    $("wbPrimaryZone").textContent = totals.primaryZone;
  }

  function renderAthleteSelect() {
    const sel = $("wbTargetAthlete");
    if (!sel) return;
    sel.innerHTML = state.roster.map((a) => `<option value="${esc(a.user_id)}">${esc(a.display_name)} (${esc(a.squad_label)})</option>`).join("");
  }

  function renderInbox() {
    const el = $("inboxList");
    if (!el) return;
    if (state.inbox.length === 0) {
      el.innerHTML = `<div class="ass-empty"><strong>Caixa zerada!</strong><p>Assim que seus alunos concluírem treinos e enviarem check-in, tudo aparece aqui.</p></div>`;
      return;
    }

    el.innerHTML = state.inbox.map((item, idx) => {
      const meta = lightMeta(item.traffic_light);
      const selected = idx === state.selectedInboxIdx;
      return `
        <article class="ass-inbox-card ${selected ? "is-selected" : ""}" data-inbox-idx="${idx}">
          <div class="ass-inbox-top">
            <div>
              <strong>${esc(item.athlete_name)}</strong>
              <span class="ass-squad-pill">${esc(item.squad)}</span>
              <span class="ass-muted"> · ${esc(item.workout_title)} · ${esc(item.when)}</span>
            </div>
            <span class="ass-light-pill ${meta.cls}">${meta.dot} ${item.compliance_percent != null ? `${item.compliance_percent}% alvo` : esc(meta.label)}</span>
          </div>
          <div class="ass-inbox-metrics mono">
            <span>Esforço (RPE): <strong>${item.rpe != null ? `${item.rpe}/10` : "—"}</strong></span>
            <span>Dor: <strong>${item.pain_level != null ? `${item.pain_level}/10` : "0/10"}</strong></span>
            ${item.coach_comment ? `<span class="ass-replied-tag">Respondido</span>` : ""}
          </div>
          <p class="ass-inbox-comment">"${esc(item.athlete_comment)}"</p>
          <div class="ass-reply-row">
            <input type="text" data-reply-input="${idx}" value="${esc(item.coach_comment)}" placeholder="Escreva seu retorno (vai direto pro app do aluno)..." />
            <button class="btn btn-coral btn-sm" type="button" data-action="send-reply" data-idx="${idx}">Enviar</button>
          </div>
        </article>
      `;
    }).join("");
  }

  function renderSettings() {
    const a = state.assessoria;
    if (!a) return;
    $("settingsInviteCode").textContent = a.invite_code;
    const inviteLink = `https://ralmo.com.br/c.html?code=${encodeURIComponent(a.invite_code)}`;
    const msg = encodeURIComponent(`Bora treinar com a ${a.name} no Ralmo! Abra o convite (Android ou iPhone): ${inviteLink} — código: ${a.invite_code}`);
    $("whatsappInviteLink").href = `https://wa.me/?text=${msg}`;

    $("brandName").value = a.name || "";
    $("brandCity").value = a.city_state || "";
    $("brandCref").value = a.cref || "";
    $("brandIg").value = (a.branding?.instagram || "").replace(/^@+/, "");
    $("brandColor").value = safeHex(a.branding?.primaryColor);
    const isPersonal = a.branding?.orgMode === "personal";
    $("orgModePersonal")?.classList.toggle("is-active", isPersonal);
    $("orgModeAssessoria")?.classList.toggle("is-active", !isPersonal);
    renderStaffList();
  }

  function roleLabel(role) {
    if (role === "owner") return "Proprietário";
    if (role === "head_coach") return "Head Coach";
    return "Treinador Assistente";
  }

  function renderStaffList() {
    const el = $("staffList");
    if (!el) return;
    if (!state.staff.length) {
      el.innerHTML = `<div class="ass-empty">Nenhum treinador listado ainda.</div>`;
      return;
    }
    el.innerHTML = state.staff.map((s) => `
      <div class="ass-staff-row">
        <div>
          <strong>${esc(s.display_name || "Treinador")}</strong>
          <div class="ass-muted" style="font-size:0.78rem;">${esc(roleLabel(s.role))}</div>
        </div>
        <span class="ass-squad-pill">${esc(s.status === "active" ? "Ativo" : s.status)}</span>
      </div>
    `).join("");
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll(".ass-tab").forEach((b) => {
      const active = b.dataset.tab === tab;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    ["roster", "builder", "inbox", "health", "events", "calendar", "finance", "settings"].forEach((id) => {
      const p = $(`panel-${id}`);
      if (p) p.hidden = id !== tab;
    });
    if (tab === "calendar") renderCalendar();
    if (tab === "finance") renderFinance();
  }

  async function softenAthleteWorkout(athleteId) {
    const athlete = state.roster.find((a) => a.user_id === athleteId);
    if (!athlete) return;
    if (state.isDemo) {
      athlete.traffic_light = "green";
      athlete.reason = "Treino suavizado para Rodagem Regenerativa Z2 (-25% volume)";
      athlete.next_workout_title = `${athlete.next_workout_title || "Treino"} (Leve)`;
      renderHeader();
      renderRoster();
      showToast(`Treino de ${athlete.display_name} suavizado para Z2 leve (Demo).`);
      return;
    }
    if (!athlete.next_workout_id) {
      showToast(`${athlete.display_name} ainda não tem treino futuro agendado para suavizar.`, true);
      return;
    }
    try {
      await apiFetch("/rest/v1/rpc/soften_prescribed_workout", {
        method: "POST",
        body: JSON.stringify({
          p_workout_id: athlete.next_workout_id,
          p_coach_note: "Hoje reduzimos o volume e mantivemos em Z2 leve para proteger sua recuperação."
        })
      });
      await refreshRealData();
      renderAll();
      showToast(`Treino de ${athlete.display_name} suavizado. O aluno verá ao atualizar o app.`);
    } catch (err) {
      showToast(`Erro ao suavizar treino: ${err.message}`, true);
    }
  }

  function openAthleteModal(athleteId) {
    const athlete = state.roster.find((a) => a.user_id === athleteId);
    if (!athlete) return;
    state.activeModalAthlete = athlete;
    const meta = lightMeta(athlete.traffic_light);
    $("athleteModalSquad").textContent = `Raio-X do Atleta · Turma ${athlete.squad_label}`;
    $("athleteModalTitle").textContent = athlete.display_name;
    $("athleteModalSub").textContent = athlete.reason;
    const lightEl = $("athleteModalLight");
    lightEl.className = `ass-light-pill ${meta.cls}`;
    lightEl.textContent = `${meta.dot} ${meta.label}`;
    if ($("athleteModalSquadSelect")) {
      $("athleteModalSquadSelect").value = athlete.squad_label || "Geral";
    }
    const coachSel = $("athleteModalCoachSelect");
    if (coachSel) {
      coachSel.innerHTML = `<option value="">Sem atribuição específica</option>` +
        state.staff.map((s) => `<option value="${esc(s.user_id)}">${esc(s.display_name)} (${esc(roleLabel(s.role))})</option>`).join("");
      coachSel.value = athlete.assigned_coach_id || "";
    }

    $("athleteModalKpis").innerHTML = `
      <div><span>Semanal</span><strong>${athlete.weekly_km != null ? `${athlete.weekly_km.toFixed(1).replace(".", ",")} km` : "—"}</strong></div>
      <div><span>Fôlego (VDOT)</span><strong>${athlete.vdot != null ? athlete.vdot.toFixed(1) : "—"}</strong></div>
      <div><span>FC Máx / Rep</span><strong>${athlete.max_hr ? `${athlete.max_hr}/${athlete.resting_hr || "--"}` : "—"}</strong></div>
      <div><span>Aderência</span><strong>${athlete.compliance != null ? `${athlete.compliance}%` : "—"}</strong></div>
    `;

    $("athleteModalRuns").innerHTML = athlete.runs.length
      ? athlete.runs.map((r) => {
          const sm = sportMetaOf(r.sport_type);
          const metricStr = sm.mode === "speed" || sm.mode === "swim" || sm.mode === "hr" ? esc(r.pace) : `${esc(r.pace)}`;
          return `
          <div class="ass-modal-run-row">
            <div><span class="sport-badge ${sm.cls}" style="margin-right:6px;">${esc(sm.label)}</span><strong>${esc(r.title)}</strong><span>${esc(r.date)} · ${esc(r.grade)}</span></div>
            <div class="mono"><strong>${r.km > 0 ? `${r.km} km` : "Indoor"}</strong> · ${metricStr} · ${esc(r.hr)} bpm</div>
          </div>`;
        }).join("")
      : `<p class="ass-muted">${athlete.consent ? "Nenhuma atividade sincronizada ainda." : "Este atleta ainda não autorizou o compartilhamento LGPD no app."}</p>`;

    $("athleteModal").classList.add("open");
    renderLoadChart(athlete);
    const hRec = state.health.find((x) => x.user_id === athlete.user_id);
    const hBox = $("athleteModalHealth");
    if (hBox) {
      const meta = certBadgeMeta(hRec ? hRec.medical_cert_status : "missing");
      hBox.innerHTML = `
        <span><strong>PAR-Q:</strong> ${hRec?.parq_cleared ? "Liberado" : "Pendente"} · <strong>Atestado:</strong> <span class="ass-light-pill ${meta.cls}">${esc(meta.label)}</span> · <strong>Emergência:</strong> ${esc(hRec?.emergency_contact_name || "—")} ${esc(hRec?.emergency_contact_phone || "")}</span>
        ${hRec?.medical_cert_path ? `<button class="btn btn-outline btn-sm" type="button" id="modalOpenCertBtn">Abrir atestado (60s)</button>` : ""}
      `;
      const btn = $("modalOpenCertBtn");
      if (btn) btn.addEventListener("click", () => openSignedMedicalDoc(hRec.medical_cert_path));
    }
    renderModalMap(athlete);
    if (!state.isDemo && athlete.consent && athlete.runs && athlete.runs.length > 0 && (!athlete.route || athlete.route.length < 2)) {
      const latestSessionId = athlete.runs[0].id;
      if (latestSessionId) {
        apiFetch(
          `/rest/v1/run_route_points?user_id=eq.${encodeURIComponent(athlete.user_id)}&session_id=eq.${encodeURIComponent(latestSessionId)}&select=latitude,longitude&order=timestamp_ms.asc&limit=200`
        ).then((pts) => {
          const coords = (pts || [])
            .filter((p) => p && Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude)))
            .map((p) => [Number(p.longitude), Number(p.latitude)]);
          if (coords.length >= 2 && state.activeModalAthlete?.user_id === athlete.user_id) {
            athlete.route = coords;
            renderModalMap(athlete);
          }
        }).catch(() => {});
      }
    }
  }

  async function openSignedMedicalDoc(path) {
    if (state.isDemo) {
      showToast("No modo real, abre o PDF/foto privado via URL assinada válida por 60 segundos.");
      return;
    }
    try {
      const data = await apiFetch(`/storage/v1/object/sign/medical-docs/${path.split("/").map(encodeURIComponent).join("/")}`, {
        method: "POST",
        body: JSON.stringify({ expiresIn: 60 })
      });
      const signed = data && data.signedURL ? `${SUPABASE_URL}/storage/v1${data.signedURL}` : null;
      if (signed) window.open(signed, "_blank", "noopener,noreferrer");
      else showToast("Não foi possível gerar o link temporário.", true);
    } catch (err) {
      showToast(`Erro ao abrir atestado: ${err.message}`, true);
    }
  }

  function renderModalMap(athlete) {
    const container = $("athleteModalMap");
    if (!container) return;
    if (state.mapInstance) {
      try { state.mapInstance.remove(); } catch {}
      state.mapInstance = null;
    }
    if (!athlete.route || athlete.route.length < 2 || typeof window.maplibregl === "undefined") {
      container.innerHTML = `<div class="ass-map-empty">Sem rota GPS recente disponível para visualização.</div>`;
      return;
    }
    container.innerHTML = "";
    const isLight = document.documentElement.dataset.theme === "light";
    const styleUrl = isLight
      ? "https://tiles.openfreemap.org/styles/positron"
      : "https://tiles.openfreemap.org/styles/dark";
    try {
      const map = new window.maplibregl.Map({
        container,
        style: styleUrl,
        center: athlete.route[0],
        zoom: 14,
        attributionControl: false
      });
      map.on("load", () => {
        map.addSource("route", {
          type: "geojson",
          data: { type: "Feature", geometry: { type: "LineString", coordinates: athlete.route } }
        });
        map.addLayer({
          id: "route-line",
          type: "line",
          source: "route",
          paint: { "line-color": safeHex(state.assessoria?.branding?.primaryColor), "line-width": 4 }
        });
        const bounds = athlete.route.reduce(
          (b, pt) => b.extend(pt),
          new window.maplibregl.LngLatBounds(athlete.route[0], athlete.route[0])
        );
        map.fitBounds(bounds, { padding: 28, duration: 0 });
      });
      state.mapInstance = map;
    } catch {
      container.innerHTML = `<div class="ass-map-empty">Mapa indisponível neste navegador.</div>`;
    }
  }

  function closeAthleteModal() {
    $("athleteModal").classList.remove("open");
    if (state.mapInstance) {
      try { state.mapInstance.remove(); } catch {}
      state.mapInstance = null;
    }
  }

  async function publishPrescribedWorkout() {
    const title = ($("wbTitle").value || "").trim();
    if (title.length < 2) {
      showToast("Dê um título curto para o treino.", true);
      return;
    }
    if (state.blocks.length === 0) {
      showToast("Adicione pelo menos 1 bloco ao treino.", true);
      return;
    }
    const scheduledDate = $("wbDate").value || formatTodayIso(0);
    const coachNote = ($("wbCoachNote").value || "").trim();
    const autoVdot = $("wbAutoVdot").checked;
    const targetType = $("wbTargetType").value;
    const squad = $("wbTargetSquad").value;
    const singleAthleteId = $("wbTargetAthlete").value;
    const totals = estimateTotals();

    let targets = state.roster;
    if (targetType === "squad") targets = state.roster.filter((a) => a.squad_label === squad);
    if (targetType === "athlete") targets = state.roster.filter((a) => a.user_id === singleAthleteId);

    if (targets.length === 0) {
      showToast("Nenhum atleta selecionado para receber este treino.", true);
      return;
    }

    if (state.isDemo) {
      showToast(`Treino "${title}" enviado para ${targets.length} atleta(s) no modo Demo!`);
      return;
    }

    try {
      const rows = targets.map((a) => {
        const paces = autoVdot && a.vdot ? calcVdotPaces(a.vdot) : null;
        const steps = state.blocks.map((b, i) => {
          const zPaces = paces ? paces[b.targetZone] : null;
          return {
            id: `s${i + 1}`,
            type: b.type,
            title: b.title || `Bloco ${i + 1}`,
            targetZone: b.targetZone,
            targetDurationSec: b.mode === "dur" ? Math.max(15, Number(b.value) || 300) : null,
            targetDistanceMeters: b.mode === "dist" ? Math.max(100, Number(b.value) || 1000) : null,
            targetPaceMinSecPerKm: zPaces ? zPaces[0] : null,
            targetPaceMaxSecPerKm: zPaces ? zPaces[1] : null,
            notesPt: i === 0 && coachNote ? coachNote : null
          };
        });
        return {
          assessoria_id: state.assessoria.id,
          athlete_user_id: a.user_id,
          coach_user_id: state.session.user.id,
          scheduled_date: scheduledDate,
          title,
          focus_label: `${sportMetaOf(state.selectedSportType).label} · ${totals.primaryZone}`,
          primary_zone: totals.primaryZone,
          estimated_km: isStrengthLikeSport(state.selectedSportType) ? 0 : totals.km,
          estimated_min: totals.minutes,
          coach_note_pt: coachNote || null,
          sport_type: state.selectedSportType || "ROAD_RUN",
          sport_extras: isStrengthLikeSport(state.selectedSportType)
            ? { exercises: state.strengthExercises.filter((ex) => (ex.name || "").trim()).map(({ name, sets, reps, load }) => ({ name: name.trim(), sets: Number(sets) || 3, reps: String(reps || "10"), load: String(load || "") })) }
            : {},
          steps_json: steps,
          status: "scheduled"
        };
      });

      await apiFetch("/rest/v1/prescribed_workouts", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify(rows)
      });
      await refreshRealData();
      renderAll();
      showToast(`Treino "${title}" enviado para ${targets.length} atleta(s)!`);
    } catch (err) {
      showToast(`Falha ao prescrever treino: ${err.message}`, true);
    }
  }

  async function sendInboxReply(idx) {
    const item = state.inbox[idx];
    if (!item) return;
    const input = document.querySelector(`[data-reply-input="${idx}"]`);
    const text = (input ? input.value : "").trim();
    if (!text) {
      showToast("Escreva um retorno antes de enviar.", true);
      return;
    }

    if (state.isDemo) {
      item.coach_comment = text;
      renderHeader();
      renderInbox();
      showToast(`Resposta enviada para ${item.athlete_name} (Demo)!`);
      return;
    }

    try {
      await apiFetch(`/rest/v1/workout_feedback?id=eq.${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          coach_comment: text,
          coach_reviewed_at: new Date().toISOString()
        })
      });
      item.coach_comment = text;
      renderHeader();
      renderInbox();
      showToast(`Resposta salva e enviada ao app de ${item.athlete_name}!`);
    } catch (err) {
      showToast(`Erro ao enviar resposta: ${err.message}`, true);
    }
  }

  function bindEvents() {
    document.querySelectorAll(".ass-tab").forEach((b) => {
      b.addEventListener("click", () => switchTab(b.dataset.tab));
    });

    $("squadFilterRow")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-squad]");
      if (!btn) return;
      state.squadFilter = btn.dataset.squad;
      document.querySelectorAll("#squadFilterRow .ass-chip").forEach((c) => {
        c.classList.toggle("is-active", c === btn);
      });
      renderRoster();
    });

    $("rosterSearch")?.addEventListener("input", (e) => {
      state.searchQuery = e.target.value || "";
      renderRoster();
    });

    $("rosterList")?.addEventListener("click", (e) => {
      const actBtn = e.target.closest("[data-action]");
      if (!actBtn) return;
      if (actBtn.dataset.action === "soften") softenAthleteWorkout(actBtn.dataset.athleteId);
      if (actBtn.dataset.action === "xray") openAthleteModal(actBtn.dataset.athleteId);
    });

    $("presetRow")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-preset]");
      if (btn) loadPreset(btn.dataset.preset);
    });

    $("wbTitle")?.addEventListener("input", renderBuilderBlocks);
    $("wbSportType")?.addEventListener("change", (e) => {
      state.selectedSportType = e.target.value || "ROAD_RUN";
      renderStrengthBox();
    });
    $("addStrengthExBtn")?.addEventListener("click", () => {
      state.strengthExercises.push({ id: `ex_${Date.now()}`, name: "", sets: 3, reps: "12", load: "" });
      renderStrengthBox();
    });
    $("wbStrengthList")?.addEventListener("click", (e) => {
      const del = e.target.closest("[data-action='remove-ex']");
      if (!del) return;
      state.strengthExercises.splice(Number(del.dataset.idx), 1);
      renderStrengthBox();
    });
    $("wbStrengthList")?.addEventListener("input", (e) => {
      const row = e.target.closest(".ass-strength-row");
      if (!row) return;
      const ex = state.strengthExercises[Number(row.dataset.exIdx)];
      const f = e.target.dataset.exField;
      if (ex && f) ex[f] = f === "sets" ? Number(e.target.value) || 1 : e.target.value;
    });
    document.querySelectorAll("[data-org-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.orgMode === "personal" ? "personal" : "assessoria";
        state.assessoria.branding = Object.assign({}, state.assessoria.branding, { orgMode: mode });
        renderHeader();
        renderSettings();
        showToast(mode === "personal" ? "Modo Personal ativado (salve a identidade para persistir)." : "Modo Assessoria ativado (salve a identidade para persistir).");
      });
    });
    $("athleteModalSaveCoachBtn")?.addEventListener("click", async () => {
      const a = state.activeModalAthlete;
      if (!a) return;
      const coachId = $("athleteModalCoachSelect").value || null;
      if (state.isDemo) {
        a.assigned_coach_id = coachId || "";
        showToast(`Treinador responsável atualizado para ${a.display_name} (Demo).`);
        return;
      }
      try {
        await apiFetch("/rest/v1/rpc/assign_athlete_coach", {
          method: "POST",
          body: JSON.stringify({
            p_assessoria_id: state.assessoria.id,
            p_athlete_user_id: a.user_id,
            p_coach_user_id: coachId
          })
        });
        a.assigned_coach_id = coachId || "";
        showToast("Treinador responsável atualizado!");
      } catch (err) {
        showToast(`Erro ao atribuir treinador: ${err.message}`, true);
      }
    });

    $("addBlockBtn")?.addEventListener("click", () => {
      state.blocks.push({ id: `blk_${Date.now()}`, type: "EASY", title: "Novo bloco", targetZone: "Z2", mode: "dur", value: 300 });
      renderBuilderBlocks();
    });

    $("wbBlocksList")?.addEventListener("click", (e) => {
      const del = e.target.closest("[data-action='remove-block']");
      if (!del) return;
      const idx = Number(del.dataset.idx);
      state.blocks.splice(idx, 1);
      renderBuilderBlocks();
    });

    $("wbBlocksList")?.addEventListener("change", (e) => {
      const row = e.target.closest(".ass-block-row");
      if (!row) return;
      const idx = Number(row.dataset.idx);
      const b = state.blocks[idx];
      if (!b) return;
      const field = e.target.dataset.field;
      if (field === "title") b.title = e.target.value;
      if (field === "type") b.type = e.target.value;
      if (field === "targetZone") b.targetZone = e.target.value;
      if (field === "mode") {
        b.mode = e.target.value;
        b.value = b.mode === "dist" ? 1000 : 300;
      }
      if (field === "value") {
        const n = Math.max(1, Number(e.target.value) || 1);
        b.value = b.mode === "dist" ? n : n * 60;
      }
      renderBuilderBlocks();
    });

    $("wbTargetType")?.addEventListener("change", (e) => {
      $("wbTargetSquadWrap").hidden = e.target.value !== "squad";
      $("wbTargetAthleteWrap").hidden = e.target.value !== "athlete";
    });

    $("wbPublishBtn")?.addEventListener("click", publishPrescribedWorkout);

    $("inboxList")?.addEventListener("click", (e) => {
      const sendBtn = e.target.closest("[data-action='send-reply']");
      if (sendBtn) {
        sendInboxReply(Number(sendBtn.dataset.idx));
        return;
      }
      const card = e.target.closest("[data-inbox-idx]");
      if (card) {
        state.selectedInboxIdx = Number(card.dataset.inboxIdx);
        document.querySelectorAll(".ass-inbox-card").forEach((c, i) => c.classList.toggle("is-selected", i === state.selectedInboxIdx));
      }
    });

    document.addEventListener("keydown", (e) => {
      if (state.activeTab !== "inbox") return;
      const tag = (e.target && e.target.tagName) || "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "j" || e.key === "J") {
        state.selectedInboxIdx = Math.min(state.inbox.length - 1, state.selectedInboxIdx + 1);
        renderInbox();
      } else if (e.key === "k" || e.key === "K") {
        state.selectedInboxIdx = Math.max(0, state.selectedInboxIdx - 1);
        renderInbox();
      } else if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        const input = document.querySelector(`[data-reply-input="${state.selectedInboxIdx}"]`);
        if (input) input.focus();
      }
    });

    $("copyInviteCodeBtn")?.addEventListener("click", () => {
      const code = state.assessoria?.invite_code || "";
      if (!code) return;
      navigator.clipboard?.writeText(code).then(
        () => showToast(`Código ${code} copiado!`),
        () => showToast(`Código: ${code}`)
      );
    });

    $("assBrandingForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = $("brandName").value.trim();
      const city = $("brandCity").value.trim() || "Brasil";
      const cref = $("brandCref").value.trim() || null;
      const ig = $("brandIg").value.trim().replace(/^@+/, "");
      const color = safeHex($("brandColor").value);

      state.assessoria.name = name;
      state.assessoria.city_state = city;
      state.assessoria.cref = cref;
      state.assessoria.branding = Object.assign({}, state.assessoria.branding, { primaryColor: color, instagram: ig });

      if (state.isDemo) {
        renderHeader();
        renderSettings();
        showToast("Identidade atualizada na prévia (Demo)!");
        return;
      }

      try {
        await apiFetch(`/rest/v1/assessorias?id=eq.${encodeURIComponent(state.assessoria.id)}`, {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({
            name,
            city_state: city,
            cref,
            branding: state.assessoria.branding
          })
        });
        renderHeader();
        renderSettings();
        showToast("Identidade White-Label salva!");
      } catch (err) {
        showToast(`Erro ao salvar identidade: ${err.message}`, true);
      }
    });

    $("assOpenCreateFromDemo")?.addEventListener("click", () => {
      if (state.session) showSetupForm();
      else window.location.href = "entrar.html?modo=criar";
    });
    $("assSwitchToDemoBtn")?.addEventListener("click", enterDemoMode);

    $("assCreateForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const errBox = $("assCreateError");
      errBox.hidden = true;
      const btn = $("assCreateSubmitBtn");
      btn.disabled = true;
      try {
        const created = await apiFetch("/rest/v1/rpc/create_assessoria", {
          method: "POST",
          body: JSON.stringify({
            p_name: $("createAssName").value.trim(),
            p_city_state: $("createAssCity").value.trim() || "Brasil",
            p_cref: $("createAssCref").value.trim() || null,
            p_instagram: $("createAssIg").value.trim().replace(/^@+/, "") || null,
            p_primary_color: safeHex($("createAssColor").value)
          })
        });
        state.isDemo = false;
        state.assessoria = created;
        $("assSetupSection").hidden = true;
        $("assCockpit").hidden = false;
        await refreshRealData();
        renderAll();
        showToast(`Assessoria criada! Código de convite: ${created.invite_code}`);
      } catch (err) {
        errBox.hidden = false;
        errBox.textContent = `Não foi possível criar: ${err.message}`;
      } finally {
        btn.disabled = false;
      }
    });

    $("closeAthleteModal")?.addEventListener("click", closeAthleteModal);
    $("athleteModal")?.addEventListener("click", (e) => {
      if (e.target === $("athleteModal")) closeAthleteModal();
    });
    $("athleteModalSoftenBtn")?.addEventListener("click", () => {
      if (state.activeModalAthlete) {
        softenAthleteWorkout(state.activeModalAthlete.user_id);
        closeAthleteModal();
      }
    });
    $("athleteModalPrescribeBtn")?.addEventListener("click", () => {
      if (state.activeModalAthlete) {
        $("wbTargetType").value = "athlete";
        $("wbTargetSquadWrap").hidden = true;
        $("wbTargetAthleteWrap").hidden = false;
        $("wbTargetAthlete").value = state.activeModalAthlete.user_id;
        closeAthleteModal();
        switchTab("builder");
      }
    });

    if ($("evDate")) $("evDate").value = formatTodayIso(4);

    $("healthList")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-health-action]");
      if (!btn) return;
      const uid = btn.dataset.uid;
      const rec = state.health.find((h) => h.user_id === uid);
      if (!rec) return;
      if (btn.dataset.healthAction === "signed-url") {
        await openSignedMedicalDoc(rec.medical_cert_path);
      } else if (btn.dataset.healthAction === "approve") {
        if (state.isDemo) {
          rec.medical_cert_status = "approved";
          renderHealth();
          showToast(`Atestado de ${rec.display_name} aprovado (Demo)!`);
          return;
        }
        try {
          const updated = await apiFetch(`/rest/v1/athlete_anamnesis?assessoria_id=eq.${encodeURIComponent(state.assessoria.id)}&user_id=eq.${encodeURIComponent(uid)}`, {
            method: "PATCH",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify({
              medical_cert_status: "approved",
              reviewed_by: state.session.user.id,
              reviewed_at: new Date().toISOString()
            })
          });
          if (!updated?.length) throw new Error("só o proprietário ou o head coach podem aprovar");
          rec.medical_cert_status = "approved";
          renderHealth();
          showToast(`Atestado de ${rec.display_name} aprovado!`);
        } catch (err) {
          showToast(`Erro ao aprovar atestado: ${err.message}`, true);
        }
      }
    });

    document.querySelectorAll("[data-quick-event]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.quickEvent;
        if (k === "sao_silvestre") {
          $("evTitle").value = "Tenda Oficial · São Silvestre";
          $("evType").value = "prova";
          $("evDate").value = "2026-12-31";
          $("evTime").value = "06:00";
          $("evLocation").value = "Av. Paulista · Alt. MASP";
        } else if (k === "maratona_rio") {
          $("evTitle").value = "Tenda Oficial · Maratona do Rio";
          $("evType").value = "prova";
          $("evDate").value = "2027-06-14";
          $("evTime").value = "05:30";
          $("evLocation").value = "Aterro do Flamengo · Marina";
        } else {
          $("evTitle").value = "Longão da Equipe · Ibirapuera";
          $("evType").value = "longao";
          $("evDate").value = formatTodayIso(5);
          $("evTime").value = "06:30";
          $("evLocation").value = "Portão 7 · Parque Ibirapuera";
        }
      });
    });

    $("eventCreateForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = $("evTitle").value.trim();
      const eventType = $("evType").value;
      const eventDate = $("evDate").value || formatTodayIso(4);
      const startTime = $("evTime").value.trim() || "06:30";
      const location = $("evLocation").value.trim();
      const notes = $("evNotes").value.trim();
      if (state.isDemo) {
        const code = `EVT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        state.events.unshift({ id: `ev_${Date.now()}`, title, event_type: eventType, event_date: eventDate, start_time_label: startTime, location_name: location, tent_notes: notes, checkin_code: code, going_count: 1, checked_in_count: 0 });
        renderEvents();
        showToast(`Evento criado no modo Demo! Código: ${code}`);
        return;
      }
      try {
        const created = await apiFetch("/rest/v1/rpc/create_team_event", {
          method: "POST",
          body: JSON.stringify({
            p_assessoria_id: state.assessoria.id,
            p_title: title,
            p_event_type: eventType,
            p_event_date: eventDate,
            p_start_time: startTime,
            p_location: location,
            p_tent_notes: notes || null
          })
        });
        await refreshRealData();
        renderEvents();
        $("eventCreateForm").reset();
        $("evDate").value = formatTodayIso(4);
        showToast(`Evento criado! Código da tenda: ${created.checkin_code}`);
      } catch (err) {
        showToast(`Erro ao criar evento: ${err.message}`, true);
      }
    });

    $("eventsList")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-ev-action]");
      if (!btn) return;
      if (btn.dataset.evAction === "copy") {
        const code = btn.dataset.code;
        navigator.clipboard?.writeText(code).then(() => showToast(`Código ${code} copiado!`), () => showToast(`Código: ${code}`));
      } else if (btn.dataset.evAction === "qr") {
        const ev = state.events.find((x) => x.id === btn.dataset.id);
        if (!ev) return;
        $("qrModalTitle").textContent = ev.title;
        $("qrModalMeta").textContent = `${ev.event_date} · ${ev.start_time_label} · ${ev.location_name}`;
        $("qrModalSvg").innerHTML = buildQrSvg(ev.checkin_code);
        $("qrModalCode").textContent = ev.checkin_code;
        $("qrModal").classList.add("open");
      }
    });
    $("closeQrModal")?.addEventListener("click", () => $("qrModal").classList.remove("open"));
    $("qrModal")?.addEventListener("click", (e) => {
      if (e.target === $("qrModal")) $("qrModal").classList.remove("open");
    });

    // Fase 3: Salvar Turma no modal do atleta
    $("athleteModalSaveSquadBtn")?.addEventListener("click", async () => {
      const a = state.activeModalAthlete;
      if (!a) return;
      const newSquad = $("athleteModalSquadSelect").value || "Geral";
      if (state.isDemo) {
        a.squad_label = newSquad;
        $("athleteModalSquad").textContent = `Raio-X do Atleta · Turma ${newSquad}`;
        renderRoster();
        renderCalendar();
        showToast(`Turma de ${a.display_name} atualizada para ${newSquad} (Demo).`);
        return;
      }
      try {
        await apiFetch(
          `/rest/v1/assessoria_members?assessoria_id=eq.${encodeURIComponent(state.assessoria.id)}&user_id=eq.${encodeURIComponent(a.user_id)}`,
          {
            method: "PATCH",
            headers: { Prefer: "return=minimal" },
            body: JSON.stringify({ squad_label: newSquad })
          }
        );
        a.squad_label = newSquad;
        state.workouts.forEach((w) => {
          if (w.athlete_user_id === a.user_id) w.squad_label = newSquad;
        });
        $("athleteModalSquad").textContent = `Raio-X do Atleta · Turma ${newSquad}`;
        renderRoster();
        renderCalendar();
        showToast(`Turma de ${a.display_name} salva como ${newSquad}!`);
      } catch (err) {
        showToast(`Erro ao atualizar turma: ${err.message}`, true);
      }
    });

    // Fase 3: Calendário Semanal + Drag & Drop
    $("calPrevWeek")?.addEventListener("click", () => { state.calWeekOffset -= 1; renderCalendar(); });
    $("calTodayWeek")?.addEventListener("click", () => { state.calWeekOffset = 0; renderCalendar(); });
    $("calNextWeek")?.addEventListener("click", () => { state.calWeekOffset += 1; renderCalendar(); });
    $("calSquadFilter")?.addEventListener("change", (e) => { state.calSquadFilter = e.target.value || "all"; renderCalendar(); });

    const calGrid = $("calendarGrid");
    if (calGrid) {
      let draggedWorkoutId = null;
      calGrid.addEventListener("dragstart", (e) => {
        const card = e.target.closest(".ass-cal-card");
        if (!card) return;
        draggedWorkoutId = card.dataset.workoutId;
        if (e.dataTransfer) {
          e.dataTransfer.setData("text/plain", draggedWorkoutId);
          e.dataTransfer.effectAllowed = "move";
        }
      });
      calGrid.addEventListener("dragover", (e) => {
        const col = e.target.closest(".ass-cal-col");
        if (!col) return;
        e.preventDefault();
        col.classList.add("is-dragover");
      });
      calGrid.addEventListener("dragleave", (e) => {
        const col = e.target.closest(".ass-cal-col");
        if (col && !col.contains(e.relatedTarget)) col.classList.remove("is-dragover");
      });
      calGrid.addEventListener("drop", (e) => {
        const col = e.target.closest(".ass-cal-col");
        if (!col) return;
        e.preventDefault();
        col.classList.remove("is-dragover");
        const wid = (e.dataTransfer && e.dataTransfer.getData("text/plain")) || draggedWorkoutId;
        draggedWorkoutId = null;
        if (wid) moveCalendarWorkout(wid, col.dataset.calDate);
      });
      calGrid.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-cal-action]");
        if (!btn) return;
        const wid = btn.dataset.id;
        const act = btn.dataset.calAction;
        if (act === "move") {
          const w = state.workouts.find((x) => x.id === wid);
          if (w) moveCalendarWorkout(wid, shiftDateIso(w.scheduled_date, Number(btn.dataset.delta || 0)));
        } else if (act === "clone") {
          cloneCalendarWorkout(wid);
        } else if (act === "delete") {
          deleteCalendarWorkout(wid);
        }
      });
    }

    // Fase 3: Financeiro Pix + Asaas v3
    async function callAsaasFn(payload) {
      const token = state.session?.access_token;
      if (!token) throw new Error("Entre na sua conta para configurar o Asaas.");
      const resp = await fetch(`${SUPABASE_URL}/functions/v1/ralmo-asaas-charge`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);
      return data;
    }

    $("savePixConfigBtn")?.addEventListener("click", savePixConfig);
    $("pixConfigForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      generateMonthlyInvoices();
    });
    $("asaasConfigForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const box = $("asaasStatusBox");
      if (state.isDemo) {
        if (box) box.textContent = "Modo Demo: no painel real, sua chave é criptografada via Supabase Edge Function.";
        showToast("Asaas disponível fora do modo Demo.");
        return;
      }
      const apiKey = ($("asaasApiKey")?.value || "").trim();
      const environment = $("asaasEnv")?.value || "sandbox";
      try {
        const res = await callAsaasFn({ action: "save_config", assessoriaId: state.assessoria.id, apiKey, environment });
        if ($("asaasApiKey")) $("asaasApiKey").value = "";
        if (box) {
          box.innerHTML = `<strong>Asaas ativo (${esc(res.environment)})</strong> · Final ****${esc(res.last4)}.<br/>Webhook URL: <code class="mono">${esc(res.webhookUrl)}</code><br/>Token (copie agora, exibido 1×): <code class="mono">${esc(res.webhookToken)}</code>`;
        }
        showToast("Configuração Asaas salva com segurança!");
      } catch (err) {
        showToast(`Erro Asaas: ${err.message}`, true);
      }
    });
    $("checkAsaasStatusBtn")?.addEventListener("click", async () => {
      const box = $("asaasStatusBox");
      if (state.isDemo) {
        if (box) box.textContent = "Modo Demo: gateway Asaas pronto para ativação.";
        return;
      }
      try {
        const res = await callAsaasFn({ action: "status", assessoriaId: state.assessoria.id });
        if (box) {
          box.innerHTML = res.configured
            ? `<strong>Asaas configurado (${esc(res.environment)})</strong> · Webhook: <code class="mono">${esc(res.webhookUrl)}</code>`
            : "Ainda não configurado. Cole sua API Key do Asaas acima.";
        }
      } catch (err) {
        showToast(`Erro ao checar status: ${err.message}`, true);
      }
    });
    $("invoicesList")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-inv-action]");
      if (!btn) return;
      const invId = btn.dataset.id;
      const act = btn.dataset.invAction;
      if (act === "paid" || act === "waived") {
        updateInvoiceStatus(invId, act);
      } else if (act === "asaas-charge") {
        if (state.isDemo) {
          showToast("Emissão Asaas disponível fora do modo Demo.");
          return;
        }
        try {
          btn.disabled = true;
          btn.textContent = "Emitindo...";
          const res = await callAsaasFn({ action: "create_charge", assessoriaId: state.assessoria.id, invoiceId: invId, billingType: "PIX" });
          const idx = state.invoices.findIndex((i) => i.id === invId);
          if (idx >= 0 && res.invoice) state.invoices[idx] = res.invoice;
          renderFinance();
          showToast("Cobrança Pix/Link emitida no Asaas!");
        } catch (err) {
          showToast(`Erro ao emitir Asaas: ${err.message}`, true);
          btn.disabled = false;
          btn.textContent = "Emitir Asaas";
        }
      } else if (act === "copy-pix") {
        const inv = state.invoices.find((i) => i.id === invId);
        if (inv && inv.pix_payload) {
          navigator.clipboard?.writeText(inv.pix_payload).then(
            () => showToast(`Pix Copia e Cola de ${inv.athlete_name} copiado!`),
            () => showToast("Não foi possível copiar automaticamente.", true)
          );
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
