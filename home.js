// Little Flower home page: smooth scrolling (Lenis) and the scroll-driven hero and story sections.
// Timings follow the reference: every value is a function of how far the section has scrolled, in screen heights.
// With Reduce Motion the CSS shows everything in place and none of this runs.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const range = (v, a, b) => clamp((v - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const vw = () => innerWidth / 100;

  // ---------- Hero ----------
  const hero = document.querySelector(".hero-scroll");
  const track = hero.querySelector(".hero-track");
  const base = hero.querySelector(".hero-row.base");
  const overlay = hero.querySelector(".hero-row.overlay");
  const pills = [...hero.querySelectorAll(".hpill")];
  const pill = pills[0];
  const flower = hero.querySelector(".hflower");
  const desc = hero.querySelector(".hero-desc");

  function drawHero(scrollY) {
    const H = innerHeight;
    const P = -hero.getBoundingClientRect().top;

    // Screen 1: the pill shrinks from a long capsule to a circle, then turns dark.
    const shrink = easeInOut(range(P, 0, 0.9 * H));
    const long = parseFloat(getComputedStyle(base).getPropertyValue("--pill-long"));
    pills.forEach((p) => (p.style.width = `${lerp(long, 0.565, shrink)}em`));
    pill.classList.toggle("is-dot", shrink > 0.98);
    flower.style.transform = `rotate(${-scrollY * 0.1}deg)`;

    // Screens 2 and 3: slide the line left so it ends at the right edge, and wipe ink across it.
    const travel = Math.max(0, base.offsetWidth - (innerWidth - 2 * track.offsetLeft)); // ends on the page padding
    const move = easeInOut(range(P, 1.0 * H, 2.9 * H));
    track.style.transform = `translate3d(${-move * travel}px, -50%, 0)`;
    const reveal = range(P, 0.55 * H, 2.95 * H);
    overlay.style.clipPath = `inset(-10% ${(1 - reveal) * 100}% -10% 0)`;

    // The description stays in view at the bottom right, and fades as the line starts to move.
    const fade = range(P, 0.75 * H, 1.05 * H);
    desc.style.opacity = 1 - fade;
    desc.style.transform = `translate3d(0, ${fade * 12}px, 0)`;
  }

  // ---------- Story ----------
  const story = document.querySelector(".story");
  const panel = story.querySelector(".story-panel");
  const ink = story.querySelector(".statement.ink");
  const light = ink.cloneNode(true); // the same sentence drawn over the panel, shown only where the panel covers it
  light.classList.replace("ink", "light");
  ink.after(light);
  const both = (sel) => [...ink.querySelectorAll(sel), ...light.querySelectorAll(sel)];
  const tileSlots = both(".slot-tiles");
  const tileRows = [ink, light].map((s) => [...s.querySelectorAll(".tile")]);
  const arrowSlots = both(".slot-arrow");
  const buttonSlots = both(".slot-button");
  const lines = [ink, light].map((s) => [...s.querySelectorAll(".s-line")]);
  const steps = story.querySelector(".steps");
  const big = story.querySelector(".steps-big");
  const small = story.querySelector(".steps-small");
  const stackWrap = story.querySelector(".stack-wrap");
  const cards = [...story.querySelectorAll(".s-card")];
  const tileStart = tileRows[0].map((t) => {
    const cs = getComputedStyle(t);
    return { sx: cs.getPropertyValue("--sx"), sy: cs.getPropertyValue("--sy"), r: parseFloat(cs.getPropertyValue("--r")) };
  });

  // The card stack, as on the reference: once it has fanned out, the front card moves to the back every
  // 2 seconds. Cards glide for 0.6 s and change layer on the way (see .s-card). A click brings a card forward.
  const order = cards.map((_, i) => i); // front first
  let fanned = false, hovering = false, timer = 0, side = 0;

  function layout() {
    side = stackWrap.offsetWidth;
    order.forEach((index, depth) => {
      const card = cards[index], d = fanned ? depth : 0;
      card.style.zIndex = String(cards.length - depth);
      card.style.transform = `translate3d(${d * 0.0781 * side}px, ${-d * 0.1172 * side}px, 0) scale(${fanned ? 1 : 0.8})`;
      card.setAttribute("aria-pressed", String(depth === 0));
    });
  }

  function cycle(delay = 2000) {
    clearTimeout(timer);
    if (!fanned || hovering) return;
    timer = setTimeout(() => {
      order.push(order.shift());
      layout();
      cycle();
    }, delay);
  }

  function setFanned(value) {
    if (value === fanned) return;
    fanned = value;
    if (!fanned) order.sort((a, b) => a - b);
    layout();
    cycle();
  }

  cards.forEach((card, i) => {
    const select = () => {
      order.splice(order.indexOf(i), 1);
      order.unshift(i);
      layout();
      cycle(6000); // time to look at the card that was asked for
    };
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.addEventListener("click", select);
    card.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      select();
    });
  });
  // Hold still while a mouse is over the stack, so the card being aimed at does not move away.
  const stack = story.querySelector(".stack");
  stack.addEventListener("pointerover", (e) => { if (e.pointerType === "mouse") { hovering = true; clearTimeout(timer); } });
  stack.addEventListener("pointerout", (e) => { if (e.pointerType === "mouse" && !stack.contains(e.relatedTarget)) { hovering = false; cycle(); } });
  layout();

  function drawStory() {
    const H = innerHeight;
    const P = -story.getBoundingClientRect().top;
    const entry = clamp((P + H) / H); // 0 when the section's top is at the bottom of the screen, 1 when it pins
    const h = P / H; // screens scrolled since it pinned

    // While it arrives: the three tiles fly in from around the page, one after another.
    const gone = range(h, 0.65, 0.85);
    tileRows.forEach((row) => row.forEach((tile, i) => {
      const t = easeOut(range(entry, 0.15 + i * 0.12, 0.75 + i * 0.12));
      const k = 1 - t, s = tileStart[i];
      tile.style.opacity = Math.min(range(t, 0, 0.3), 1 - gone);
      tile.style.transform = `translate3d(calc(${s.sx} * ${k}), calc(${s.sy} * ${k}), 0) scale(${lerp(3, 1, t) * (1 - 0.4 * gone)}) rotate(${s.r * k}deg)`;
    }));

    // Pinned, screen 1: the light pink panel rises over the sentence.
    const rise = 1 - range(h, 0.05, 0.85);
    panel.style.transform = `translate3d(0, ${rise * 100}%, 0)`;
    light.style.clipPath = `inset(${rise * 100}% 0 0 0)`;

    // The button closes first, then the arrow, then the tiles' gap.
    const b = easeInOut(range(h, 0.3, 0.55));
    buttonSlots.forEach((el) => { el.style.width = `${18 * (1 - b)}vw`; el.style.opacity = 1 - b; });
    const a = easeInOut(range(h, 0.45, 0.7));
    arrowSlots.forEach((el) => (el.style.width = `${10 * (1 - a)}vw`));
    const t = easeInOut(range(h, 0.7, 1.0));
    tileSlots.forEach((el) => (el.style.width = `${18 * (1 - t)}vw`));

    // Screen 2: the words drop out of their lines.
    lines.forEach((ls) => ls.forEach((line, i) => {
      const d = easeInOut(range(h, 1.3 + i * 0.06, 1.62 + i * 0.06));
      line.querySelectorAll(".bw > span").forEach((w) => (w.style.transform = `translate3d(0, ${d * 115}%, 0)`));
    }));

    // The description and the card stack rise in, and stay until the section scrolls away.
    const inn = easeOut(range(h, 1.55, 1.95));
    const show = inn;
    [big, small].forEach((el) => {
      el.style.opacity = show;
      el.style.transform = `translate3d(0, ${(1 - inn) * 40}%, 0)`;
    });
    stackWrap.style.opacity = show;
    stackWrap.style.transform = `translate3d(0, ${(1 - inn) * 15}vw, 0)`;
    steps.style.pointerEvents = show > 0.9 ? "auto" : "none";

    setFanned(inn > 0.5 && P < story.offsetHeight);
    if (stackWrap.offsetWidth !== side) layout();
  }

  const draw = () => { drawHero(scrollY); drawStory(); };

  // Smooth scrolling, like the reference (Lenis). Falls back to native scrolling if it did not load.
  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: true });
    lenis.on("scroll", draw);
    const raf = (time) => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  } else {
    let queued = false;
    addEventListener("scroll", () => {
      if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); }
    }, { passive: true });
  }
  addEventListener("resize", draw);
  document.fonts?.ready.then(draw);
  draw();
})();
