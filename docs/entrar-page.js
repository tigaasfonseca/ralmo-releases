(async function () {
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

})();
