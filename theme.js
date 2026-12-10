// Light by default. The footer button switches to dark and remembers the choice on this device.
(() => {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = (dark) => {
    if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
    if (meta) meta.content = dark ? "#1C1416" : "#FFF4F7";
    document.querySelectorAll(".theme-toggle").forEach((b) => {
      b.setAttribute("aria-pressed", String(dark));
      b.querySelector(".theme-label").textContent = dark ? "Light mode" : "Dark mode";
    });
  };
  apply(root.dataset.theme === "dark");
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".theme-toggle");
    if (!b) return;
    const dark = root.dataset.theme !== "dark";
    apply(dark);
    try { localStorage.setItem("lf-theme", dark ? "dark" : "light"); } catch (err) {}
  });
})();
