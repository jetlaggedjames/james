// The hands-on pieces on project pages. Each one starts only if its element is on the page.
(function () {
  const $ = id => document.getElementById(id), css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim();
  const seen = (el, fn, th = 0.25) => { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); fn(); } }, { threshold: th }); io.observe(el); };
  // runs fn(now, dt) every frame, only while el is on screen
  const whileSeen = (el, fn) => { let raf = 0, last = 0, on = false; const f = t => { const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(t / 1000, dt); raf = on ? requestAnimationFrame(f) : 0; };
    new IntersectionObserver(e => { on = e[0].isIntersecting; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(f); } }).observe(el); };
  const fitCanvas = (c, w, h) => { const d = Math.min(2, devicePixelRatio || 1); c.width = w * d; c.height = h * d; const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); return x; };

  // ---------- Aur beside famous buildings. Everything is in feet; y goes up. ----------
  const hg = $("heights");
  if (hg) {
    const TOP = 3620, ORDER = [0.07, 0.225, 0.39, 0.545, 0.705, 0.885]; let W = 3600, at = [];
    const P = pts => "M" + pts.map(([x, y]) => `${x} ${TOP - y}`).join("L"), both = r => P([...r.map(([y, h]) => [-h, y]), ...r.slice().reverse().map(([y, h]) => [h, y])]) + "Z";
    const line = (d, w = 5) => `<path d="${d}" class="ln" stroke-width="${w}"/>`, body = (d, c = "") => `<path d="${d}" class="bd ${c}"/>`;
    const eif = f => { const k = f / 1083; return k < 0.173 ? 205 - (205 - 118) * (k / 0.173) ** 0.8 : k < 0.348 ? 112 - 48 * ((k - 0.173) / 0.175) ** 0.85 : k < 0.84 ? 60 * (1 - (k - 0.348) / 0.492) ** 1.25 + 13 : 0; };
    const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
    const B = [
      // Statue of Liberty: star fort, pedestal, robe, torch
      body(both([[0, 95], [28, 88], [30, 60], [62, 52], [64, 40], [150, 31], [154, 36]])) + body(P([[-24, 154], [-17, 215], [-19, 252], [-8, 262], [-9, 280], [8, 280], [8, 262], [17, 256], [24, 292], [22, 305], [31, 305], [30, 290], [24, 246], [15, 210], [24, 154]]) + "Z", "hi"),
      // Eiffel Tower
      body(both([...range(0, 906, 40).map(f => [f, eif(f)]), [912, 20], [935, 20], [940, 7], [1010, 5], [1083, 2]]) + `M-118 ${TOP}Q-112 ${TOP - 128} 0 ${TOP - 132}Q112 ${TOP - 128} 118 ${TOP}Z M-58 ${TOP - 196}L-30 ${TOP - 368}H30L58 ${TOP - 196}Z M-26 ${TOP - 392}L0 ${TOP - 660}L26 ${TOP - 392}Z`) + line(range(20, 170, 5).map(f => `M${-eif(f)} ${TOP - f}l55 -26M${eif(f)} ${TOP - f}l-55 -26`).join(""), 6) + body(both([[180, 124], [194, 124]])) + body(both([[372, 70], [386, 70]])) + line(range(420, 880, 12).map(f => `M${-eif(f)} ${TOP - f}L${eif(f + 34)} ${TOP - f - 34}`).join(""), 4),
      // Empire State Building
      body(both([[0, 205], [72, 205], [74, 150], [270, 150], [274, 122], [330, 122], [334, 94], [1010, 94], [1014, 80], [1090, 80], [1094, 62], [1210, 62], [1214, 46], [1250, 46], [1252, 21], [1330, 19], [1372, 9], [1376, 4], [1454, 2]])) + line([-70, -46, -23, 0, 23, 46, 70].map(x => `M${x} ${TOP - 340}V${TOP - 1000}`).join("") + [-126, -108, 108, 126].map(x => `M${x} ${TOP - 80}V${TOP - 262}`).join("") + [-40, -14, 14, 40].map(x => `M${x} ${TOP - 1024}V${TOP - 1200}`).join(""), 7),
      // One World Trade Center: a square base, then eight tall triangles
      body(both([[0, 102], [186, 102], [1368, 74], [1370, 40], [1392, 40], [1394, 8], [1600, 5], [1776, 2]])) + `<path d="${P([[-102, 186], [0, 1368], [102, 186]])}Z" class="hi2"/>` + line(`M-102 ${TOP - 186}H102M-102 ${TOP - 186}L0 ${TOP - 1368}L102 ${TOP - 186}`, 6),
      // Burj Khalifa: 27 setbacks, spiraling
      body(P([[-190, 0], [-190, 180], [-164, 180], [-164, 420], [-140, 420], [-140, 700], [-118, 700], [-118, 960], [-96, 960], [-96, 1240], [-76, 1240], [-76, 1500], [-58, 1500], [-58, 1740], [-42, 1740], [-42, 1950], [-27, 1950], [-27, 2110], [-14, 2110], [-12, 2330], [-5, 2330], [-2, 2717], [2, 2717], [5, 2330], [12, 2330], [14, 2030], [34, 2030], [34, 1850], [50, 1850], [50, 1620], [67, 1620], [67, 1370], [86, 1370], [86, 1100], [107, 1100], [107, 830], [129, 830], [129, 560], [152, 560], [152, 300], [178, 300], [178, 0]]) + "Z") + line([[-140, 420], [-118, 700], [-96, 960], [-76, 1240], [-58, 1500], [-42, 1740], [34, 1850], [50, 1620], [67, 1370], [86, 1100], [107, 830], [129, 560]].map(([x, y]) => `M${x} ${TOP - y + 10}V${TOP}`).join("") + `M0 ${TOP - 2100}V${TOP}`, 5),
    ];
    const N = [["Statue of Liberty", 305], ["Eiffel Tower", 1083], ["Empire State", 1454], ["One World Trade", 1776], ["Burj Khalifa", 2717], ["Aur", 3354]];
    hg.innerHTML = `<div class="hin"><svg aria-hidden="true"></svg><canvas aria-hidden="true"></canvas></div><div class="hl" aria-hidden="true">${N.map(([n, f], i) => `<span style="left:${ORDER[i] * 100}%"${i === 5 ? ' class="me"' : ""}>${n}<b>${f.toLocaleString("en-US")}</b></span>`).join("")}</div>`;
    const cv = hg.querySelector("canvas"), sv = hg.querySelector("svg"), box = hg.querySelector(".hin"); let x, w = 0, h, u;
    // the drawing is as wide as its box, so the buildings spread out on big screens and stay to scale everywhere
    const fit = () => { if (box.clientWidth === w) return; w = box.clientWidth; h = box.clientHeight; u = h / TOP; W = w / u; at = ORDER.map(k => k * W); x = fitCanvas(cv, w, h); cv.style.width = w + "px"; cv.style.height = h + "px"; const px = v => v / u; sv.setAttribute("viewBox", `0 0 ${W} ${TOP}`);
      sv.innerHTML = [1000, 2000, 3000].map(f => `<path d="M0 ${TOP - f}H${W}" class="gl" stroke-width="${px(1)}" stroke-dasharray="${px(2)} ${px(5)}"/><text x="${px(10)}" y="${TOP - f - px(6)}" class="ft" font-size="${px(11)}">${f.toLocaleString("en-US")} ft</text>`).join("") + B.map((b, i) => `<g class="bg" style="--d:${i * 110}ms"><g transform="translate(${at[i]})">${b}</g></g>`).join(""); };
    fit(); addEventListener("resize", fit);
    // the trail: puffs left behind as Aur climbs, which keep rolling and drifting
    const M = 150, puffs = Array.from({ length: M }, (_, i) => ({ f: i / M, a: Math.random() * 6.28, b: Math.random() * 6.28, s: 0.7 + Math.random() * 0.6 })); let born = 0;
    const ship = (X, Y, s) => { x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = css("--ink"); x.beginPath(); x.moveTo(0, -30); x.quadraticCurveTo(3.6, -22, 3.6, -14); x.lineTo(3.6, 0); x.lineTo(-3.6, 0); x.lineTo(-3.6, -14); x.quadraticCurveTo(-3.6, -22, 0, -30); x.fill(); x.beginPath(); x.moveTo(-3.6, -8); x.lineTo(-9, 2); x.lineTo(-3.6, 0); x.moveTo(3.6, -8); x.lineTo(9, 2); x.lineTo(3.6, 0); x.fill(); x.restore(); };
    const draw = t => {
      if (!born) born = t; const calm = !motionOK(), k = calm ? 1 : Math.min(1, (t - born) / 3.4), e = 1 - (1 - k) ** 2.4, X0 = ORDER[5] * w, top = 3354 * e, dark = css("--paper") < "#8"; if (calm) t = 0;
      x.clearRect(0, 0, w, h); const size = Math.max(0.7, Math.min(1.25, h / 560)), wob = Math.sin(t * 1.7) * 1.2 * e, Y = h - top * u, tail = Y + 30 * size;
      for (const p of puffs) {
        const y = h - p.f * (h - tail); if (y < tail - 2) continue; if (p.f * 3354 > top) continue;
        const age = 1 - p.f, r = (3 + age * 15 + 2 * Math.sin(t * 0.9 + p.a)) * size * p.s, dx = (Math.sin(p.f * 9 + t * 0.55) * 5 * age + Math.sin(t * 0.8 + p.b) * (2 + age * 6)) * size + wob * p.f;
        const g = x.createRadialGradient(X0 + dx - r * .25, y - r * .3, 0, X0 + dx, y, r), c = dark ? "205,208,218" : "120,118,112"; g.addColorStop(0, `rgba(${c},${0.34 - age * 0.12})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.beginPath(); x.arc(X0 + dx, y, r, 0, 7); x.fill();
      }
      const L = (22 + Math.random() * 9) * size, fl = x.createLinearGradient(0, tail, 0, tail + L); fl.addColorStop(0, "#fff3c4"); fl.addColorStop(.3, "#ffb52e"); fl.addColorStop(1, "rgba(232,85,45,0)"); x.fillStyle = fl; x.beginPath(); x.moveTo(X0 + wob - 3.4 * size, tail); x.quadraticCurveTo(X0 + wob, tail + L * 1.7, X0 + wob + 3.4 * size, tail); x.fill();
      ship(X0 + wob, tail, size);
    };
    if (!motionOK()) { hg.classList.add("up"); draw(1); } else seen(hg, () => { hg.classList.add("up"); whileSeen(hg, draw); });
  }

  // ---------- Thrust vectoring: a rocket that keeps itself upright. Push it and watch the motor swing. ----------
  const tv = $("tvc");
  if (tv) {
    const rk = tv.querySelector(".rk"), motors = tv.querySelectorAll(".mo"), fl = tv.querySelectorAll(".pl"), say = $("tvcsay"), D = 180 / Math.PI, MAX = 8 / D;
    let th = 0, om = 0, g = 0, next = 2.5, said = 0;
    const push = v => { om += v; next = 6; };
    tv.addEventListener("pointerdown", e => { const b = tv.getBoundingClientRect(); push((e.clientX - b.left) / b.width < 0.36 ? 1.15 : -1.15); });
    document.querySelectorAll("[data-push]").forEach(b => b.onclick = () => push(+b.dataset.push * 1.15));
    const paint = () => { rk.setAttribute("transform", `rotate(${(th * D).toFixed(2)} 300 300)`); motors.forEach(m => m.setAttribute("transform", `rotate(${(g * D).toFixed(2)} ${m.dataset.at})`)); };
    paint();
    if (motionOK()) whileSeen(tv, (t, dt) => {
      next -= dt; if (next < 0) { om += (Math.random() < .5 ? -1 : 1) * (0.25 + Math.random() * 0.35); next = 3 + Math.random() * 3; }
      for (let i = 0; i < 4; i++) { const h = dt / 4, want = Math.max(-MAX, Math.min(MAX, th * 0.55 + om * 0.32)); g += Math.max(-1.6 * h, Math.min(1.6 * h, want - g)); om += (-22 * Math.sin(g) + 0.6 * th - om * 0.25) * h; th += om * h; }
      th = Math.max(-0.6, Math.min(0.6, th)); paint();
      fl.forEach(f => { const k = 0.86 + Math.random() * 0.28; f.setAttribute("transform", `translate(0 ${f.dataset.y}) scale(1 ${k.toFixed(3)}) translate(0 -${f.dataset.y})`); });
      if (t - said > 0.12) { said = t; const f = v => Math.abs(v * D).toFixed(1) + "° " + (Math.abs(v * D) < 0.15 ? "" : v > 0 ? "right" : "left"); say.innerHTML = `<span>rocket leans <b>${f(th)}</b></span><span>motor swings <b>${f(-g)}</b></span>`; }
    });
  }

  // ---------- Two-stage climb: the simulated flight, drawn live. ----------
  const cl = $("climb");
  if (cl) {
    const both = [[0, 0], [.24, 0], [.36, 5], [.45, 9], [.53, 12.8], [.62, 16.8], [.7, 21.5], [.79, 26.7], [.88, 32.2], [.96, 38.5], [1.05, 45.1], [1.2, 57], [1.39, 72.5], [1.6, 89], [1.82, 104], [1.99, 116.5], [2.12, 124.5]];
    const ship = [[2.12, 124.5], [2.3, 137.5], [2.48, 152.2], [2.65, 164.6], [2.82, 178.9], [2.99, 193.4], [3.17, 208.7], [3.34, 223.6], [3.47, 234.5], [3.77, 258.6], [4.02, 277.6], [4.28, 295], [4.54, 311.3], [4.79, 326.2], [5.05, 340], [5.31, 352.5], [5.57, 364.3], [5.82, 374.7], [6.08, 384.4], [6.34, 393.4], [6.59, 401.4], [6.85, 408.7], [7.11, 415.3], [7.37, 421.1], [7.62, 426], [7.88, 430.5], [8.14, 434], [8.4, 436.9], [8.65, 439.2], [8.91, 440.6], [9.17, 441.6], [9.6, 441.6], [9.85, 440.9], [10.4, 438.7], [11, 436.2], [11.5, 433.8], [12, 431.5]];
    const boost = [[2.12, 124.5], [2.31, 136.9], [2.48, 147.3], [2.65, 157], [2.82, 166.7], [2.99, 175], [3.25, 187.5], [3.51, 198.3], [3.77, 208.7], [4.02, 217.7], [4.28, 226], [4.54, 233.6], [4.79, 240.2], [5.05, 246.4], [5.31, 251.6], [5.57, 255.8], [5.82, 259.6], [6.08, 262.7], [6.34, 265.3], [6.59, 266.9], [6.85, 268.2], [7.2, 268.3], [7.62, 267.6], [8.05, 266.2], [8.57, 263.8], [9.08, 261.2], [9.6, 258.9], [10.1, 256.3], [10.6, 253.8], [11.1, 251.4], [11.6, 249], [12, 247]];
    const EV = [[0.24, "Liftoff"], [1.2, "Booster motor burns out"], [2.12, "Stages separate, ship lights"], [3.47, "Ship motor burns out"], [7.2, "Booster parachute"], [9.85, "Ship parachute"]];
    const val = (a, t) => { if (t <= a[0][0]) return a[0][1]; for (let i = 1; i < a.length; i++) if (t <= a[i][0]) { const [p, q] = [a[i - 1], a[i]]; return p[1] + (q[1] - p[1]) * (t - p[0]) / (q[0] - p[0]); } return a[a.length - 1][1]; };
    const cv = cl.querySelector("canvas"), sl = cl.querySelector("input"), out = cl.querySelector(".read"), list = cl.querySelector("ol"), play = cl.querySelector("button");
    list.innerHTML = EV.map(([t, n]) => `<li><button type="button" data-t="${t}"><i>T+${t.toFixed(1)}</i>${n}</button></li>`).join("");
    let x, w, h, t = 12, going = false; const fit = () => { w = cv.clientWidth; h = cv.clientHeight; x = fitCanvas(cv, w, h); draw(); };
    function draw() {
      const L = 40, R = 14, T = 16, Bm = 26, X = s => L + s / 12 * (w - L - R), Y = m => h - Bm - m / 480 * (h - T - Bm); x.clearRect(0, 0, w, h); x.font = '11px "IBM Plex Mono",monospace';
      x.strokeStyle = css("--rule"); x.fillStyle = css("--ink-2"); x.lineWidth = 1; x.textAlign = "right"; x.textBaseline = "middle"; for (const m of [0, 100, 200, 300, 400]) { x.beginPath(); x.moveTo(L, Y(m)); x.lineTo(w - R, Y(m)); x.stroke(); x.fillText(m + (m === 400 ? " m" : ""), L - 6, Y(m)); }
      x.textAlign = "center"; x.textBaseline = "top"; for (const s of [0, 2, 4, 6, 8, 10, 12]) x.fillText(s + (s === 12 ? " s" : ""), Math.min(X(s), w - 14), h - Bm + 8);
      const trace = (a, c, until, wd, al) => { x.globalAlpha = al; x.strokeStyle = c; x.lineWidth = wd; x.lineJoin = x.lineCap = "round"; x.beginPath(); let st = false; for (const [s, m] of a) { if (s > until) { if (st) x.lineTo(X(until), Y(val(a, until))); break; } st ? x.lineTo(X(s), Y(m)) : x.moveTo(X(s), Y(m)); st = true; } x.stroke(); x.globalAlpha = 1; };
      const S = css("--blue-2"), B = css("--flame"), I = css("--ink"); for (const [u, wd, al] of [[12, 1.5, .22], [t, 3, 1]]) { trace(both, I, u, wd, al); trace(boost, B, u, wd, al); trace(ship, S, u, wd, al); }
      const dot = (m, c, burn) => { if (burn) { x.fillStyle = css("--gold"); x.beginPath(); x.arc(X(t), Y(m) + 9, 4 + Math.random() * 2, 0, 7); x.fill(); } x.fillStyle = css("--paper"); x.beginPath(); x.arc(X(t), Y(m), 7.5, 0, 7); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(X(t), Y(m), 5.5, 0, 7); x.fill(); };
      if (t < 2.12) dot(val(both, t), I, going && t > .24 && t < 1.2); else { dot(val(boost, t), B); dot(val(ship, t), S, going && t < 3.47); }
      const a = t < 2.12 ? `<b>${Math.round(val(both, t))} m</b> together` : `<span class="s">ship <b>${Math.round(val(ship, t))} m</b></span> <span class="b">booster <b>${Math.round(val(boost, t))} m</b></span>`; out.innerHTML = `<span>T+${t.toFixed(1)} s</span> ${a}`;
      let k = -1; EV.forEach(([s], i) => { if (t >= s - .001) k = i; }); [...list.children].forEach((l, i) => { l.classList.toggle("past", i <= k); l.classList.toggle("now", i === k); }); sl.value = t;
    }
    const stop = () => { going = false; play.textContent = "replay"; };
    const fly = () => { t = 0; going = true; play.textContent = "pause"; const go = (n, l) => { if (!going) return; t = Math.min(12, t + (n - l) / 1000 * 1.25); draw(); if (t >= 12) return stop(); requestAnimationFrame(m => go(m, n)); }; requestAnimationFrame(n => go(n, n)); };
    play.onclick = () => going ? stop() : fly(); sl.oninput = () => { stop(); t = +sl.value; draw(); }; list.onclick = e => { const b = e.target.closest("button"); if (b) { stop(); t = +b.dataset.t; draw(); } };
    fit(); addEventListener("resize", fit); addEventListener("prefschange", draw); if (motionOK()) seen(cl, fly, .5);
  }

  // ---------- Jupiter: Io's shadow crossing, 40 stacked frames you can drag through. ----------
  const ec = $("eclipse");
  if (ec) {
    const TM = "10:47:25 10:47:55 10:48:26 10:48:56 10:49:27 10:49:58 10:50:28 10:50:58 10:51:29 10:51:59 10:52:29 10:52:59 10:53:30 10:54:00 10:54:31 10:56:20 10:56:50 10:57:21 10:57:51 10:58:22 10:58:52 10:59:22 10:59:53 11:00:23 11:00:53 11:01:24 11:01:54 11:02:24 11:02:55 11:03:25 11:04:12 11:04:42 11:05:12 11:05:42 11:06:13 11:06:43 11:07:13 11:07:43 11:08:14 11:08:44".split(" ").map(s => s.split(":").reduce((a, b) => a * 60 + +b, 0));
    const cv = ec.querySelector("canvas"), x = cv.getContext("2d"), clock = ec.querySelector(".ck"), sl = ec.querySelector("input"), img = new Image(), FW = 700, FH = 590, a = TM[0], z = TM[39]; cv.width = FW * 1.5; cv.height = FH * 1.5; x.imageSmoothingQuality = "high";
    let pos = 0, held = false, dir = 1, wait = 0;
    const paint = () => { const s = a + pos * (z - a); let i = 0; while (i < 38 && TM[i + 1] <= s) i++; const k = Math.min(1, Math.max(0, (s - TM[i]) / (TM[i + 1] - TM[i]))), put = (n, al) => { x.globalAlpha = al; x.drawImage(img, (n % 8) * FW, (n / 8 | 0) * FH, FW, FH, 0, 0, cv.width, cv.height); }; put(i, 1); put(i + 1, k); x.globalAlpha = 1;
      const q = Math.round(s); clock.textContent = [q / 3600 | 0, (q / 60 | 0) % 60, q % 60].map(v => String(v).padStart(2, "0")).join(":") + " UT"; if (!held) sl.value = pos * 1000; };
    img.onload = () => { paint(); ec.classList.add("ready"); if (!motionOK()) return; whileSeen(cv, (t, dt) => { if (held) return; if (wait > 0) { wait -= dt; return; } pos += dir * dt / 9; if (pos >= 1) { pos = 1; wait = 1.6; dir = -3; } if (pos <= 0) { pos = 0; wait = .5; dir = 1; } paint(); }); }; img.src = "img/s/jupiter-frames.jpg";
    let idle; const hold = () => { held = true; clearTimeout(idle); }, free = () => { clearTimeout(idle); idle = setTimeout(() => { held = false; dir = 1; }, 1800); };
    sl.addEventListener("input", () => { hold(); pos = sl.value / 1000; paint(); free(); });
    let px = null; cv.addEventListener("pointerdown", e => { px = e.clientX; hold(); cv.setPointerCapture(e.pointerId); }); cv.addEventListener("pointermove", e => { if (px === null) return; pos = Math.max(0, Math.min(1, pos + (e.clientX - px) / cv.clientWidth * 1.4)); px = e.clientX; paint(); sl.value = pos * 1000; }); ["pointerup", "pointercancel"].forEach(n => cv.addEventListener(n, () => { px = null; free(); }));
  }

  // ---------- The planets in order from the Sun, and at their real sizes. ----------
  const ps = $("planets");
  if (ps) {
    // [name, picture, how much of the picture the planet (or its rings) fills, real width in thousand km, miles across, arcseconds]
    const PL = [["Mars", "p-mars", .84, 6.79, "4,221 mi", '6.4″'], ["Jupiter", "p-jupiter", .89, 142.98, "88,846 mi", '35.6″'], ["Saturn", "p-saturn", .89, 273.6, "74,898 mi", '43.6″'], ["Neptune", "p-neptune", .7, 49.53, "30,775 mi", '2.3″']], stage = ps.querySelector(".pst"), btns = ps.querySelectorAll("button"), note = ps.querySelector(".pn");
    stage.innerHTML = PL.map(([n, f]) => `<div class="pl"><img src="img/s/${f}.jpg" alt="${n}, photographed by James"><span>${n}<b></b></span></div>`).join("");
    const els = [...stage.children], MODES = { photo: { w: () => [1, 1.18, 1.75, .8], l: 5, say: "Each one enlarged to fill its spot." }, sky: { w: () => [6.4, 35.6, 43.6, 2.3], l: 5, say: "How big each one looked through my telescope." }, real: { w: () => PL.map(p => p[3]), l: 4, say: "True sizes next to each other. The distances between them are not." } };
    let mode = "photo", cur = null, raf = 0;
    const target = () => { const W = stage.clientWidth, ph = W < 600, gap = ph ? 14 : 40, w = MODES[mode].w(), room = W - gap * 5, sum = w.reduce((a, b) => a + b), k = Math.min(room / sum, (stage.clientHeight - 70) / Math.max(w[1], w[2] * .5)), px = w.map(v => v * k); let x = (W - px.reduce((a, b) => a + b) - gap * 3) / 2; return px.map(v => { const o = { w: v, x: x + v / 2 }; x += v + gap; return o; }); };
    const put = o => els.forEach((e, i) => { const s = o[i].w / PL[i][2], im = e.firstChild, top = (stage.clientHeight - 46) / 2; e.style.transform = `translate(${o[i].x}px,${top}px)`; im.style.width = im.style.height = s + "px"; }, tidy(o));
    // labels sit under their planet, but never on top of each other or off the edge
    const tidy = o => { const W = stage.clientWidth, hw = W < 600 ? 37 : 60, L = o.map(q => q.x); L.forEach((v, i) => L[i] = Math.max(v, i ? L[i - 1] + hw * 2 : hw)); for (let i = 3; i >= 0; i--) L[i] = Math.min(L[i], i < 3 ? L[i + 1] - hw * 2 : W - hw); els.forEach((e, i) => e.lastChild.style.left = L[i] - o[i].x + "px"); };
    const labels = () => { els.forEach((e, i) => e.querySelector("b").textContent = mode === "photo" ? "" : PL[i][MODES[mode].l]); note.textContent = MODES[mode].say; btns.forEach(b => b.setAttribute("aria-pressed", b.dataset.m === mode)); };
    const go = () => { cancelAnimationFrame(raf); const to = target(), from = cur || to; labels(); if (!motionOK() || !cur) { cur = to; put(cur); return; } const t0 = performance.now(), D = 1500, f = t => { const k = Math.min(1, (t - t0) / D), e = k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2; cur = to.map((o, i) => ({ w: from[i].w * (o.w / from[i].w) ** e, x: from[i].x + (o.x - from[i].x) * e })); put(cur); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
    btns.forEach(b => b.onclick = () => { mode = b.dataset.m; go(); }); go(); let lw = stage.clientWidth; new ResizeObserver(() => { if (stage.clientWidth === lw) return; lw = stage.clientWidth; cur = null; go(); }).observe(stage);
  }

  // ---------- Stacking: noise falls with the square root of the number of frames. ----------
  const sc = $("stack");
  if (sc) {
    const x = sc.getContext("2d"), img = new Image(), sl = $("stackn"), lab = $("stackl");
    img.onload = () => {
      const W = sc.width = 588, H = sc.height = 322; x.drawImage(img, 0, 0, W, H);
      const base = x.getImageData(0, 0, W, H), out = x.createImageData(W, H), N = new Float32Array(W * H);
      for (let i = 0; i < N.length; i += 2) { const u = Math.sqrt(-2 * Math.log(1 - Math.random())), v = 6.2832 * Math.random(); N[i] = u * Math.cos(v); if (i + 1 < N.length) N[i + 1] = u * Math.sin(v); }
      const draw = () => {
        const n = Math.round(4800 ** (sl.value / 100)), a = 105 / Math.sqrt(n);
        for (let i = 0; i < N.length; i++) { const v = base.data[i * 4] + N[i] * a; out.data[i * 4] = out.data[i * 4 + 1] = out.data[i * 4 + 2] = v; out.data[i * 4 + 3] = 255; }
        x.putImageData(out, 0, 0);
        const s = n * 0.2; lab.textContent = `${n.toLocaleString("en-US")} frame${n > 1 ? "s" : ""} · ${s < 60 ? s.toFixed(1) + " seconds" : Math.round(s / 60) + (Math.round(s / 60) === 1 ? " minute" : " minutes")} of light`;
      };
      sl.addEventListener("input", draw); draw();
      if (motionOK()) seen(sc, () => { let used = false; const stop = () => used = true; sl.addEventListener("pointerdown", stop, { once: true }); sl.addEventListener("keydown", stop, { once: true }); const t0 = performance.now(), f = t => { if (used) return; const k = Math.min(1, (t - t0) / 3200); sl.value = k * 100; draw(); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      else { sl.value = 100; draw(); }
    };
    img.src = "img/astro-m42.jpg";
  }

  // ---------- Timeline: the line eases toward wherever you are reading. ----------
  const tl = document.querySelector(".tline");
  if (tl) {
    const st = [...tl.querySelectorAll("section")]; let p = null, raf = 0;
    const step = () => {
      raf = 0; const b = tl.getBoundingClientRect(), y = innerHeight * 0.55, goal = Math.max(0, Math.min(b.height, y - b.top)); p = p === null || !motionOK() ? goal : p + (goal - p) * 0.14; if (Math.abs(goal - p) < .4) p = goal;
      tl.style.setProperty("--p", p.toFixed(1) + "px"); let now = 0; st.forEach((e, i) => { const on = e.offsetTop + 14 <= p; e.classList.toggle("on", on); if (on) now = i; }); st.forEach((e, i) => e.classList.toggle("now", i === now)); if (p !== goal) ask();
    }, ask = () => { if (!raf) raf = requestAnimationFrame(step); };
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); step();
    if (motionOK()) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" }); st.forEach(s => { s.classList.add("wait"); io.observe(s); }); }
  }
})();
