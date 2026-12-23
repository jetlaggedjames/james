// Small living details: tonight's moon and a "launch to top" rocket in the footer, and numbers that roll into place.
(function () {
  const footer = document.querySelector("footer"); if (!footer) return;

  // ---- the Moon right now (Meeus, short form; good to about 1%) ----
  function moon(date) {
    const T = (date / 86400000 + 2440587.5 - 2451545) / 36525, r = Math.PI / 180;
    const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T;
    const s = x => Math.sin(x * r);
    const i = 180 - D - 6.289 * s(m) + 2.1 * s(M) - 1.274 * s(2 * D - m) - 0.658 * s(2 * D) - 0.214 * s(2 * m) - 0.11 * s(D);
    const e = ((180 - i) % 360 + 360) % 360;                      // 0 new, 90 first quarter, 180 full, 270 last quarter
    const lit = (1 + Math.cos(i * r)) / 2;
    const name = lit < 0.01 ? "new moon" : lit > 0.99 ? "full moon"
      : Math.abs(e - 90) < 6 ? "first quarter" : Math.abs(e - 270) < 6 ? "last quarter"
      : (e < 180 ? "waxing " : "waning ") + (lit < 0.5 ? "crescent" : "gibbous");
    return { e, lit, name };
  }
  // the real face of the Moon (NASA map), lit from where the Sun is right now
  const face = new Image(), ready = new Promise(r => { face.onload = r; }); face.src = "img/moon.jpg";
  function drawMoon(c, { e }, px) {
    const S = c.width = c.height = Math.round(px * Math.min(3, Math.max(2, devicePixelRatio || 1)));
    const x = c.getContext("2d", { willReadFrequently: true }); x.imageSmoothingQuality = "high"; x.drawImage(face, 0, 0, S, S);
    const im = x.getImageData(0, 0, S, S), d = im.data, a = e * Math.PI / 180, sx = Math.sin(a), sz = -Math.cos(a), R = S / 2;
    for (let j = 0, i = 0; j < S; j++) for (let k = 0; k < S; k++, i += 4) {
      const u = (k + 0.5) / R - 1, v = 1 - (j + 0.5) / R, q = Math.sqrt(u * u + v * v), edge = Math.min(1, Math.max(0, (1 - q) * R));
      if (!edge) { d[i + 3] = 0; continue; }
      const sun = u * sx + Math.sqrt(Math.max(0, 1 - q * q)) * sz, day = Math.max(0, Math.min(1, (sun + 0.03) * 5)) * (0.62 + 0.38 * Math.sqrt(Math.max(0, sun))), g = d[i] * (0.055 + day * 0.97);
      d[i] = g + 5 * (1 - day); d[i + 1] = g * 0.985 + 6 * (1 - day); d[i + 2] = g * 0.95 + 10 * (1 - day); d[i + 3] = 255 * edge;
    }
    x.putImageData(im, 0, 0);
  }
  window.MOON = { at: moon, draw: (c, m, px) => ready.then(() => drawMoon(c, m, px)) };
  const now = moon(Date.now());
  const updated = footer.lastElementChild;
  updated.insertAdjacentHTML("beforebegin", `
    <a class="moon" href="sky.html" title="What's up tonight"><canvas aria-hidden="true"></canvas><span>moon now<br><b>${now.name}, ${Math.round(now.lit * 100)}%</b></span></a>
    ${document.querySelector(".stage") ? "" : `<button class="launch" type="button" aria-label="Back to the top"><span aria-hidden="true">launch ↑</span></button>`}`);
  MOON.draw(footer.querySelector(".moon canvas"), now, 54);
  dispatchEvent(new Event("moonready"));

  // ---- launch: a text rocket climbs the screen and takes the page to the top with it ----
  const SHIP = [
    "    /\\    ",
    "   /##\\   ",
    "  |####|  ",
    " /|####|\\ ",
    "  |####|  ",
    "  |####|  ",
    " /|####|\\ ",
    " \\|####|/ ",
    "  |XXXX|  ",
    " =|::::|= ",
    "  |::::|  ",
    "  |::::|  ",
    "  |::::|  ",
    "  |::::|  ",
    "  |::::|  ",
    " /|::::|\\ ",
    "  |_/\\_|  "].join("\n");
  const plume = () => {
    let s = "";
    for (let y = 0; y < 26; y++) {
      const f = y / 26, half = 1.6 + f * 3.2;
      for (let x = -5; x < 5; x++) {
        const d = Math.abs(x + 0.5) / half, k = (1 - d) * (1 - f * 0.85) * (0.55 + Math.random() * 0.7);
        s += d > 1 || k < 0.1 ? " " : k > 0.75 ? "#" : k > 0.5 ? "*" : k > 0.3 ? "+" : k > 0.18 ? ":" : ".";
      }
      s += "\n";
    }
    return s;
  };
  let flying = false;
  const btn = footer.querySelector(".launch");
  if (btn) btn.onclick = () => {
    if (!motionOK()) { scrollTo(0, 0); return; }
    if (flying) return; flying = true;
    const el = document.createElement("div");
    el.className = "rocket"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<pre class="ship"></pre><pre class="plume"></pre>`;
    el.firstChild.textContent = SHIP; document.body.appendChild(el);
    const flame = el.lastChild, H = innerHeight, ship = el.firstChild.offsetHeight, total = el.offsetHeight;
    const y0 = scrollY, HOLD = 650, CLIMB = 1700, t0 = performance.now();
    let tick = 0, last = null;
    const frame = t => {
      const dt = t - t0;
      if (tick++ % 3 === 0) flame.textContent = plume();
      const rise = Math.min(1, dt / HOLD), c = Math.max(0, (dt - HOLD) / CLIMB), k = Math.min(1, c) ** 2.4;
      // rolls up from below, sits on its flame for a moment, then goes
      const pad = H - ship - 34, from = H + 10;
      const y = (from + (pad - from) * (1 - (1 - rise) ** 3)) * (1 - k) - (total + 20) * k;
      const shake = c < 0.35 ? (Math.random() - 0.5) * 2.4 : 0;
      el.style.transform = `translate(calc(-50% + ${shake}px), ${y}px)`;
      flame.style.opacity = rise < 0.55 ? 0 : 1;
      // the reader can take over at any time by scrolling
      if (last !== null && Math.abs(scrollY - last) > 4) last = NaN;
      if (last === null || last === last) { scrollTo({ top: y0 * (1 - k), behavior: "instant" }); last = scrollY; }
      if (c < 1) requestAnimationFrame(frame); else { el.remove(); flying = false; }
    };
    requestAnimationFrame(frame);
  };

  // ---- numbers in the stat boxes roll, then lock in from left to right ----
  if (motionOK() && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      const el = en.target, end = el.textContent, n = (end.match(/\d/g) || []).length, t0 = performance.now(), D = 420 + n * 130;
      el.setAttribute("aria-label", end);
      let lastT = 0;
      const step = t => {
        const p = (t - t0) / D;
        if (p >= 1) { el.textContent = end; el.removeAttribute("aria-label"); return; }
        if (t - lastT > 45) { lastT = t; let k = 0; el.textContent = end.replace(/\d/g, d => (k++ + 1) / (n + 0.5) < p ? d : (Math.random() * 10) | 0); }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: 0.6 });
    document.querySelectorAll(".stats b").forEach(b => /\d/.test(b.textContent) && io.observe(b));
  }
})();
