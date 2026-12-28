(async function () {
  const ALLOWED_APK_PREFIX = "https://github.com/tigaasfonseca/ralmo-releases/releases/download/";

  // Mobile drawer
  const menuBtn = document.getElementById("mobileMenuBtn");
  const drawer = document.getElementById("mobileDrawer");
  menuBtn?.addEventListener("click", () => {
    const open = drawer.classList.toggle("open");
    menuBtn.querySelector("use")?.setAttribute("href", open ? "#i-x" : "#i-menu");
  });

  // Handle magic-link / recovery hash redirect if present
  if (window.RalmoAuth) {
    const fromHash = await window.RalmoAuth.consumeHashSession();
    if (fromHash) {
      window.location.href = "dashboard.html";
      return;
    }
    const existing = await window.RalmoAuth.getValidSession();
    if (existing && sessionStorage.getItem("ralmo_pending_recovery") !== "1") {
      window.location.replace("dashboard.html");
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const initialMode = params.get("modo") === "criar" ? "signup" : "signin";
    window.RalmoAuth.mountAuthWidget(document.getElementById("fullAuthWidget"), {
      initialMode,
      onSuccess: () => {
        window.location.href = "dashboard.html";
      }
    });
  }

  // Auto-resolve latest direct APK download URL (with origin allowlist check)
  const apkLinks = document.querySelectorAll("[data-apk-download]");
  if (apkLinks.length && typeof fetch === "function") {
    fetch("https://api.github.com/repos/tigaasfonseca/ralmo-releases/releases/latest", {
      headers: { Accept: "application/vnd.github+json" }
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((release) => {
        const asset = release?.assets?.find(
          (a) =>
            a &&
            /^ralmo-mobile-.*\.apk$/i.test(a.name || "") &&
            typeof a.browser_download_url === "string" &&
            a.browser_download_url.startsWith(ALLOWED_APK_PREFIX)
        );
        if (!asset) return;
        apkLinks.forEach((l) => {
          l.setAttribute("href", asset.browser_download_url);
          l.setAttribute("title", `Download direto do APK Android (${release.tag_name || "beta"})`);
        });
      })
      .catch(() => {});
  }
})();
