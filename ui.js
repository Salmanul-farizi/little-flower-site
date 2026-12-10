// Shared by every page: the hand-drawn pink wave under key words, the header, and a smooth FAQ.
(() => {
  const NS = "http://www.w3.org/2000/svg";

  // The app's `Wave` shape: points alternating above and below the middle, joined by a smooth curve.
  function wavePath(width, height, step) {
    const n = Math.max(2, Math.floor(width / step));
    const p = Array.from({ length: n + 1 }, (_, i) => [width * i / n, i % 2 ? height : 0]);
    const at = (i) => p[Math.min(Math.max(i, 0), n)];
    let d = `M${p[0]}`;
    for (let i = 0; i < n; i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2);
      d += `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6},${c[1] - (e[1] - b[1]) / 6} ${c}`;
    }
    return d;
  }

  // Two slightly offset passes, like the app's felt-tip.
  function drawFelt() {
    document.querySelectorAll(".wave").forEach((el) => {
      el.querySelector("svg")?.remove();
      const font = parseFloat(getComputedStyle(el).fontSize);
      const width = el.offsetWidth + font * 0.2, height = font * 0.17, line = font * 0.14, pad = line;
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("width", width + pad * 2);
      svg.setAttribute("height", height + pad * 2);
      svg.style.left = `${-font * 0.1 - pad}px`;
      svg.style.bottom = `${-height / 2 - pad}px`;
      [[line, 0, 0], [line * 0.8, line * 0.06, line * 0.05]].forEach(([w, dx, dy]) => {
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", wavePath(width, height, font * 0.4));
        path.setAttribute("stroke-width", w);
        path.setAttribute("transform", `translate(${pad + dx} ${pad + dy})`);
        svg.append(path);
      });
      el.append(svg);
    });
  }
  drawFelt();
  document.fonts?.ready.then(drawFelt);
  addEventListener("resize", drawFelt);

  // Header: out of the way while scrolling down, back as soon as you scroll up.
  const header = document.querySelector(".site-header");
  // The language list, and on phones the menu with Blog and Contact. One is open at a time.
  const popups = [".lang", ".menu"].map((name) => {
    const box = header.querySelector(name);
    const button = box.querySelector("button");
    const list = button.nextElementSibling;
    return { box, button, list, isOpen: () => button.getAttribute("aria-expanded") === "true" };
  });
  const setOpen = (popup, open) => {
    popup.button.setAttribute("aria-expanded", String(open));
    popup.box.classList.toggle("is-open", open);
    if (popup.list.matches("ul")) popup.list.hidden = !open;
  };
  const closeAll = () => popups.forEach((popup) => setOpen(popup, false));
  const menu = popups[1];
  menu.button.hidden = false; // without scripts the links just stay in the header
  menu.box.classList.add("can-fold");
  let lastY = scrollY;
  addEventListener("scroll", () => {
    const y = Math.max(0, scrollY);
    if (Math.abs(y - lastY) < 6) return;
    const hide = y > lastY && y > 64;
    header.classList.toggle("is-hidden", hide);
    if (hide) closeAll();
    lastY = y;
  }, { passive: true });

  popups.forEach((popup) => popup.button.addEventListener("click", () => {
    const open = !popup.isOpen();
    closeAll();
    setOpen(popup, open);
  }));
  addEventListener("click", (event) => {
    popups.forEach((popup) => { if (!popup.box.contains(event.target)) setOpen(popup, false); });
  });
  addEventListener("keydown", (event) => {
    const popup = popups.find((item) => item.isOpen());
    if (event.key !== "Escape" || !popup) return;
    setOpen(popup, false);
    popup.button.focus();
  });

  // Pricing: monthly or yearly.
  const period = document.querySelector(".period");
  if (period) {
    const price = period.parentElement.querySelector(".price");
    const buttons = [...period.querySelectorAll("button")];
    period.hidden = false;
    buttons.forEach((button) => button.addEventListener("click", () => {
      buttons.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      price.querySelector("b").textContent = button.dataset.price;
      price.querySelector("span").textContent = button.dataset.per;
    }));
  }

  // FAQ: grow and shrink instead of jumping.
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  document.querySelectorAll("details").forEach((box) => {
    const summary = box.querySelector("summary");
    let animation;
    summary.addEventListener("click", (event) => {
      if (still.matches || !box.animate) return;
      event.preventDefault();
      const opening = !box.open || box.classList.contains("closing");
      const from = box.offsetHeight;
      animation?.cancel();
      box.classList.toggle("closing", !opening);
      box.open = true;
      const to = opening ? box.offsetHeight : summary.offsetHeight;
      animation = box.animate({ height: [`${from}px`, `${to}px`] }, { duration: 320, easing: "cubic-bezier(.4, 0, .2, 1)" });
      animation.onfinish = () => {
        box.open = opening;
        box.classList.remove("closing");
      };
    });
  });
})();
