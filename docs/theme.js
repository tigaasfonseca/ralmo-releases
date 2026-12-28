// Ralmo Shared Theme Controller — Obsidian Dark <-> Editorial Daylight
(function () {
  const KEY = "ralmo_web_theme";
  const root = document.documentElement;

  function get() {
    try {
      return localStorage.getItem(KEY) === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  }

  function isLight() {
    return root.getAttribute("data-theme") === "light";
  }

  function syncUi(theme) {
    const light = theme === "light";
    if (light) {
      root.setAttribute("data-theme", "light");
    } else {
      root.removeAttribute("data-theme");
    }
    const btn = document.getElementById("themeToggle");
    const iconUse = document.querySelector("#themeIcon use");
    if (iconUse) {
      iconUse.setAttribute("href", light ? "#i-moon" : "#i-sun");
    }
    if (btn) {
      const label = light ? "Ativar modo escuro" : "Ativar modo claro";
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      btn.setAttribute("aria-pressed", String(light));
    }
  }

  function apply(theme, persist = true) {
    const next = theme === "light" ? "light" : "dark";
    if (persist) {
      try {
        localStorage.setItem(KEY, next);
      } catch {}
    }
    syncUi(next);
    window.dispatchEvent(
      new CustomEvent("ralmo:themechange", {
        detail: { theme: next, isLight: next === "light" },
      })
    );
  }

  function toggle() {
    const btn = document.getElementById("themeToggle");
    apply(isLight() ? "dark" : "light", true);
    if (btn) {
      btn.classList.add("is-rotated");
      setTimeout(() => btn.classList.remove("is-rotated"), 360);
    }
  }

  // Initial sync (pairs with inline anti-FOUC script in <head>)
  syncUi(get());

  // Bind toggle button(s)
  function bind() {
    syncUi(get());
    const btn = document.getElementById("themeToggle");
    if (btn && btn.dataset.themeBound !== "1") {
      btn.dataset.themeBound = "1";
      btn.addEventListener("click", toggle);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }

  // Cross-tab sync
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      apply(e.newValue === "light" ? "light" : "dark", false);
    }
  });

  window.RalmoTheme = { get, isLight, apply, toggle };
})();
