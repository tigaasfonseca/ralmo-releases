// Ralmo Auth Module — Supabase GoTrue REST (Sign In, Sign Up, Magic Link, Recovery, Hash Session)
(function () {
  const SUPABASE_URL = "https://deokorcpgmqhewqlraiu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_NYEpc9sZaIXRX14_tidgew_wML8sw9e";
  const STORAGE_KEY = "ralmo_sb_session";

  function getSession() {
    for (const store of [localStorage, sessionStorage]) {
      try {
        const raw = store.getItem(STORAGE_KEY);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.access_token && parsed.user && parsed.user.id) {
          return parsed;
        }
      } catch {
        // Ignore malformed cache
      }
    }
    return null;
  }

  function saveSession(session, remember = true) {
    clearSession();
    try {
      const target = remember ? localStorage : sessionStorage;
      target.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Storage blocked
    }
  }

  function clearSession() {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
  }

  function translateError(raw) {
    const msg = String(raw || "").trim();
    const low = msg.toLowerCase();
    if (!msg) return "Não foi possível completar a solicitação. Tente novamente.";
    if (low.includes("invalid login credentials")) return "E-mail ou senha incorretos. Confira os dados e tente novamente.";
    if (low.includes("email not confirmed")) return "Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada.";
    if (low.includes("user already registered") || low.includes("already been registered")) {
      return "Este e-mail já possui conta no Ralmo. Use a aba Entrar.";
    }
    if (low.includes("password should be at least 6")) return "A senha precisa ter pelo menos 6 caracteres.";
    if (low.includes("rate limit") || low.includes("too many requests")) {
      return "Muitas tentativas seguidas. Aguarde alguns instantes e tente de novo.";
    }
    if (low.includes("unable to validate email") || low.includes("invalid format")) {
      return "Digite um endereço de e-mail válido.";
    }
    if (low.includes("signups not allowed")) return "Novos cadastros estão temporariamente pausados.";
    if (low.includes("failed to fetch") || low.includes("networkerror")) {
      return "Sem conexão com o servidor. Verifique sua internet e tente novamente.";
    }
    return msg;
  }

  function authHeaders(extra = {}) {
    return Object.assign({ apikey: SUPABASE_KEY, "Content-Type": "application/json" }, extra);
  }

  function getDashboardRedirectUrl() {
    try {
      return new URL("dashboard.html", window.location.href).href;
    } catch {
      return "https://ralmo.com.br/dashboard.html";
    }
  }

  async function signIn(email, password) {
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ email, password })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || !data.access_token) {
      throw new Error(translateError(data.error_description || data.msg || data.message));
    }
    return data;
  }


  // Janela de pergunta. Devolve null em Cancelar (ou Esc), e o texto escrito em quem confirma ("" quando não há campo).
  function ask({ title, paragraphs = [], ok, cancel = "Cancelar", field = null, check = null }) {
    return new Promise((done) => {
      const before = document.activeElement;
      const make = (tag, cls, text) => {
        const el = document.createElement(tag);
        if (cls) el.className = cls;
        if (text) el.textContent = text;
        return el;
      };
      const box = make("div", "modal-backdrop open");
      box.setAttribute("role", "dialog");
      box.setAttribute("aria-modal", "true");
      box.setAttribute("aria-label", title);
      const card = make("div", "modal-card auth-modal-panel");
      card.style.cssText = "max-width:460px;padding:26px 24px;display:flex;flex-direction:column;gap:12px;";
      const head = make("h2", "auth-heading", title);
      head.style.cssText = "font-size:1.5rem;margin:0;";
      card.appendChild(head);
      paragraphs.forEach((p) => card.appendChild(make("p", "auth-sub", p)).style.margin = "0");
      let input = null;
      if (field) {
        const wrap = make("label", "ass-field");
        wrap.appendChild(make("span", "", field.label));
        input = make("textarea");
        input.rows = 4;
        input.maxLength = field.max;
        input.style.cssText = "width:100%;min-height:110px;padding:10px 12px;border-radius:10px;border:1px solid var(--line-strong);background:transparent;color:inherit;font:inherit;";
        wrap.appendChild(input);
        card.appendChild(wrap);
      }
      let tick = null;
      if (check) {
        const wrap = make("label", "auth-check");
        wrap.style.alignItems = "flex-start";
        tick = make("input");
        tick.type = "checkbox";
        tick.style.marginTop = "2px";
        const span = make("span");
        span.innerHTML = check; // só texto fixo nosso
        wrap.append(tick, span);
        card.appendChild(wrap);
      }
      const go = make("button", "btn btn-coral btn-full", ok);
      go.type = "button";
      const back = make("button", "btn btn-outline btn-full", cancel);
      back.type = "button";
      card.append(go, back);
      box.appendChild(card);
      const allowed = () => (!tick || tick.checked) && (!input || input.value.trim().length >= (field.min || 0));
      const sync = () => { go.disabled = !allowed(); go.style.opacity = go.disabled ? "0.45" : ""; };
      input?.addEventListener("input", sync);
      tick?.addEventListener("change", sync);
      sync();
      const close = (value) => {
        document.removeEventListener("keydown", onKey);
        box.remove();
        if (before && before.focus) before.focus();
        done(value);
      };
      const onKey = (e) => {
        if (e.key === "Escape") return close(null);
        if (e.key !== "Tab") return;
        const stops = [...card.querySelectorAll("a[href],button:not([disabled]),input,textarea")];
        const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
        if (document.activeElement === edge || !card.contains(document.activeElement)) {
          e.preventDefault();
          (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
        }
      };
      go.addEventListener("click", () => { if (allowed()) close(input ? input.value.trim() : ""); });
      back.addEventListener("click", () => close(null));
      document.addEventListener("keydown", onKey);
      document.body.appendChild(box);
      (input || tick || go).focus();
    });
  }

  // Aceite dos termos. A versão guardada é a do texto que está no ar.
  const TERMS_VERSION = "2027-01-a";
  async function saveTerms(session) {
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: authHeaders({ Authorization: `Bearer ${session.access_token}` }),
      body: JSON.stringify({ data: { terms_version: TERMS_VERSION, terms_accepted_at: new Date().toISOString() } })
    });
    const user = await resp.json().catch(() => null);
    if (!resp.ok || !user?.id) throw new Error("Não deu para guardar agora. Tente de novo em instantes.");
    session.user = user;
    saveSession(session, Boolean(localStorage.getItem(STORAGE_KEY)));
  }

  // Quem ainda não aceitou o texto que está no ar, com senha ou pelo Google, vê a caixinha antes de qualquer outra tela.
  async function ensureTerms(session) {
    if (!session?.user) return false;
    if (session.user.user_metadata?.terms_version === TERMS_VERSION) return true;
    let warn = [];
    for (;;) {
      const answer = await ask({ title: "Antes de continuar", paragraphs: warn, check: 'Tenho 18 anos ou mais. Aceito os <a href="termos.html" target="_blank" rel="noopener">Termos de Uso</a>. Li a <a href="privacidade.html" target="_blank" rel="noopener">Política de Privacidade</a>.', ok: "Continuar", cancel: "Não aceito. Sair da conta" });
      if (answer === null) {
        clearSession();
        return false;
      }
      try {
        await saveTerms(session);
        return true;
      } catch (err) {
        warn = [err.message];
      }
    }
  }

  async function signUp(fullName, email, password, redirectTo) {
    const target = redirectTo || getDashboardRedirectUrl();
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/signup?redirect_to=${encodeURIComponent(target)}`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({
        email,
        password,
        data: { full_name: fullName, display_name: fullName, terms_version: TERMS_VERSION, terms_accepted_at: new Date().toISOString() }
      })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok || data.error || data.error_code) {
      throw new Error(translateError(data.error_description || data.msg || data.message));
    }

    const session = data.access_token && data.user ? data : null;
    if (session && session.user && session.user.id && fullName) {
      try {
        await fetch(`${SUPABASE_URL}/rest/v1/athlete_profiles`, {
          method: "POST",
          headers: authHeaders({
            Authorization: `Bearer ${session.access_token}`,
            Prefer: "resolution=merge-duplicates"
          }),
          body: JSON.stringify({
            user_id: session.user.id,
            display_name: fullName
          })
        });
      } catch {
        // Non-blocking: profile row will be ensured by the app too
      }
    }
    return { session, needsConfirmation: !session };
  }

  async function sendMagicLink(email, redirectTo) {
    const target = redirectTo || getDashboardRedirectUrl();
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/otp?redirect_to=${encodeURIComponent(target)}`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ email, create_user: false })
    });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error(translateError(data.error_description || data.msg || data.message));
    }
    return true;
  }

  function signInWithGoogle(redirectTo) {
    const target = redirectTo || getDashboardRedirectUrl();
    const url = `${SUPABASE_URL}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(target)}`;
    window.location.href = url;
  }

  async function checkGoogleProviderEnabled(rootEl, redirectTo) {
    try {
      const resp = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_KEY }
      });
      if (!resp.ok) return false;
      const settings = await resp.json();
      const enabled = Boolean(settings?.external?.google);
      if (!enabled) return false;
      const scope = rootEl || document;
      scope.querySelectorAll("[data-google-auth-wrap]").forEach((w) => {
        w.hidden = false;
      });
      scope.querySelectorAll("[data-google-auth-btn]").forEach((btn) => {
        if (btn.dataset.googleBound === "1") return;
        btn.dataset.googleBound = "1";
        btn.addEventListener("click", () => signInWithGoogle(redirectTo));
      });
      return true;
    } catch {
      return false;
    }
  }

  async function sendPasswordReset(email, redirectTo) {
    const target = redirectTo || getDashboardRedirectUrl();
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/recover?redirect_to=${encodeURIComponent(target)}`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ email })
    });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error(translateError(data.error_description || data.msg || data.message));
    }
    return true;
  }

  function isJwtExpiringSoon(token, marginSec = 120) {
    try {
      const parts = String(token || "").split(".");
      if (parts.length < 2) return false;
      let b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      b64 += "=".repeat((4 - (b64.length % 4)) % 4);
      const json = JSON.parse(atob(b64));
      if (!json.exp) return false;
      return json.exp - Math.floor(Date.now() / 1000) <= marginSec;
    } catch {
      return false;
    }
  }

  async function refreshSession(session) {
    const rt = session?.refresh_token;
    if (!rt) return null;
    try {
      const resp = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ refresh_token: rt })
      });
      if (!resp.ok) return null;
      const data = await resp.json().catch(() => null);
      if (!data?.access_token || !data?.user?.id) return null;
      const remember = Boolean(localStorage.getItem(STORAGE_KEY));
      saveSession(data, remember);
      return data;
    } catch {
      return null;
    }
  }

  async function getValidSession() {
    const s = getSession();
    if (!s) return null;
    if (isJwtExpiringSoon(s.access_token, 120)) {
      const refreshed = await refreshSession(s);
      if (refreshed) return refreshed;
      return isJwtExpiringSoon(s.access_token, 0) ? null : s;
    }
    return s;
  }

  async function updatePassword(newPassword) {
    const session = await getValidSession();
    if (!session?.access_token) {
      throw new Error("Sessão de recuperação expirada. Solicite um novo link.");
    }
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: "PUT",
      headers: authHeaders({ Authorization: `Bearer ${session.access_token}` }),
      body: JSON.stringify({ password: newPassword })
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      throw new Error(translateError(data.error_description || data.msg || data.message));
    }
    try { sessionStorage.removeItem("ralmo_pending_recovery"); } catch {}
    return true;
  }

  async function deleteCloudAccount() {
    const session = await getValidSession();
    if (!session?.access_token) {
      throw new Error("Entre na sua conta antes de solicitar a exclusão.");
    }
    const resp = await fetch(`${SUPABASE_URL}/functions/v1/ralmo-delete-account`, {
      method: "POST",
      headers: authHeaders({ Authorization: `Bearer ${session.access_token}` }),
      body: JSON.stringify({})
    });
    if (!resp.ok) {
      const data = await resp.json().catch(() => ({}));
      throw new Error(translateError(data.error || data.msg || "Não foi possível excluir sua conta agora."));
    }
    clearSession();
    return true;
  }

  async function consumeHashSession() {
    const hash = window.location.hash || "";
    if (!hash.includes("access_token=")) return null;
    const params = new URLSearchParams(hash.replace(/^#/, ""));
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token") || "";
    const flowType = params.get("type") || "";
    if (!accessToken) return null;

    try {
      const resp = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
        headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${accessToken}` }
      });
      if (!resp.ok) return null;
      const user = await resp.json();
      if (!user || !user.id) return null;
      const session = { access_token: accessToken, refresh_token: refreshToken, user };
      saveSession(session, true);
      if (flowType === "recovery") {
        try { sessionStorage.setItem("ralmo_pending_recovery", "1"); } catch {}
      }
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      return session;
    } catch {
      return null;
    }
  }

  function evaluatePassword(pw) {
    const value = String(pw || "");
    if (!value) return { score: 0, label: "", cls: "" };
    let score = 0;
    if (value.length >= 6) score++;
    if (value.length >= 10) score++;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score++;
    if (/[0-9]/.test(value) || /[^A-Za-z0-9]/.test(value)) score++;
    const meta = [
      { label: "", cls: "" },
      { label: "Fraca", cls: "s-1" },
      { label: "Média", cls: "s-2" },
      { label: "Boa", cls: "s-3" },
      { label: "Forte", cls: "s-4" }
    ];
    return { score, label: meta[score].label, cls: meta[score].cls };
  }

  function mountAuthWidget(rootEl, options = {}) {
    if (!rootEl) return null;

    const onSuccess = typeof options.onSuccess === "function" ? options.onSuccess : () => {};
    const redirectAfterAuth = options.redirectAfterAuth || getDashboardRedirectUrl();

    const titleEl = rootEl.querySelector("[data-auth-title]");
    const subEl = rootEl.querySelector("[data-auth-subtitle]");
    const tabsWrap = rootEl.querySelector("[data-auth-tabs]");
    const tabs = Array.from(rootEl.querySelectorAll("[data-auth-tab]"));
    const form = rootEl.querySelector("[data-auth-form]");
    const nameField = rootEl.querySelector("[data-field-name]");
    const nameInput = rootEl.querySelector("[data-input-name]");
    const emailInput = rootEl.querySelector("[data-input-email]");
    const pwField = rootEl.querySelector("[data-field-password]");
    const pwInput = rootEl.querySelector("[data-input-password]");
    const metaRow = rootEl.querySelector("[data-auth-meta-row]");
    const rememberInput = rootEl.querySelector("[data-input-remember]");
    const strengthBox = rootEl.querySelector("[data-pw-strength]");
    const strengthLabel = rootEl.querySelector("[data-pw-strength-label]");
    const alertEl = rootEl.querySelector("[data-auth-alert]");
    const submitBtn = rootEl.querySelector("[data-auth-submit]");
    const altWrap = rootEl.querySelector("[data-auth-alt]");
    const magicBtn = rootEl.querySelector("[data-magic-link-btn]");
    const backLinkWrap = rootEl.querySelector("[data-auth-back-wrap]");

    const termsField = rootEl.querySelector("[data-field-terms]");
    const termsInput = rootEl.querySelector("[data-input-terms]");

    let mode = "signin";

    const COPY = {
      signin: {
        title: "Entre na sua conta",
        sub: "Use a mesma conta do app para ver seus treinos e mapas.",
        submit: "Entrar",
        loading: "Entrando...",
        pwAuto: "current-password"
      },
      signup: {
        title: "Crie sua conta",
        sub: "Crie sua conta grátis para ver seus treinos no celular e no computador.",
        submit: "Criar conta grátis",
        loading: "Criando conta...",
        pwAuto: "new-password"
      },
      recover: {
        title: "Recupere o acesso à sua conta",
        sub: "Informe seu e-mail e enviaremos um link seguro para redefinir sua senha.",
        submit: "Enviar link de recuperação",
        loading: "Enviando...",
        pwAuto: "current-password"
      }
    };

    function clearAlert() {
      if (!alertEl) return;
      alertEl.textContent = "";
      alertEl.className = "auth-alert";
      alertEl.hidden = true;
    }

    function showAlert(type, message) {
      if (!alertEl) return;
      alertEl.textContent = message;
      alertEl.className = `auth-alert ${type === "success" ? "is-success" : "is-error"}`;
      alertEl.hidden = false;
    }

    function updateStrength() {
      if (!strengthBox || !pwInput) return;
      const show = mode === "signup";
      strengthBox.hidden = !show;
      if (!show) return;
      const { score, label, cls } = evaluatePassword(pwInput.value);
      strengthBox.className = `pw-strength ${cls}`.trim();
      if (strengthLabel) strengthLabel.textContent = label || "Use 6+ caracteres";
      strengthBox.querySelectorAll(".pw-bar").forEach((bar, idx) => {
        bar.classList.toggle("on", idx < score);
      });
    }

    function setMode(nextMode) {
      if (!COPY[nextMode]) return;
      mode = nextMode;
      const c = COPY[mode];
      clearAlert();

      if (titleEl) titleEl.textContent = c.title;
      if (subEl) subEl.textContent = c.sub;
      if (submitBtn) submitBtn.textContent = c.submit;

      if (tabsWrap) tabsWrap.hidden = mode === "recover";
      tabs.forEach((t) => {
        const active = t.dataset.authTab === mode;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });

      if (nameField) nameField.hidden = mode !== "signup";
      if (nameInput) nameInput.required = mode === "signup";

      if (pwField) pwField.hidden = mode === "recover";
      if (pwInput) {
        pwInput.required = mode !== "recover";
        pwInput.setAttribute("autocomplete", c.pwAuto);
      }

      if (termsField) termsField.hidden = mode !== "signup";
      if (metaRow) metaRow.hidden = mode !== "signin";
      if (altWrap) altWrap.hidden = mode !== "signin";
      if (backLinkWrap) backLinkWrap.hidden = mode !== "recover";

      updateStrength();
    }

    // Tabs
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => setMode(tab.dataset.authTab));
    });

    // View switchers (recover / back to signin)
    rootEl.querySelectorAll("[data-auth-view]").forEach((btn) => {
      btn.addEventListener("click", () => setMode(btn.dataset.authView));
    });

    // Show/hide password toggle
    rootEl.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (!pwInput) return;
        const showing = pwInput.type === "text";
        pwInput.type = showing ? "password" : "text";
        btn.setAttribute("aria-label", showing ? "Mostrar senha" : "Ocultar senha");
        btn.setAttribute("aria-pressed", String(!showing));
        const useEl = btn.querySelector("use");
        if (useEl) useEl.setAttribute("href", showing ? "#i-eye" : "#i-eye-off");
      });
    });

    // Password strength live meter
    pwInput?.addEventListener("input", updateStrength);

    // Magic link button
    magicBtn?.addEventListener("click", async () => {
      clearAlert();
      const email = emailInput ? emailInput.value.trim() : "";
      if (!email || !email.includes("@")) {
        showAlert("error", "Digite seu e-mail acima para receber o link mágico.");
        emailInput?.focus();
        return;
      }
      const prev = magicBtn.innerHTML;
      magicBtn.disabled = true;
      magicBtn.textContent = "Enviando link mágico...";
      try {
        await sendMagicLink(email, redirectAfterAuth);
        showAlert("success", "Enviamos um link de acesso rápido para o seu e-mail. Confira a caixa de entrada e o spam.");
      } catch (err) {
        showAlert("error", err.message);
      } finally {
        magicBtn.disabled = false;
        magicBtn.innerHTML = prev;
      }
    });

    // Form submit
    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearAlert();

      const email = emailInput ? emailInput.value.trim() : "";
      const password = pwInput ? pwInput.value : "";
      const fullName = nameInput ? nameInput.value.trim() : "";
      const remember = rememberInput ? rememberInput.checked : true;

      if (!email || !email.includes("@")) {
        showAlert("error", "Digite um endereço de e-mail válido.");
        emailInput?.focus();
        return;
      }
      if (mode === "signup" && fullName.length < 2) {
        showAlert("error", "Informe seu nome para personalizar seu perfil.");
        nameInput?.focus();
        return;
      }
      if (mode !== "recover" && password.length < 6) {
        showAlert("error", "A senha precisa ter pelo menos 6 caracteres.");
        pwInput?.focus();
        return;
      }

      if (mode === "signup" && !termsInput?.checked) {
        showAlert("error", "Para criar a conta, marque que tem 18 anos ou mais e que aceita os Termos de Uso.");
        termsInput?.focus();
        return;
      }

      const c = COPY[mode];
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = c.loading;
      }

      try {
        if (mode === "signin") {
          const session = await signIn(email, password);
          saveSession(session, remember);
          await onSuccess(session);
        } else if (mode === "signup") {
          const res = await signUp(fullName, email, password);
          if (res.session) {
            saveSession(res.session, true);
            await onSuccess(res.session);
          } else {
            showAlert("success", "Conta criada! Enviamos um link de confirmação para o seu e-mail antes do primeiro acesso.");
            if (pwInput) pwInput.value = "";
            updateStrength();
          }
        } else if (mode === "recover") {
          await sendPasswordReset(email, redirectAfterAuth);
          showAlert("success", "Se este e-mail estiver cadastrado, enviamos as instruções para redefinir sua senha.");
        }
      } catch (err) {
        showAlert("error", err.message);
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = COPY[mode].submit;
        }
      }
    });

    setMode(options.initialMode || "signin");
    checkGoogleProviderEnabled(rootEl, redirectAfterAuth);
    return { setMode, clearAlert, showAlert };
  }

  window.RalmoAuth = {
    SUPABASE_URL,
    SUPABASE_KEY,
    STORAGE_KEY,
    getSession,
    getValidSession,
    refreshSession,
    saveSession,
    clearSession,
    translateError,
    signIn,
    signUp,
    sendMagicLink,
    signInWithGoogle,
    checkGoogleProviderEnabled,
    sendPasswordReset,
    updatePassword,
    deleteCloudAccount,
    consumeHashSession,
    ask,
    ensureTerms,
    mountAuthWidget
  };
})();
