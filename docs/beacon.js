// Página que acompanha um treino pelo link. Pede uma posição nova a cada 10 segundos.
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
    HIIT_HYROX: { label: "HIIT", cls: "is-strength", mode: "hr" },
    MOBILITY_YOGA: { label: "Mobilidade e yoga", cls: "is-strength", mode: "hr" },
    PILATES: { label: "Pilates", cls: "is-strength", mode: "hr" },
    BOXING: { label: "Boxe", cls: "is-strength", mode: "hr" },
    COURT_SPORT: { label: "Quadra / Coletivo", cls: "is-other", mode: "hr" },
    TRIATHLON: { label: "Triathlon", cls: "is-other", mode: "speed" }
  };

  const OTHER_SPORT = { label: "Treino", cls: "is-other", mode: "hr" };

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
    $("beaconStatusLabel").textContent = offline ? "Encerrado" : "Aguardando";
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


  // De quando é a posição. Até 2 minutos é de agora; depois disso a página diz a idade dela, nunca "ao vivo".
  function signalAge(updatedAt) {
    const t = updatedAt ? Date.parse(updatedAt) : NaN;
    if (!Number.isFinite(t)) return { fresh: false, text: "Sem hora do último envio" };
    const age = Math.max(0, Date.now() - t);
    const hour = new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    if (age <= 120000) return { fresh: true, text: "Recebendo agora" };
    if (age < 3600000) return { fresh: false, text: `Última posição há ${Math.floor(age / 60000)} min` };
    return { fresh: false, text: `Sem sinal desde ${hour}` };
  }

  // Sem internet aqui ou erro no servidor: a última posição continua na tela, com a idade dela.
  let lastData = null;
  function keepLast(title, note) {
    if (!lastData || !lastData.is_active) return showMessage(title, note, false);
    renderBeacon(lastData);
    $("beaconUpdatedText").textContent = `${title}. ${$("beaconUpdatedText").textContent}`;
  }

  function renderBeacon(data) {
    if (!data || !data.is_active) {
      showMessage(
        "Este link fechou",
        "O treino terminou ou o link venceu. Ficou preocupado? Ligue para a pessoa.",
        true
      );
      return;
    }

    const meta = SPORT_META[data.sport_type] || OTHER_SPORT;
    const signal = signalAge(data.updated_at);
    const name = data.athlete_name || "Quem compartilhou";
    const sosAt = data.sos_triggered_at ? new Date(data.sos_triggered_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
    $("beaconDot").classList.toggle("is-offline", !signal.fresh);
    $("beaconStatusLabel").textContent = data.sos_active ? `Pediu ajuda${sosAt ? ` às ${sosAt}` : ""}` : signal.text;
    $("beaconAthleteName").textContent = name;

    const sosBanner = $("sosBanner");
    if (sosBanner) {
      if (data.sos_active) {
        sosBanner.hidden = false;
        const call = data.athlete_name ? `Tente ligar para ${data.athlete_name}.` : "Tente ligar para a pessoa.";
        $("sosBannerMeta").textContent = `${data.sos_note ? `Recado: ${data.sos_note}. ` : ""}${call} Não atendeu, ou é urgente? Ligue 192 (saúde), 190 (perigo) ou 193 (na água, ou se o 192 não atender) e passe esta posição.`;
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

    $("beaconUpdatedText").textContent = data.updated_at ? `${signal.text}, às ${new Date(data.updated_at).toLocaleTimeString("pt-BR")}`.replace(/(desde \d\d:\d\d), às .*/, "$1") : signal.text;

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
    } else if (meta.mode === "pace") {
      $("beaconMetricLabel").textContent = "Ritmo";
      $("beaconMetricVal").textContent = data.pace_sec_per_km ? `${formatPace(data.pace_sec_per_km)}/km` : "--:--";
    }

    $("beaconMetricVal").parentElement.hidden = meta.mode === "hr";
    $("beaconDist").parentElement.hidden = meta.mode === "hr" && !(Number(data.distance_meters) > 0);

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
      $("beaconMsgTitle").textContent = "Sem posição no mapa agora";
      $("beaconMsgDesc").textContent = "Os números abaixo são do último envio.";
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
        keepLast("Não deu para atualizar agora", "A página tenta de novo sozinha, a cada 10 segundos.");
        return;
      }
      const data = await resp.json();
      lastData = data;
      renderBeacon(data);
    } catch {
      keepLast("Você está sem internet", "Confira a sua conexão. A página tenta de novo sozinha, a cada 10 segundos.");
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
        "Este link está incompleto",
        "Abra o link inteiro, como ele chegou para você.",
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
