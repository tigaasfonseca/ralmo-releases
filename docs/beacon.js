// Ralmo Live Safety Beacon — Polling público anonimizado (10s) via RPC get_live_beacon_by_token
(function () {
  "use strict";

  const SUPABASE_URL = "https://deokorcpgmqhewqlraiu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_NYEpc9sZaIXRX14_tidgew_wML8sw9e";
  const STYLE_DARK = "https://tiles.openfreemap.org/styles/dark";
  const STYLE_LIGHT = "https://tiles.openfreemap.org/styles/positron";

  const SPORT_META = {
    ROAD_RUN: { label: "Corrida", cls: "is-run", mode: "pace" },
    TRAIL_RUN: { label: "Trilha", cls: "is-run", mode: "pace" },
    TREADMILL_RUN: { label: "Esteira", cls: "is-run", mode: "pace" },
    WALKING: { label: "Caminhada", cls: "is-other", mode: "pace" },
    CYCLING_OUTDOOR: { label: "Ciclismo", cls: "is-bike", mode: "speed" },
    CYCLING_INDOOR: { label: "Spinning", cls: "is-bike", mode: "speed" },
    SWIM_POOL: { label: "Natação Piscina", cls: "is-swim", mode: "swim" },
    SWIM_OPEN_WATER: { label: "Águas Abertas", cls: "is-swim", mode: "swim" },
    STRENGTH: { label: "Força", cls: "is-strength", mode: "hr" },
    HIIT_HYROX: { label: "HIIT / Hyrox", cls: "is-strength", mode: "hr" },
    MOBILITY_YOGA: { label: "Mobilidade", cls: "is-strength", mode: "hr" },
    COURT_SPORT: { label: "Quadra / Coletivo", cls: "is-other", mode: "hr" },
    TRIATHLON: { label: "Triathlon", cls: "is-other", mode: "speed" }
  };

  let map = null;
  let marker = null;
  let timer = null;
  let lastCoords = null;
  let isLight = window.RalmoTheme ? window.RalmoTheme.isLight() : localStorage.getItem("ralmo_web_theme") === "light";

  function $(id) { return document.getElementById(id); }

  function formatDuration(ms) {
    const total = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function formatPace(sec) {
    const s = Math.round(Number(sec) || 0);
    if (s <= 0 || s > 3599) return "--:--";
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function showMessage(title, desc, offline) {
    $("beaconMessageBox").hidden = false;
    $("beaconLiveGrid").hidden = true;
    $("beaconMsgTitle").textContent = title;
    $("beaconMsgDesc").textContent = desc;
    $("beaconGmapsBtn").hidden = true;
    $("beaconDot").classList.toggle("is-offline", Boolean(offline));
    $("beaconStatusLabel").textContent = offline ? "Encerrado / Inativo" : "Aguardando";
    if ($("sosBanner")) $("sosBanner").hidden = true;
  }

  function ensureMap(lat, lon) {
    if (typeof window.maplibregl === "undefined") return;
    const coords = [Number(lon), Number(lat)];
    lastCoords = coords;
    if (!map) {
      map = new window.maplibregl.Map({
        container: "beaconMap",
        style: isLight ? STYLE_LIGHT : STYLE_DARK,
        center: coords,
        zoom: 15,
        attributionControl: false
      });
      map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), "top-right");
      const el = document.createElement("div");
      el.className = "beacon-marker";
      marker = new window.maplibregl.Marker({ element: el }).setLngLat(coords).addTo(map);
    } else {
      marker?.setLngLat(coords);
      map.easeTo({ center: coords, duration: 600 });
    }
  }

  function renderBeacon(data) {
    if (!data || !data.is_active) {
      showMessage(
        "Treino finalizado ou link expirado",
        "Este link de acompanhamento ao vivo não está mais ativo. Peça ao atleta um novo link se ele ainda estiver treinando.",
        true
      );
      return;
    }

    const meta = SPORT_META[data.sport_type] || SPORT_META.ROAD_RUN;
    $("beaconDot").classList.remove("is-offline");
    $("beaconStatusLabel").textContent = data.sos_active ? "ALERTA SOS ATIVO" : "Ao vivo";
    $("beaconAthleteName").textContent = data.athlete_name || "Atleta Ralmo";

    const sosBanner = $("sosBanner");
    if (sosBanner) {
      if (data.sos_active) {
        sosBanner.hidden = false;
        const trig = data.sos_triggered_at ? new Date(data.sos_triggered_at).toLocaleTimeString("pt-BR") : "";
        const parts = [];
        if (data.sos_note) parts.push(`Obs.: ${data.sos_note}`);
        if (trig) parts.push(`Acionado às ${trig}`);
        $("sosBannerMeta").textContent = parts.length ? parts.join(" · ") : "O atleta acionou um pedido de ajuda durante o treino.";
        const sosMaps = $("sosMapsBtn");
        if (data.lat != null && data.lon != null && sosMaps) {
          sosMaps.hidden = false;
          sosMaps.href = `https://www.google.com/maps?q=${encodeURIComponent(`${data.lat},${data.lon}`)}`;
        } else if (sosMaps) {
          sosMaps.hidden = true;
        }
      } else {
        sosBanner.hidden = true;
      }
    }

    const badge = $("beaconSportBadge");
    badge.hidden = false;
    badge.textContent = meta.label;
    badge.className = `sport-badge ${meta.cls}`;

    const upd = data.updated_at ? new Date(data.updated_at) : new Date();
    const diffSec = Math.max(0, Math.round((Date.now() - upd.getTime()) / 1000));
    $("beaconUpdatedText").textContent = `Último sinal há ${diffSec < 60 ? `${diffSec}s` : `${Math.round(diffSec / 60)} min`} (${upd.toLocaleTimeString("pt-BR")})`;

    $("beaconDist").textContent = `${((Number(data.distance_meters) || 0) / 1000).toFixed(2).replace(".", ",")} km`;
    $("beaconElapsed").textContent = formatDuration(data.elapsed_ms);
    $("beaconHr").textContent = data.heart_rate_bpm ? `${data.heart_rate_bpm} bpm` : "-- bpm";

    if (meta.mode === "speed") {
      $("beaconMetricLabel").textContent = "Velocidade";
      const kmh = data.speed_kmh != null ? Number(data.speed_kmh) : null;
      $("beaconMetricVal").textContent = kmh != null && kmh > 0 ? `${kmh.toFixed(1).replace(".", ",")} km/h` : "-- km/h";
    } else if (meta.mode === "swim") {
      $("beaconMetricLabel").textContent = "Ritmo 100m";
      const p100 = data.pace_sec_per_km ? Math.round(data.pace_sec_per_km / 10) : null;
      $("beaconMetricVal").textContent = p100 ? `${formatPace(p100)}/100m` : "--:--";
    } else if (meta.mode === "hr") {
      $("beaconMetricLabel").textContent = "Esforço";
      $("beaconMetricVal").textContent = data.heart_rate_bpm ? `${data.heart_rate_bpm} bpm` : "Indoor";
    } else {
      $("beaconMetricLabel").textContent = "Ritmo";
      $("beaconMetricVal").textContent = data.pace_sec_per_km ? `${formatPace(data.pace_sec_per_km)}/km` : "--:--";
    }

    const hasCoords = data.lat != null && data.lon != null && Number.isFinite(Number(data.lat)) && Number.isFinite(Number(data.lon));
    $("beaconMessageBox").hidden = false;
    $("beaconLiveGrid").hidden = false;

    if (hasCoords) {
      $("beaconMessageBox").hidden = true;
      const gmaps = $("beaconGmapsBtn");
      gmaps.hidden = false;
      gmaps.href = `https://www.google.com/maps?q=${encodeURIComponent(`${data.lat},${data.lon}`)}`;
      ensureMap(data.lat, data.lon);
    } else {
      $("beaconGmapsBtn").hidden = true;
      $("beaconMsgTitle").textContent = "Treino indoor / aguardando sinal GPS";
      $("beaconMsgDesc").textContent = "As métricas abaixo continuam sendo atualizadas em tempo real enquanto o atleta treina.";
    }
  }

  async function poll(token) {
    try {
      const resp = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_live_beacon_by_token`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ p_token: token })
      });
      if (!resp.ok) {
        showMessage("Não foi possível consultar o sinal", `Erro temporário (${resp.status}). Tentaremos novamente em 10s.`, false);
        return;
      }
      const data = await resp.json();
      renderBeacon(data);
    } catch {
      showMessage("Sem conexão no momento", "Verifique sua internet. Tentaremos reconectar automaticamente.", false);
    }
  }

  window.addEventListener("ralmo:themechange", (e) => {
    isLight = Boolean(e.detail?.isLight);
    if (map) {
      map.setStyle(isLight ? STYLE_LIGHT : STYLE_DARK);
      map.once("style.load", () => {
        if (lastCoords && marker) marker.setLngLat(lastCoords).addTo(map);
      });
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    const token = (new URLSearchParams(window.location.search).get("t") || "").trim();
    if (token.length < 24 || token.length > 128) {
      showMessage(
        "Link de acompanhamento inválido",
        "Abra o link completo enviado pelo atleta a partir do aplicativo Ralmo.",
        true
      );
      $("beaconRefreshBtn").disabled = true;
      return;
    }

    $("beaconRefreshBtn").addEventListener("click", () => poll(token));
    poll(token);
    timer = setInterval(() => poll(token), 10000);
    window.addEventListener("beforeunload", () => {
      if (timer) clearInterval(timer);
      if (map) try { map.remove(); } catch {}
    });
  });
})();
