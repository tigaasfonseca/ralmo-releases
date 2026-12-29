// Ralmo Aluno — PWA Mobile (iPhone & Android)
// Zero CDN externo, 100% client-side .FIT / .GPX / .TCX parser + Supabase REST
(function () {
  const SUPABASE_URL = "https://deokorcpgmqhewqlraiu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_NYEpc9sZaIXRX14_tidgew_wML8sw9e";
  const FIT_EPOCH_MS = 631065600000;
  const SEMICIRCLE_TO_DEG = 180 / 2147483648;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));

  const state = {
    session: null,
    membership: null,
    workouts: [],
    events: [],
    anamnesis: null,
    invoice: null,
    parsedActivity: null,
    selectedRpe: 5
  };

  function showToast(msg, isErr) {
    const el = $("alunoToast");
    if (!el) return;
    el.textContent = msg;
    el.style.borderColor = isErr ? "rgba(255,69,58,0.7)" : "rgba(46,229,139,0.6)";
    el.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { el.hidden = true; }, 3200);
  }

  async function apiFetch(path, opts = {}) {
    const token = state.session?.access_token;
    const headers = Object.assign({
      apikey: SUPABASE_KEY,
      Authorization: token ? `Bearer ${token}` : `Bearer ${SUPABASE_KEY}`,
      Accept: "application/json"
    }, opts.headers || {});
    if (opts.body && !(opts.body instanceof ArrayBuffer) && !(opts.body instanceof Blob) && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
    const resp = await fetch(`${SUPABASE_URL}${path}`, Object.assign({}, opts, { headers }));
    if (resp.status === 204) return null;
    const txt = await resp.text();
    let json = null;
    try { json = txt ? JSON.parse(txt) : null; } catch {}
    if (!resp.ok) {
      throw new Error(json?.message || json?.error_description || json?.msg || `HTTP ${resp.status}`);
    }
    return json;
  }

  function switchTab(tabName) {
    document.querySelectorAll(".aluno-tab").forEach((s) => { s.hidden = s.id !== `tab-${tabName}`; });
    document.querySelectorAll(".aluno-nav-btn").forEach((b) => { b.classList.toggle("is-active", b.dataset.tab === tabName); });
  }

  function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function mapFitSport(code, sub) {
    if (code === 1) return sub === 1 ? "TREADMILL_RUN" : sub === 3 ? "TRAIL_RUN" : "ROAD_RUN";
    if (code === 2) return sub === 6 || sub === 58 ? "CYCLING_INDOOR" : "CYCLING_OUTDOOR";
    if (code === 5) return sub === 18 ? "SWIM_OPEN_WATER" : "SWIM_POOL";
    if (code === 10) return sub === 20 ? "STRENGTH" : sub === 26 ? "HIIT_HYROX" : sub === 43 ? "MOBILITY_YOGA" : "COURT_SPORT";
    if (code === 11) return "WALKING";
    if (code === 18) return "TRIATHLON";
    return "ROAD_RUN";
  }

  function mapXmlSport(raw) {
    const t = String(raw || "").toLowerCase();
    if (t.includes("trail")) return "TRAIL_RUN";
    if (t.includes("treadmill")) return "TREADMILL_RUN";
    if (t.includes("walk") || t.includes("hike")) return "WALKING";
    if (t.includes("indoor") && t.includes("cycl")) return "CYCLING_INDOOR";
    if (t.includes("cycl") || t.includes("bike") || t.includes("ride")) return "CYCLING_OUTDOOR";
    if (t.includes("strength") || t.includes("weight")) return "STRENGTH";
    if (t.includes("hiit") || t.includes("hyrox")) return "HIIT_HYROX";
    if (t.includes("yoga") || t.includes("mobil") || t.includes("stretch") || t.includes("pilates")) return "MOBILITY_YOGA";
    if (t.includes("swim")) return t.includes("open") ? "SWIM_OPEN_WATER" : "SWIM_POOL";
    return "ROAD_RUN";
  }

  function parseFitBytes(buffer) {
    const dv = new DataView(buffer);
    if (dv.byteLength < 14) return null;
    const hdrSize = dv.getUint8(0);
    const sig = String.fromCharCode(dv.getUint8(8), dv.getUint8(9), dv.getUint8(10), dv.getUint8(11));
    if (sig !== ".FIT") return null;
    const dataSize = dv.getUint32(4, true);
    const endPos = Math.min(hdrSize + dataSize, dv.byteLength);
    const defs = new Map();
    const points = [];
    let meta = null;
    let lastTs = 0;
    let pos = hdrSize;

    while (pos < endPos) {
      const hdr = dv.getUint8(pos++);
      if ((hdr & 0x80) !== 0) {
        const local = (hdr >> 5) & 0x03;
        const off = hdr & 0x1f;
        lastTs = (lastTs & 0xffffffe0) + off + (off < (lastTs & 0x1f) ? 32 : 0);
        const def = defs.get(local);
        if (!def) break;
        pos = readDataMsg(dv, pos, endPos, def, lastTs, (t) => { lastTs = t; }, (pt) => points.push(pt), (m) => { meta = m; });
      } else if ((hdr & 0x40) !== 0) {
        const hasDev = (hdr & 0x20) !== 0;
        const local = hdr & 0x0f;
        if (pos + 5 > endPos) break;
        pos++;
        const be = dv.getUint8(pos++) !== 0;
        const gNum = dv.getUint16(pos, !be); pos += 2;
        const nFields = dv.getUint8(pos++);
        const fields = [];
        for (let i = 0; i < nFields && pos + 3 <= endPos; i++) {
          fields.push({ num: dv.getUint8(pos), size: dv.getUint8(pos + 1) });
          pos += 3;
        }
        let devBytes = 0;
        if (hasDev && pos < endPos) {
          const nDev = dv.getUint8(pos++);
          for (let i = 0; i < nDev && pos + 3 <= endPos; i++) {
            devBytes += dv.getUint8(pos + 1);
            pos += 3;
          }
        }
        defs.set(local, { gNum, be, fields, devBytes });
      } else {
        const local = hdr & 0x0f;
        const def = defs.get(local);
        if (!def) break;
        pos = readDataMsg(dv, pos, endPos, def, lastTs, (t) => { lastTs = t; }, (pt) => points.push(pt), (m) => { meta = m; });
      }
      if (pos == null) break;
    }

    const sportType = mapFitSport(meta?.sport ?? 1, meta?.subSport ?? 0);
    const startMs = meta?.startSec ? meta.startSec * 1000 + FIT_EPOCH_MS : (points[0]?.timestamp_ms || Date.now());
    const elapsedMs = meta?.elapsedMs || (points.length >= 2 ? points[points.length - 1].timestamp_ms - points[0].timestamp_ms : 60000);
    const distM = meta?.distM ?? computeRouteDist(points);
    const hrs = points.map((p) => p.heart_rate_bpm).filter((x) => x != null);
    const avgHr = meta?.avgHr ?? (hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : null);
    const maxHr = meta?.maxHr ?? (hrs.length ? Math.max(...hrs) : null);
    return {
      title: `${sportType.replace(/_/g, " ")} (FIT)`,
      sport_type: sportType,
      started_at_ms: startMs,
      ended_at_ms: startMs + elapsedMs,
      elapsed_ms: elapsedMs,
      moving_ms: meta?.timerMs || elapsedMs,
      distance_meters: distM,
      elevation_gain_meters: meta?.ascent || 0,
      avg_heart_rate_bpm: avgHr,
      max_heart_rate_bpm: maxHr,
      avg_pace_sec_per_km: distM >= 50 ? Math.round((elapsedMs / 1000) / (distM / 1000)) : null,
      points
    };
  }

  function readDataMsg(dv, start, end, def, fallbackTs, onTs, onRec, onSes) {
    const total = def.fields.reduce((s, f) => s + f.size, 0) + def.devBytes;
    if (start + total > end) return null;
    const isRec = def.gNum === 20;
    const isSes = def.gNum === 18;
    const le = !def.be;
    let pos = start;
    const pt = isRec ? { timestamp_ms: fallbackTs * 1000 + FIT_EPOCH_MS, latitude: null, longitude: null, altitude_meters: null, heart_rate_bpm: null, cadence_spm: null, speed_ms: null } : null;
    const m = isSes ? {} : null;
    for (const f of def.fields) {
      if (isRec || isSes) {
        if (f.num === 253 && f.size === 4) { const v = dv.getUint32(pos, le); if (v !== 0xffffffff) { onTs(v); if (pt) pt.timestamp_ms = v * 1000 + FIT_EPOCH_MS; } }
        else if (isRec && f.num === 0 && f.size === 4) { const v = dv.getInt32(pos, le); if (v !== 0x7fffffff) pt.latitude = v * SEMICIRCLE_TO_DEG; }
        else if (isRec && f.num === 1 && f.size === 4) { const v = dv.getInt32(pos, le); if (v !== 0x7fffffff) pt.longitude = v * SEMICIRCLE_TO_DEG; }
        else if (isRec && f.num === 2 && f.size === 2) { const v = dv.getUint16(pos, le); if (v !== 0xffff) pt.altitude_meters = v / 5 - 500; }
        else if (isRec && f.num === 3 && f.size === 1) { const v = dv.getUint8(pos); if (v >= 30 && v <= 240) pt.heart_rate_bpm = v; }
        else if (isRec && f.num === 4 && f.size === 1) { const v = dv.getUint8(pos); if (v > 0 && v <= 250) pt.cadence_spm = v; }
        else if (isRec && f.num === 6 && f.size === 2) { const v = dv.getUint16(pos, le); if (v !== 0xffff) pt.speed_ms = v / 1000; }
        else if (isSes && f.num === 2 && f.size === 4) { const v = dv.getUint32(pos, le); if (v !== 0xffffffff) m.startSec = v; }
        else if (isSes && f.num === 5 && f.size === 1) { m.sport = dv.getUint8(pos); }
        else if (isSes && f.num === 6 && f.size === 1) { m.subSport = dv.getUint8(pos); }
        else if (isSes && f.num === 7 && f.size === 4) { const v = dv.getUint32(pos, le); if (v !== 0xffffffff) m.elapsedMs = v; }
        else if (isSes && f.num === 8 && f.size === 4) { const v = dv.getUint32(pos, le); if (v !== 0xffffffff) m.timerMs = v; }
        else if (isSes && f.num === 9 && f.size === 4) { const v = dv.getUint32(pos, le); if (v !== 0xffffffff) m.distM = v / 100; }
        else if (isSes && f.num === 16 && f.size === 1) { const v = dv.getUint8(pos); if (v >= 30 && v <= 240) m.avgHr = v; }
        else if (isSes && f.num === 17 && f.size === 1) { const v = dv.getUint8(pos); if (v >= 30 && v <= 240) m.maxHr = v; }
        else if (isSes && f.num === 22 && f.size === 2) { const v = dv.getUint16(pos, le); if (v !== 0xffff) m.ascent = v; }
      }
      pos += f.size;
    }
    pos += def.devBytes;
    if (isRec && pt) onRec(pt);
    if (isSes && m) onSes(m);
    return pos;
  }

  function computeRouteDist(points) {
    let dist = 0;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      if (a.latitude != null && a.longitude != null && b.latitude != null && b.longitude != null) {
        const d = haversineMeters(a.latitude, a.longitude, b.latitude, b.longitude);
        if (d > 0 && d < 350) dist += d;
      }
    }
    return dist;
  }

  function parseGpxOrTcx(text, name) {
    const doc = new DOMParser().parseFromString(text, "text/xml");
    const isTcx = text.includes("<TrainingCenterDatabase") || name.toLowerCase().endsWith(".tcx");
    const points = [];
    if (isTcx) {
      const act = doc.getElementsByTagName("Activity")[0];
      const sport = mapXmlSport(act?.getAttribute("Sport"));
      const tps = doc.getElementsByTagName("Trackpoint");
      for (const tp of tps) {
        const timeStr = tp.getElementsByTagName("Time")[0]?.textContent;
        const lat = parseFloat(tp.getElementsByTagName("LatitudeDegrees")[0]?.textContent);
        const lon = parseFloat(tp.getElementsByTagName("LongitudeDegrees")[0]?.textContent);
        const alt = parseFloat(tp.getElementsByTagName("AltitudeMeters")[0]?.textContent);
        const hrEl = tp.getElementsByTagName("HeartRateBpm")[0];
        const hr = hrEl ? parseInt(hrEl.getElementsByTagName("Value")[0]?.textContent, 10) : NaN;
        points.push({
          timestamp_ms: timeStr ? Date.parse(timeStr) || Date.now() : Date.now(),
          latitude: Number.isFinite(lat) ? lat : null,
          longitude: Number.isFinite(lon) ? lon : null,
          altitude_meters: Number.isFinite(alt) ? alt : null,
          heart_rate_bpm: Number.isFinite(hr) ? hr : null,
          cadence_spm: null,
          speed_ms: null
        });
      }
      if (!points.length) return null;
      const startMs = points[0].timestamp_ms;
      const elapsedMs = Math.max(60000, points[points.length - 1].timestamp_ms - startMs);
      const distM = computeRouteDist(points);
      const hrs = points.map((p) => p.heart_rate_bpm).filter((x) => x != null);
      return {
        title: `${sport.replace(/_/g, " ")} (TCX)`,
        sport_type: sport,
        started_at_ms: startMs,
        ended_at_ms: startMs + elapsedMs,
        elapsed_ms: elapsedMs,
        moving_ms: elapsedMs,
        distance_meters: distM,
        elevation_gain_meters: 0,
        avg_heart_rate_bpm: hrs.length ? Math.round(hrs.reduce((a, b) => a + b, 0) / hrs.length) : null,
        max_heart_rate_bpm: hrs.length ? Math.max(...hrs) : null,
        avg_pace_sec_per_km: distM >= 50 ? Math.round((elapsedMs / 1000) / (distM / 1000)) : null,
        points
      };
    }

    const trkpts = doc.getElementsByTagName("trkpt");
    for (const tp of trkpts) {
      const lat = parseFloat(tp.getAttribute("lat"));
      const lon = parseFloat(tp.getAttribute("lon"));
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const ele = parseFloat(tp.getElementsByTagName("ele")[0]?.textContent);
      const timeStr = tp.getElementsByTagName("time")[0]?.textContent;
      points.push({
        timestamp_ms: timeStr ? Date.parse(timeStr) || Date.now() : Date.now(),
        latitude: lat,
        longitude: lon,
        altitude_meters: Number.isFinite(ele) ? ele : null,
        heart_rate_bpm: null,
        cadence_spm: null,
        speed_ms: null
      });
    }
    if (points.length < 2) return null;
    const sport = mapXmlSport(doc.getElementsByTagName("type")[0]?.textContent);
    const title = doc.getElementsByTagName("name")[0]?.textContent?.trim() || "Treino Importado GPX";
    const startMs = points[0].timestamp_ms;
    const elapsedMs = Math.max(60000, points[points.length - 1].timestamp_ms - startMs);
    const distM = computeRouteDist(points);
    return {
      title,
      sport_type: sport,
      started_at_ms: startMs,
      ended_at_ms: startMs + elapsedMs,
      elapsed_ms: elapsedMs,
      moving_ms: elapsedMs,
      distance_meters: distM,
      elevation_gain_meters: 0,
      avg_heart_rate_bpm: null,
      max_heart_rate_bpm: null,
      avg_pace_sec_per_km: distM >= 50 ? Math.round((elapsedMs / 1000) / (distM / 1000)) : null,
      points
    };
  }

  async function loadAllData() {
    if (!state.session) return;
    const uid = state.session.user.id;
    try {
      const mems = await apiFetch(`/rest/v1/assessoria_members?user_id=eq.${encodeURIComponent(uid)}&status=eq.active&select=assessoria_id,role,squad_label,share_telemetry_consent,assessorias(id,name,city_state,invite_code,plan_tier)&limit=1`);
      state.membership = mems && mems.length ? mems[0] : null;
      if (state.membership) {
        const aid = state.membership.assessoria_id;
        const [workouts, feedbacks, events, anam, invs] = await Promise.all([
          apiFetch(`/rest/v1/prescribed_workouts?athlete_user_id=eq.${encodeURIComponent(uid)}&assessoria_id=eq.${encodeURIComponent(aid)}&order=scheduled_date.asc&limit=20`).catch(() => []),
          apiFetch(`/rest/v1/workout_feedback?athlete_user_id=eq.${encodeURIComponent(uid)}&assessoria_id=eq.${encodeURIComponent(aid)}&order=created_at.desc&limit=20`).catch(() => []),
          apiFetch(`/rest/v1/team_events?assessoria_id=eq.${encodeURIComponent(aid)}&order=event_date.asc&limit=15`).catch(() => []),
          apiFetch(`/rest/v1/athlete_anamnesis?assessoria_id=eq.${encodeURIComponent(aid)}&user_id=eq.${encodeURIComponent(uid)}&limit=1`).catch(() => []),
          apiFetch(`/rest/v1/athlete_invoices?assessoria_id=eq.${encodeURIComponent(aid)}&athlete_user_id=eq.${encodeURIComponent(uid)}&status=in.(pending,overdue)&order=due_date.asc&limit=1`).catch(() => [])
        ]);
        const commentMap = new Map();
        (feedbacks || []).forEach((f) => {
          if (f.prescribed_workout_id && f.coach_comment && !commentMap.has(f.prescribed_workout_id)) {
            commentMap.set(f.prescribed_workout_id, f.coach_comment);
          }
        });
        state.workouts = (workouts || []).map((w) => Object.assign({}, w, { coach_comment: commentMap.get(w.id) || null }));
        state.events = events || [];
        state.anamnesis = anam && anam.length ? anam[0] : null;
        state.invoice = invs && invs.length ? invs[0] : null;
      } else {
        state.workouts = [];
        state.events = [];
        state.anamnesis = null;
        state.invoice = null;
      }
      renderAll();
    } catch (err) {
      showToast(`Erro ao sincronizar: ${err.message}`, true);
    }
  }

  function renderAll() {
    const m = state.membership;
    $("alunoAssBadge").textContent = m?.assessorias?.name || "Sem Assessoria";
    $("alunoGreeting").textContent = state.session?.user?.user_metadata?.full_name || "Meus Treinos";

    // Workouts
    const wEl = $("workoutsList");
    if (!m) {
      wEl.innerHTML = `<div class="ass-card"><p class="ass-muted">Entre com o código da sua assessoria na aba <strong>Assessoria</strong> para ver seus treinos.</p></div>`;
    } else if (!state.workouts.length) {
      wEl.innerHTML = `<div class="ass-card"><p class="ass-muted">Nenhum treino prescrito ainda.</p></div>`;
    } else {
      wEl.innerHTML = state.workouts.map((w) => `
        <article class="ass-card" style="display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <strong style="font-size:1rem;">${esc(w.title)}</strong>
            <span class="ass-squad-pill">${esc(w.primary_zone || "Z2")}</span>
          </div>
          <p class="ass-muted" style="margin:0;font-size:0.8rem;">${esc(w.scheduled_date)} · ${esc(w.estimated_min || 35)} min · ${esc(w.status)}</p>
          ${w.coach_note_pt ? `<p style="margin:0;font-size:0.84rem;"><em>"${esc(w.coach_note_pt)}"</em></p>` : ""}
          ${w.coach_comment ? `<div class="ass-invite-box" style="padding:8px 10px;"><span style="font-size:0.82rem;"><strong>Coach respondeu:</strong> ${esc(w.coach_comment)}</span></div>` : ""}
          ${w.status !== "completed" ? `<button class="btn btn-coral btn-sm" type="button" data-complete-id="${esc(w.id)}">Marcar concluído</button>` : ""}
        </article>
      `).join("");
    }

    // Health
    const h = state.anamnesis;
    $("healthStatusText").textContent = `Status do atestado: ${h?.medical_cert_status || "não enviado"}`;
    $("parqClearedChk").checked = Boolean(h?.parq_cleared);
    $("emgNameInput").value = h?.emergency_contact_name || "";
    $("emgPhoneInput").value = h?.emergency_contact_phone || "";
    $("certExpiryInput").value = h?.medical_cert_expires_at || "";

    // Events
    const eEl = $("eventsList");
    eEl.innerHTML = state.events.length
      ? state.events.map((ev) => `
          <article class="ass-card" style="display:flex;flex-direction:column;gap:6px;">
            <strong>${esc(ev.title)}</strong>
            <p class="ass-muted" style="margin:0;font-size:0.8rem;">${esc(ev.event_date)} · ${esc(ev.start_time_label || "06:30")} · ${esc(ev.location_name)}</p>
            <button class="btn btn-outline btn-sm" type="button" data-rsvp-id="${esc(ev.id)}">Confirmar presença</button>
          </article>
        `).join("")
      : `<div class="ass-card"><p class="ass-muted">Sem eventos agendados.</p></div>`;

    // Assessoria tab
    $("joinAssBox").hidden = Boolean(m);
    $("memberBox").hidden = !m;
    if (m) {
      $("assNameTitle").textContent = m.assessorias?.name || "Assessoria";
      $("memberMeta").textContent = `${m.assessorias?.city_state || "Brasil"} · Turma ${m.squad_label || "Geral"}`;
      $("memberConsentToggle").checked = Boolean(m.share_telemetry_consent);
      const invEl = $("invoiceBox");
      if (state.invoice) {
        const brl = `R$ ${(state.invoice.amount_cents / 100).toFixed(2).replace(".", ",")}`;
        invEl.hidden = false;
        invEl.innerHTML = `<strong>Mensalidade ${esc(state.invoice.reference_month)} · ${brl}</strong><span class="ass-muted">Vencimento: ${esc(state.invoice.due_date)}</span>${state.invoice.pix_payload ? `<button class="btn btn-coral btn-sm" id="copyPixBtn" type="button">Copiar Pix</button>` : ""}`;
        const copyBtn = $("copyPixBtn");
        if (copyBtn) copyBtn.addEventListener("click", async () => {
          try { await navigator.clipboard.writeText(state.invoice.pix_payload); showToast("Pix copiado!"); } catch { showToast(state.invoice.pix_payload); }
        });
      } else invEl.hidden = true;
    } else {
      $("assNameTitle").textContent = "Conectar à Assessoria";
    }
  }

  function showAuthenticatedUi() {
    $("loginView").hidden = true;
    $("appView").hidden = false;
    $("alunoBottomNav").hidden = false;
    const params = new URLSearchParams(window.location.search);
    const code = (params.get("code") || "").trim().toUpperCase();
    if (code.startsWith("ASS-")) {
      $("assCodeInput").value = code;
      switchTab("assessoria");
    } else if (code.startsWith("EVT-")) {
      $("checkinCodeInput").value = code;
      switchTab("tenda");
    }
    loadAllData();
  }

  // Wire events
  $("alunoLoginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("loginSubmitBtn");
    btn.disabled = true;
    try {
      const data = await window.RalmoAuth.signIn($("loginEmail").value.trim(), $("loginPassword").value);
      window.RalmoAuth.saveSession(data, true);
      state.session = data;
      showAuthenticatedUi();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      btn.disabled = false;
    }
  });

  document.querySelectorAll(".aluno-nav-btn").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
  $("refreshAllBtn").addEventListener("click", loadAllData);

  $("importRpeRow").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-rpe]");
    if (!btn) return;
    state.selectedRpe = Number(btn.dataset.rpe);
    document.querySelectorAll("#importRpeRow .aluno-chip").forEach((c) => c.classList.toggle("is-active", c === btn));
  });

  $("activityFileInput").addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const lower = file.name.toLowerCase();
      let parsed = null;
      if (lower.endsWith(".fit")) {
        parsed = parseFitBytes(await file.arrayBuffer());
      } else {
        parsed = parseGpxOrTcx(await file.text(), file.name);
      }
      if (!parsed) throw new Error("Arquivo inválido ou sem pontos.");
      state.parsedActivity = parsed;
      const box = $("parsedPreview");
      box.hidden = false;
      box.innerHTML = `<strong>${esc(parsed.title)}</strong><span>${(parsed.distance_meters / 1000).toFixed(2)} km · ${Math.round(parsed.elapsed_ms / 60000)} min · ${parsed.points.length} pts</span>`;
      $("uploadParsedBtn").disabled = false;
    } catch (err) {
      state.parsedActivity = null;
      $("uploadParsedBtn").disabled = true;
      showToast(`Erro ao ler arquivo: ${err.message}`, true);
    }
  });

  $("uploadParsedBtn").addEventListener("click", async () => {
    const p = state.parsedActivity;
    if (!p || !state.session) return;
    const uid = state.session.user.id;
    const sid = (crypto.randomUUID ? crypto.randomUUID() : `pwa_${Date.now()}`);
    $("uploadParsedBtn").disabled = true;
    try {
      await apiFetch("/rest/v1/run_sessions", {
        method: "POST",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({
          id: sid,
          user_id: uid,
          title: p.title,
          sport_type: p.sport_type,
          started_at_ms: Math.round(p.started_at_ms),
          ended_at_ms: Math.round(p.ended_at_ms),
          elapsed_ms: Math.round(p.elapsed_ms),
          moving_ms: Math.round(p.moving_ms),
          distance_meters: p.distance_meters,
          elevation_gain_meters: p.elevation_gain_meters || 0,
          avg_heart_rate_bpm: p.avg_heart_rate_bpm,
          max_heart_rate_bpm: p.max_heart_rate_bpm,
          avg_pace_sec_per_km: p.avg_pace_sec_per_km,
          source: "PWA_IMPORT"
        })
      });
      const sample = p.points.length <= 200 ? p.points : Array.from({ length: 200 }, (_, i) => p.points[Math.floor((i * (p.points.length - 1)) / 199)]);
      const geo = sample.filter((pt) => pt.latitude != null && pt.longitude != null);
      if (geo.length >= 2) {
        await apiFetch("/rest/v1/run_route_points", {
          method: "POST",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify(geo.map((pt) => ({
            user_id: uid,
            session_id: sid,
            timestamp_ms: Math.round(pt.timestamp_ms),
            latitude: pt.latitude,
            longitude: pt.longitude,
            altitude_meters: pt.altitude_meters,
            heart_rate_bpm: pt.heart_rate_bpm,
            cadence_spm: pt.cadence_spm,
            speed_ms: pt.speed_ms
          })))
        });
      }
      if (state.membership) {
        const pain = Number($("importPainSelect").value || 0);
        const light = pain >= 2 || state.selectedRpe >= 9 ? "red" : pain === 1 || state.selectedRpe >= 8 ? "yellow" : "green";
        await apiFetch("/rest/v1/workout_feedback?on_conflict=athlete_user_id,session_id", {
          method: "POST",
          headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
          body: JSON.stringify({
            assessoria_id: state.membership.assessoria_id,
            athlete_user_id: uid,
            session_id: sid,
            rpe: state.selectedRpe,
            pain_level: pain,
            traffic_light: light
          })
        });
      }
      state.parsedActivity = null;
      $("parsedPreview").hidden = true;
      $("activityFileInput").value = "";
      showToast("Treino enviado para seu treinador!");
    } catch (err) {
      $("uploadParsedBtn").disabled = false;
      showToast(`Erro ao enviar: ${err.message}`, true);
    }
  });

  $("workoutsList").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-complete-id]");
    if (!btn || !state.membership) return;
    const wid = btn.dataset.completeId;
    try {
      await apiFetch(`/rest/v1/prescribed_workouts?id=eq.${encodeURIComponent(wid)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ status: "completed" })
      });
      showToast("Treino marcado como concluído!");
      loadAllData();
    } catch (err) { showToast(err.message, true); }
  });

  $("healthForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!state.membership) return showToast("Entre em uma assessoria primeiro.", true);
    const uid = state.session.user.id;
    const aid = state.membership.assessoria_id;
    try {
      let certPath = null;
      const file = $("certFileInput").files && $("certFileInput").files[0];
      if (file) {
        if (file.size > 8 * 1024 * 1024) throw new Error("Arquivo deve ter até 8 MB.");
        const ext = file.type.includes("pdf") ? "pdf" : file.type.includes("png") ? "png" : "jpg";
        certPath = `${aid}/${uid}/atestado.${ext}`;
        await apiFetch(`/storage/v1/object/medical-docs/${certPath}`, {
          method: "POST",
          headers: { "Content-Type": file.type || "application/octet-stream", "x-upsert": "true" },
          body: file
        });
      }
      const body = {
        assessoria_id: aid,
        user_id: uid,
        parq_cleared: $("parqClearedChk").checked,
        emergency_contact_name: $("emgNameInput").value.trim() || null,
        emergency_contact_phone: $("emgPhoneInput").value.trim() || null,
        medical_cert_expires_at: $("certExpiryInput").value || null
      };
      if (certPath) { body.medical_cert_path = certPath; body.medical_cert_status = "pending"; }
      await apiFetch("/rest/v1/athlete_anamnesis?on_conflict=assessoria_id,user_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify(body)
      });
      showToast("PAR-Q e atestado atualizados!");
      loadAllData();
    } catch (err) { showToast(err.message, true); }
  });

  $("checkinSubmitBtn").addEventListener("click", async () => {
    const code = $("checkinCodeInput").value.trim().toUpperCase();
    if (code.length < 6) return showToast("Digite um código válido.", true);
    try {
      const res = await apiFetch("/rest/v1/rpc/checkin_team_event_by_code", {
        method: "POST",
        body: JSON.stringify({ p_checkin_code: code, p_display_name: state.session?.user?.user_metadata?.full_name || "Atleta" })
      });
      showToast(`Check-in confirmado: ${res?.title || "Evento"}!`);
      $("checkinCodeInput").value = "";
      loadAllData();
    } catch (err) { showToast(err.message, true); }
  });

  $("eventsList").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-rsvp-id]");
    if (!btn) return;
    try {
      await apiFetch("/rest/v1/team_event_checkins?on_conflict=event_id,user_id", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({
          event_id: btn.dataset.rsvpId,
          user_id: state.session.user.id,
          display_name: state.session?.user?.user_metadata?.full_name || "Atleta",
          rsvp_status: "going"
        })
      });
      showToast("Presença confirmada!");
    } catch (err) { showToast(err.message, true); }
  });

  $("joinAssBtn").addEventListener("click", async () => {
    const code = $("assCodeInput").value.trim().toUpperCase();
    if (code.length < 6) return showToast("Digite o código ASS-XXXX.", true);
    try {
      await apiFetch("/rest/v1/rpc/join_assessoria_by_code", {
        method: "POST",
        body: JSON.stringify({
          p_invite_code: code,
          p_display_name: state.session?.user?.user_metadata?.full_name || "Atleta",
          p_share_consent: $("assConsentChk").checked
        })
      });
      showToast("Conectado à assessoria!");
      loadAllData();
    } catch (err) { showToast(err.message, true); }
  });

  $("memberConsentToggle").addEventListener("change", async (e) => {
    if (!state.membership) return;
    try {
      await apiFetch(`/rest/v1/assessoria_members?assessoria_id=eq.${encodeURIComponent(state.membership.assessoria_id)}&user_id=eq.${encodeURIComponent(state.session.user.id)}`, {
        method: "PATCH",
        headers: { Prefer: "return=minimal" },
        body: JSON.stringify({ share_telemetry_consent: e.target.checked })
      });
      showToast(e.target.checked ? "Compartilhamento ativado!" : "Compartilhamento pausado.");
    } catch (err) { showToast(err.message, true); }
  });

  $("logoutBtn").addEventListener("click", () => {
    window.RalmoAuth.clearSession();
    state.session = null;
    $("loginView").hidden = false;
    $("appView").hidden = true;
    $("alunoBottomNav").hidden = true;
  });

  // Init
  const existing = window.RalmoAuth?.getSession();
  if (existing && existing.access_token) {
    state.session = existing;
    showAuthenticatedUi();
  } else {
    $("loginView").hidden = false;
  }
})();
