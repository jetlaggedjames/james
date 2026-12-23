// James's block signature, rendered as characters.
//  - drawSignature(pre, widthPx, animate): the homepage name (signs itself, or appears instantly)
//  - header mark: small text version in the nav bar; on hover, light streams out of it as drifting characters
(function () {
  const S = window.SIG, BX = S.box[0], BY = S.box[1], BW = S.box[2] - S.box[0], BH = S.box[3] - S.box[1];
  const CW = 0.6;
  const polyLen = p => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
  const STEPS = S.steps.map(step => step.map(p => ({ p, len: polyLen(p) })));
  const ease = t => 1 - Math.pow(1 - t, 2);
  let T = 0;
  const PLAN = STEPS.map(step => {
    const dur = Math.max(140, Math.max(...step.map(s => s.len)) / 2.4);
    const it = { step, start: T, dur }; T += dur + 60; return it;
  });
  const DRAW_MS = T;

  // rasterize into a C×R grid; prog(stepIndex) → 0..1 drawn
  function raster(C, R, thick, prog) {
    const cells = new Uint8Array(C * R);
    const uc = (C - thick - 1) / BW, ur = uc * CW;
    const y0 = (R - BH * ur) / 2;
    const stepU = 0.3 / uc;
    PLAN.forEach((it, si) => {
      const e = prog(si); if (e <= 0) return;
      for (const s of it.step) {
        let left = s.len * e;
        for (let i = 1; i < s.p.length && left > 0; i++) {
          const [ax, ay] = s.p[i - 1], [bx, by] = s.p[i];
          const seg = Math.hypot(bx - ax, by - ay), use = Math.min(seg, left);
          for (let t = 0; t <= use; t += stepU) {
            const c = Math.round((ax - BX + (bx - ax) * t / seg) * uc);
            const r = Math.round(y0 + (ay - BY + (by - ay) * t / seg) * ur);
            for (let k = 0; k < thick; k++) if (c + k >= 0 && c + k < C && r >= 0 && r < R) cells[r * C + c + k] = 1;
          }
          left -= seg;
        }
      }
    });
    return cells;
  }
  const toText = (cells, C, R) => {
    const out = new Array(R);
    for (let r = 0; r < R; r++) { let s = ""; for (let c = 0, i = r * C; c < C; c++, i++) s += cells[i] ? "#" : " "; out[r] = s; }
    return out.join("\n");
  };
  const gridFor = (cols, thick) => ({ C: cols, R: Math.round(BH * ((cols - thick - 1) / BW) * CW) + 2 });

  window.drawSignature = function (pre, widthPx, animate) {
    const cols = Math.max(48, Math.min(110, Math.round(widthPx / 5.4)));
    const thick = cols >= 70 ? 2 : 1;
    const { C, R } = gridFor(cols, thick);
    pre.style.fontSize = widthPx / (C * CW) + "px";
    if (!animate || !motionOK()) { pre.textContent = toText(raster(C, R, thick, () => 1), C, R); return Promise.resolve(); }
    return new Promise(done => {
      const t0 = performance.now() + 250;
      const tick = now => {
        const t = Math.max(0, now - t0);
        pre.textContent = toText(raster(C, R, thick, si => { const it = PLAN[si]; return ease(Math.min(1, Math.max(0, (t - it.start) / it.dur))); }), C, R);
        t < DRAW_MS ? requestAnimationFrame(tick) : done();
      };
      requestAnimationFrame(tick);
    });
  };

  // ---------------- light: rays of characters shine out from behind the name ----------------
  // host: element the canvas covers · pre: the name · reach: how far the light travels, in px · fade: how softly it ends at the bottom edge, in px · returns { on(), off(), pulse() }
  window.shine = function (host, pre, reach, fade = 26) {
    const cv = document.createElement("canvas"), x = cv.getContext("2d"), F = 9, CWP = F * 0.6, RAMP = ".:-=+*#%"; cv.className = "shine"; cv.setAttribute("aria-hidden", "true"); host.append(cv);
    let raf = 0, lvl = 0, goal = 0, until = 0, last = 0, cells = [], W = 0, H = 0, ink = "";
    function measure() {
      const h = host.getBoundingClientRect(), r = pre.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), css = getComputedStyle(document.documentElement);
      W = h.width; H = h.height; cv.style.width = W + "px"; cv.style.height = H + "px"; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); x.font = `500 ${F}px "IBM Plex Mono",monospace`; x.textBaseline = "top";
      ink = css.getPropertyValue("--blue").trim(); cells = [];
      // which spots of the name's box are open space outside its letters: light fills those too, so no blank block shows around it
      const rows = pre.textContent.split("\n"), nr = rows.length, nc = Math.max(...rows.map(s => s.length)), open = new Uint8Array(nr * nc), todo = [];
      const see = (a, b) => { if (a >= 0 && b >= 0 && a < nr && b < nc && !open[a * nc + b] && (rows[a][b] || " ") === " ") { open[a * nc + b] = 1; todo.push([a, b]); } };
      for (let a = 0; a < nr; a++) { see(a, 0); see(a, nc - 1); } for (let b = 0; b < nc; b++) { see(0, b); see(nr - 1, b); }
      while (todo.length) { const [a, b] = todo.pop(); see(a + 1, b); see(a - 1, b); see(a, b + 1); see(a, b - 1); }
      const ink1 = (px, py) => { const b = Math.floor((px - r.left + h.left) / r.width * nc), a = Math.floor((py - r.top + h.top) / r.height * nr); return a >= 0 && b >= 0 && a < nr && b < nc && !open[a * nc + b]; };
      const blocked = (q, y) => ink1(q - 2, y + F / 2) || ink1(q + CWP / 2, y + F / 2) || ink1(q + CWP + 2, y + F / 2) || ink1(q + CWP / 2, y - 1) || ink1(q + CWP / 2, y + F + 1);
      const cx = r.left - h.left + r.width / 2, cy = r.top - h.top + r.height / 2, hw = r.width / 2 + 3, hh = r.height / 2 + 2;
      for (let y = 1; y + F <= H; y += F) for (let q = 0; q < W; q += CWP) {
        const dx = q + CWP / 2 - cx, dy = y + F / 2 - cy, ex = Math.max(0, Math.abs(dx) - hw), ey = Math.max(0, Math.abs(dy) - hh), e = Math.hypot(ex, ey);
        if (e > reach || blocked(q, y)) continue;   // nothing on top of the letters themselves
        // light fades with distance, and before it would be cut off by the bottom of the canvas
        cells.push([q, y, Math.atan2(dy, dx * .5), e / reach, Math.min(1, (H - y) / fade), Math.random()]);
      }
    }
    function tick(now) {
      const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
      if (until && now > until) { goal = 0; until = 0; }
      lvl += (goal - lvl) * Math.min(1, dt * (goal ? 5 : 2.6)); x.clearRect(0, 0, W, H);
      for (const [q, y, a, e, edge, rnd] of cells) {
        const far = e / Math.max(.05, lvl); if (far >= 1) continue;
        // three sets of rays turning against each other: where they line up, a beam flares
        const beam = .5 + .27 * Math.sin(a * 23 + t * .8) + .2 * Math.sin(a * 37 - t * 1.2 + 2) + .15 * Math.sin(a * 6 - t * .6);
        const v = Math.max(0, beam - .4) * 1.5 * (1 - far) ** 1.15 * lvl * edge; if (v < .035 + rnd * .05) continue;
        x.globalAlpha = Math.min(.9, .16 + v * 1.15); x.fillStyle = ink;
        x.fillText(RAMP[Math.min(7, v * 9.5 + Math.sin(t * 5 + rnd * 40) * .55 | 0)] || ".", q, y);
      }
      x.globalAlpha = 1; if (goal || lvl > .03) raf = requestAnimationFrame(tick); else { raf = 0; lvl = 0; x.clearRect(0, 0, W, H); }
    }
    const go = () => { if (!motionOK()) return; measure(); goal = 1; if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    return { on() { until = 0; go(); }, off() { goal = 0; until = 0; }, pulse(ms = 1100) { go(); until = performance.now() + ms; } };
  };

  // ---------------- the small name in the header ----------------
  const mark = document.querySelector(".mark"), top = document.querySelector(".top");
  if (mark && top) {
    const { C, R } = gridFor(46, 1), pre = mark.querySelector("pre"); pre.textContent = toText(raster(C, R, 1, () => 1), C, R);
    const s = shine(top, pre, 120, 1);
    // it lights up by itself on every page, since phones have no hover and a tap goes straight home
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(() => s.pulse(1300), 350));
    mark.addEventListener("mouseenter", s.on); mark.addEventListener("focus", s.on); mark.addEventListener("mouseleave", s.off); mark.addEventListener("blur", s.off);
    mark.addEventListener("touchstart", () => s.pulse(500), { passive: true });
  }
})();
