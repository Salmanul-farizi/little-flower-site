// "Try it": the app's birthday sample with the app's own covers. The face positions were found by the same
// code the app uses (assets/birthday.json). The video and the covers are drawn into one canvas, so a cover
// can never lag behind its face. Nothing is drawn until everything needed to cover the faces has loaded.
(() => {
  const root = document.querySelector(".tryit");
  if (!root) return;
  const ART = "/assets/covers/";
  const canvas = root.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const video = root.querySelector("video");
  const play = root.querySelector(".try-play");
  const facesBox = root.querySelector(".try-faces");
  const looksBox = root.querySelector(".try-looks");
  const variantsBox = root.querySelector(".try-variants");
  const slider = root.querySelector(".try-size input");
  const small = document.createElement("canvas"), mid = document.createElement("canvas");

  const FLOWERS = ["white", "pink", "sunny", "lavender", "sky", "coral"];
  const BUDDIES = ["puff", "bean", "pip", "mochi", "dew", "twinkle", "wobble", "sprout"];
  const DOODLES = ["milo", "juno", "kit", "mina", "ivy", "suki", "coco", "theo"];
  const SOLIDS = { charcoal: "#2B2B2E", rose: "#ED738C", sunny: "#FAC740", mint: "#73CCA8", sky: "#6BA8ED", lavender: "#A88FE6" };
  const EMOJI = { smile: ["😊", "#FFCC42"], cool: ["😎", "#FFCC42"], love: ["😍", "#FFCC42"], starry: ["🤩", "#FFCC42"],
    silly: ["😜", "#FFCC42"], bear: ["🐻", "#B8784D"], panda: ["🐼", "#F5F5F5"], cat: ["🐱", "#FAC454"],
    blossom: ["🌸", "#FABDD1"], sun: ["🌞", "#FFD140"] };
  const LOOKS = ["flower", "pixel", "solid", "blur", "buddies", "doodles", "emoji"];

  // As the app opens this sample: the two children covered with flowers, the grown-up showing.
  const faces = {
    1: { covered: true, flower: "sky", buddies: "puff", doodles: "milo" },
    2: { covered: true, flower: "pink", buddies: "mochi", doodles: "juno" },
    3: { covered: false, flower: "white", buddies: "pip", doodles: "kit" },
  };
  const names = { 1: "the boy", 2: "the girl", 3: "the grown-up" };
  const shared = { solid: "charcoal", emoji: "smile" };
  let look = "flower", size = 1, data, index = 0, ready = false, wantsPlay = true, visible = false;

  const images = {};
  const load = (name) => new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { images[name] = img; resolve(); };
    img.onerror = reject;
    img.src = `${ART}${name}.png`;
  });

  function scaled([x, y, w, h]) {
    const W = canvas.width, H = canvas.height;
    return [(x + w / 2) * W - w * W * size / 2, (y + h / 2) * H - h * H * size / 2, w * W * size, h * H * size];
  }

  function clipBox(x, y, w, h) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.3);
    ctx.clip();
  }

  function cover(id, rects) {
    const face = faces[id];
    if (look === "flower") return ctx.drawImage(images[`flower-${face.flower}`], ...scaled(rects.flower));
    if (look === "buddies") return ctx.drawImage(images[`buddy-${face.buddies}`], ...scaled(rects.buddy));
    if (look === "doodles") return ctx.drawImage(images[`doodle-${face.doodles}`], ...scaled(rects.buddy));
    if (look === "emoji") {
      const [x, y, w] = scaled(rects.emoji), r = w / 2;
      const [glyph, backing] = EMOJI[shared.emoji];
      ctx.fillStyle = backing;                         // the solid disk is what hides the face
      ctx.beginPath(); ctx.arc(x + r, y + r, w * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.font = `${w * 0.86}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(glyph, x + r, y + r + w * 0.04);
      return;
    }
    const [x, y, w, h] = scaled(rects.box);
    ctx.save();
    clipBox(x, y, w, h);
    if (look === "solid") {
      ctx.fillStyle = SOLIDS[shared.solid];
      ctx.fillRect(x, y, w, h);
    } else {
      // Pixel: about six blocks across. Blur: shrunk far down, then grown back softly in two steps.
      const cols = look === "pixel" ? 6 : 5, rows = Math.max(2, Math.round(cols * h / w));
      small.width = cols; small.height = rows;
      small.getContext("2d").drawImage(video, x, y, w, h, 0, 0, cols, rows);
      let source = small;
      if (look === "blur") {
        mid.width = cols * 4; mid.height = rows * 4;
        const m = mid.getContext("2d");
        m.imageSmoothingQuality = "high";
        m.drawImage(small, 0, 0, mid.width, mid.height);
        source = mid;
      }
      ctx.imageSmoothingEnabled = look === "blur";
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(source, x, y, w, h);
    }
    ctx.restore();
  }

  function frameAt(time) {
    const frames = data.frames;
    let low = 0, high = frames.length - 1;
    while (low < high) {
      const m = (low + high + 1) >> 1;
      if (frames[m].t <= time + 0.02) low = m; else high = m - 1;
    }
    return low;
  }

  function draw(time = video.currentTime) {
    if (!ready || video.readyState < 2) return;
    index = frameAt(time);
    const found = data.frames[index].f;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    for (const [id, rects] of Object.entries(found)) if (faces[id]?.covered) cover(id, rects);
    // The tap targets follow the faces.
    for (const button of facesBox.children) {
      const rects = found[button.dataset.id];
      button.hidden = !rects;
      if (!rects) continue;
      const [x, y, w, h] = rects.face;
      Object.assign(button.style, { left: `${(x - w * 0.2) * 100}%`, top: `${(y - h * 0.2) * 100}%`,
        width: `${w * 140}%`, height: `${h * 140}%` });
    }
  }

  // Follow the video frame by frame.
  const everyFrame = "requestVideoFrameCallback" in HTMLVideoElement.prototype;
  function tick(_, meta) {
    draw(meta ? meta.mediaTime : video.currentTime);
    if (everyFrame) video.requestVideoFrameCallback(tick);
    else if (!video.paused) requestAnimationFrame(() => tick());
  }

  function syncPlay() {
    if (ready && wantsPlay && visible) video.play().catch(() => {});
    else video.pause();
    play.classList.toggle("is-playing", wantsPlay);
    play.setAttribute("aria-label", wantsPlay ? "Pause the sample" : "Play the sample");
  }

  function labelFace(button) {
    const covered = faces[button.dataset.id].covered;
    button.setAttribute("aria-label", `${covered ? "Show" : "Cover"} ${names[button.dataset.id]}'s face`);
    button.setAttribute("aria-pressed", String(covered));
  }

  function pill(parent, label, selected, content, pick) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", String(selected));
    button.append(content);
    button.addEventListener("click", () => { pick(); variants(); draw(); });
    parent.append(button);
  }
  const art = (name) => Object.assign(new Image(), { src: `${ART}${name}.png`, alt: "" });
  const swatch = (colour) => { const s = document.createElement("span"); s.className = "swatch"; s.style.background = colour; return s; };
  const everyone = (key, value) => Object.values(faces).forEach((f) => (f[key] = value));
  const all = (key, value) => Object.values(faces).filter((f) => f.covered).every((f) => f[key] === value);

  function variants() {
    variantsBox.textContent = "";
    if (look === "flower") FLOWERS.forEach((t) => pill(variantsBox, `${t} flower`, all("flower", t), art(`flower-${t}`), () => everyone("flower", t)));
    if (look === "buddies") BUDDIES.forEach((b) => pill(variantsBox, b, all("buddies", b), art(`buddy-${b}`), () => everyone("buddies", b)));
    if (look === "doodles") DOODLES.forEach((d) => pill(variantsBox, d, all("doodles", d), art(`doodle-${d}`), () => everyone("doodles", d)));
    if (look === "solid") Object.entries(SOLIDS).forEach(([n, c]) => pill(variantsBox, n, shared.solid === n, swatch(c), () => (shared.solid = n)));
    if (look === "emoji") Object.entries(EMOJI).forEach(([n, [g]]) => pill(variantsBox, n, shared.emoji === n, g, () => (shared.emoji = n)));
    if (look === "pixel" || look === "blur") {
      const note = document.createElement("p");
      note.textContent = "Blur and Pixel can leave some detail. Solid hides the most.";
      variantsBox.append(note);
    }
  }

  LOOKS.forEach((name) => {
    const button = looksBox.querySelector(`[data-look="${name}"]`);
    button.addEventListener("click", () => {
      look = name;
      looksBox.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      variants();
      draw();
    });
  });

  Object.keys(faces).forEach((id) => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.id = id;
    button.hidden = true;
    button.addEventListener("click", () => {
      faces[id].covered = !faces[id].covered;
      labelFace(button);
      variants();
      draw();
    });
    labelFace(button);
    facesBox.append(button);
  });

  slider.addEventListener("input", () => { size = Number(slider.value) / 100; draw(); });
  play.addEventListener("click", () => { wantsPlay = !wantsPlay; syncPlay(); });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) wantsPlay = false;

  let started = false;
  async function start() {
    started = true;
    const needed = [...FLOWERS.map((t) => `flower-${t}`), ...BUDDIES.map((b) => `buddy-${b}`), ...DOODLES.map((d) => `doodle-${d}`)];
    try {
      [data] = await Promise.all([fetch("/assets/birthday.json").then((r) => r.json()), ...needed.map(load)]);
    } catch {
      root.querySelector(".try-error").hidden = false;
      return;
    }
    canvas.width = data.w; canvas.height = data.h;
    ready = true;
    video.addEventListener("loadeddata", () => draw());
    video.addEventListener("seeked", () => draw());
    if (everyFrame) video.requestVideoFrameCallback(tick);
    else video.addEventListener("play", () => tick());
    video.preload = "auto";
    video.muted = true;
    video.src = "/assets/sample-birthday.mp4";
    video.load();
    variants();
    syncPlay();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !started) start();
    else syncPlay();
  }, { rootMargin: "200px 0px" }).observe(root);
})();
