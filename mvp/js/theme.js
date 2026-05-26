(function applyThemeOnLoad() {
  const savedTheme = localStorage.getItem("daagram_theme") || "sofia";
  document.body.setAttribute("data-theme", savedTheme);
})();