// Project pages: status badge, previous / next links, James's own words, and pictures that rain in as characters.
(function () {
  const here = location.pathname.split("/").pop(), i = PROJECTS.findIndex(p => p.href === here), p = PROJECTS[i];
  if (p) {
    document.querySelector(".head h1").insertAdjacentHTML("beforeend", " " + badge(p.status));
    const link = (x, dir) => x ? `<a class="${dir}" href="${x.href}"><span>${dir === "prev" ? "← previous" : "next →"}</span><b>${x.title}</b></a>` : "<i></i>";
    document.querySelector("main.page").insertAdjacentHTML("beforeend",
      `<nav class="pager" aria-label="More projects">${link(PROJECTS[i - 1], "prev")}<a class="up" href="drawer.html?d=projects">all projects</a>${link(PROJECTS[i + 1], "next")}</nav>`);
  }

  // <div class="rain"><img></div>: characters fall, take the photo's colors, and turn into it. The button goes back to text.
  const GLYPHS = "01<>[]{}/\\|=+*:;#%&JAMESjames";
  const RAMP = " .:-=+*#%@";
  document.querySelectorAll(".rain").forEach(box => {
    const img = box.querySelector("img"), cv = document.createElement("canvas"), x = cv.getContext("2d");
    cv.setAttribute("aria-hidden", "true"); box.append(cv);
    box.insertAdjacentHTML("beforeend", '<button type="button" class="tag">as text</button>');
    const btn = box.querySelector(".tag"); let raf = 0, text = false, G = null;

    function grid() {
      const W = box.clientWidth, H = box.clientHeight, d = Math.min(2, devicePixelRatio || 1), cw = Math.max(6.5, Math.min(11, W / 96)), C = Math.ceil(W / cw), R = Math.ceil(H / (cw * 1.7));
      if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
      x.setTransform(d, 0, 0, d, 0, 0); x.textAlign = "center"; x.textBaseline = "middle"; x.font = `500 ${cw * 1.55}px "IBM Plex Mono",monospace`;
      const s = document.createElement("canvas"); s.width = C; s.height = R; const q = s.getContext("2d", { willReadFrequently: true });
      // sample the photo exactly as the page crops it (object-fit: cover)
      const k = Math.max(W / img.naturalWidth, H / img.naturalHeight), sw = W / k, sh = H / k;
      q.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, C, R);
      const css = getComputedStyle(document.documentElement);
      return { d, W, H, C, R, cw, ch: H / R, px: q.getImageData(0, 0, C, R).data, paper: css.getPropertyValue("--paper").trim(), head: css.getPropertyValue("--flame").trim() };
    }
    const color = n => { const o = n * 4, p = G.px, l = (p[o] + p[o + 1] + p[o + 2]) / 3, dark = getComputedStyle(document.documentElement).colorScheme.includes("dark");
      const f = dark ? Math.max(1, 95 / Math.max(24, l)) : Math.min(1, 150 / Math.max(1, l)); return `rgb(${p[o] * f | 0},${p[o + 1] * f | 0},${p[o + 2] * f | 0})`; };

    function run(toText, first) {
      cancelAnimationFrame(raf); G = grid(); text = toText; btn.textContent = toText ? "as photo" : "as text";
      const { C, R, cw, ch, W, H } = G, n = C * R, start = new Float32Array(n), hold = new Float32Array(n), done = new Uint8Array(n), cols = Array.from({ length: n }, (_, i) => color(i));
      const snap = v => Math.round(v * G.d) / G.d;   // whole pixels, so no seams
      const cell = (i, bg) => { const c = i % C, r = (i / C) | 0, cx = snap(c * cw), cy = snap(r * ch), w = snap((c + 1) * cw) - cx, h = snap((r + 1) * ch) - cy; if (bg) { x.fillStyle = G.paper; x.fillRect(cx, cy, w, h); } else x.clearRect(cx, cy, w, h); return [cx + cw / 2, cy + ch / 2]; };
      const settle = i => { if (!toText) { cell(i); return; } const [a, b] = cell(i, true), o = i * 4, l = (G.px[o] + G.px[o + 1] + G.px[o + 2]) / 765; x.fillStyle = cols[i]; x.fillText(RAMP[Math.min(9, 1 + l * 9 | 0)], a, b); };
      if (first) { x.fillStyle = G.paper; x.fillRect(0, 0, W, H); box.classList.add("ready"); }
      if (!motionOK()) { for (let i = 0; i < n; i++) settle(i); return; }
      for (let c = 0; c < C; c++) { const d = Math.random() * 620, sp = 620 + Math.random() * 520; for (let r = 0; r < R; r++) { start[r * C + c] = d + r / R * sp; hold[r * C + c] = 200 + Math.random() * 520; } }
      const t0 = performance.now(); let f = 0;
      const tick = now => {
        const t = now - t0; let left = 0; f++;
        for (let i = 0; i < n; i++) {
          if (done[i]) continue; left++;
          const a = t - start[i]; if (a < 0) continue;
          if (a > hold[i] + 260) { settle(i); done[i] = 1; continue; }
          if (a > 110 && (i + f) % 3) continue;                          // each character changes every third frame
          const late = a > hold[i], [cx, cy] = cell(i, toText || !late);
          x.globalAlpha = late && !toText ? 1 - (a - hold[i]) / 260 : 1;
          x.fillStyle = a < 110 ? G.head : cols[i]; x.fillText(GLYPHS[Math.random() * GLYPHS.length | 0], cx, cy, cw); x.globalAlpha = 1;
        }
        if (left) raf = requestAnimationFrame(tick); else if (!toText) x.clearRect(0, 0, W, H);
      };
      raf = requestAnimationFrame(tick);
    }
    const begin = () => { const io = new IntersectionObserver(e => { if (!e.some(v => v.isIntersecting)) return; io.disconnect(); if (motionOK()) run(false, true); else box.classList.add("ready"); }, { threshold: .15 }); io.observe(box); };
    img.complete && img.naturalWidth ? begin() : (img.onload = begin, img.onerror = () => box.classList.add("ready"));
    btn.onclick = () => run(!text, false);
    let w = 0; new ResizeObserver(() => { if (w && Math.abs(box.clientWidth - w) > 2) { cancelAnimationFrame(raf); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); text = false; btn.textContent = "as text"; } w = box.clientWidth; }).observe(box);
  });
})();
