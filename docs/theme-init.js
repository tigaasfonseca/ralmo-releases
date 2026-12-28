try {
  if (localStorage.getItem("ralmo_web_theme") === "light") {
    document.documentElement.setAttribute("data-theme", "light");
  }
} catch {}
