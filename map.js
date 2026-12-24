// Where each Starbase photo was taken from, on USGS aerial imagery redrawn as characters.
// Spots are placed by hand (the camera has no GPS). f: compass direction faced, from what's in the picture or where the Sun was.
(function () {
  const root = document.getElementById("map"); if (!root) return;
  const PAD = [-97.1573, 25.9972], BAY = [-97.1866, 25.9874], KX = Math.cos(25.98 * Math.PI / 180), r = Math.PI / 180;
  const to = (a, b) => (Math.atan2((b[0] - a[0]) * KX, b[1] - a[1]) / r + 360) % 360;
  const OUT = [-97.2052, 25.9617], ROAD = [-97.1583, 25.9986], WEST = [-97.1608, 25.9977], SITE = [-97.1842, 25.9868], AIR = [-97.171, 26.0055];
  const SPOTS = [
    { id: "outpost", n: "Rocket Ranch Outpost", at: OUT, view: [-97.1795, 25.9802, .098], p: [["f15-ten-rockets", to(OUT, PAD)], ["18", to(OUT, PAD)], ["bp-img_8047", to(OUT, PAD)], ["5", to(OUT, PAD)], ["6", 64], ["bp-img_8153", 72], ["bp-img_8167", 74], ["7", 60], ["20", to(OUT, PAD)], ["23", to(OUT, PAD)], ["f15-catch-composite", to(OUT, PAD)], ["17", to(OUT, PAD)]] },
    { id: "road", lab: "up", n: "Roadside at the pads", at: ROAD, view: [-97.1574, 25.9973, .0125], p: [["11", 142], ["8", to(ROAD, PAD)], ["10", to(ROAD, PAD)], ["19", to(ROAD, PAD)], ["22", to(ROAD, PAD)], ["9", 96], ["bp-img_7117", 118], ["bp-img_7114", 122], ["1", 125], ["bp-img_7156", to(ROAD, PAD)], ["bp-img_7158", to(ROAD, PAD)]] },
    { id: "rollout", lab: "down", n: "Rollout crowd", at: WEST, view: [-97.1665, 25.9952, .03], p: [["bp-img_7410", 98], ["bp-img_7274", to(WEST, BAY)], ["bp-img_7300", to(WEST, BAY)], ["bp-img_7308", to(WEST, BAY)], ["bp-img_7319", 230], ["bp-img_7341", 214], ["bp-img_7359", 150], ["bp-img_7370", 96], ["bp-img_7422", 100]] },
    { id: "site", n: "Build site", at: SITE, view: [-97.184, 25.9872, .024], p: [["bp-img_7093", 300], ["bp-img_7089", 300], ["21", 305], ["bp-img_7080", 305], ["bp-img_7478", 290], ["bp-img_7476", 250]] },
    { id: "air", n: "Helicopter", at: AIR, view: [-97.1665, 25.9965, .055], p: [["bp-img_7700", 118], ["bp-img_7606", 112], ["3", 150], ["bp-img_7760", 150], ["bp-img_7753", 220]] }
  ];
  const file = f => { const p = PHOTOS.find(p => p.src === `img/${f}.jpg`); return { src: `img/${f}.jpg`, thumb: p && p.thumb || `img/t/${f}.jpg`, name: p ? p.name : "Fourteen exposures of the ship coming down" }; };
  const cv = root.querySelector("canvas"), x = cv.getContext("2d"), box = root.querySelector(".mapv"), pins = root.querySelector(".pins"), strip = root.querySelector(".mapstrip"), shot = root.querySelector(".mapshot"), say = root.querySelector(".mapsay");
  // the two pictures under the map: [file, west, south, east, north]
  const SRC = [["map-starbase", -97.222, 25.951, -97.1245, 26.0095], ["map-pads", -97.1672, 25.9902, -97.1488, 26.0008]].map(([f, w, s, e, n]) => ({ f, w, s, e, n }));
  const load = q => new Promise(y => { const i = new Image(); i.onload = () => { const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0); q.W = c.width; q.H = c.height; q.d = g.getImageData(0, 0, c.width, c.height).data; y(); }; i.onerror = y; i.src = `img/${q.f}.jpg`; });
  const LINES = [["road", [[-97.2239, 25.9640], [-97.2154, 25.9657], [-97.2073, 25.9678], [-97.2037, 25.9704], [-97.2007, 25.9732], [-97.1972, 25.9758], [-97.1910, 25.9814], [-97.1852, 25.9864], [-97.1818, 25.9900], [-97.1797, 25.9917], [-97.1744, 25.9915], [-97.1698, 25.9922], [-97.1663, 25.9933], [-97.1620, 25.9958], [-97.1593, 25.9975], [-97.1572, 25.9982], [-97.1543, 25.9976], [-97.1510, 25.9969]]], ["river", [[-97.2239, 25.9586], [-97.2212, 25.9568], [-97.2185, 25.9578], [-97.2147, 25.9601], [-97.2108, 25.9636], [-97.2081, 25.9643], [-97.2063, 25.9636], [-97.2055, 25.9590], [-97.2037, 25.9578], [-97.1984, 25.9585], [-97.1957, 25.9569], [-97.1934, 25.9551], [-97.1899, 25.9539], [-97.1876, 25.9544], [-97.1866, 25.9565], [-97.1869, 25.9586], [-97.1852, 25.9599], [-97.1806, 25.9610], [-97.1779, 25.9619], [-97.1767, 25.9649], [-97.1756, 25.9661], [-97.1736, 25.9654], [-97.1705, 25.9617], [-97.1667, 25.9601], [-97.1620, 25.9610], [-97.1593, 25.9622], [-97.1578, 25.9615], [-97.1582, 25.9579], [-97.1593, 25.9544], [-97.1603, 25.9500]]], ["river", [[-97.1551, 25.9501], [-97.1520, 25.9513], [-97.1489, 25.9534], [-97.1473, 25.9564]]]];
  const RAMP = " .:-=+*#%@"; let W = 0, H = 0, F = 9, view = SPOTS[0].view.slice(), cur = 0, pic = 0, beam = 0, raf = 0, born = 0;
  const px = p => { const s = W / (view[2] * KX); return [W / 2 + (p[0] - view[0]) * KX * s, H / 2 - (p[1] - view[1]) * s]; };

  function size() { const d = Math.min(2, devicePixelRatio || 1); W = box.clientWidth; H = box.clientHeight; F = W < 600 ? 7 : 9; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
  function draw(now) {
    const A = F * .6, s = W / (view[2] * KX), step = view[2] / W; x.clearRect(0, 0, W, H); x.font = `600 ${F}px "IBM Plex Mono",monospace`; x.textBaseline = "top"; let last = "";
    const [a, b] = px(SPOTS[cur].at), dir = (SPOTS[cur].p[pic][1] - 90) * r, wide = 4.5 * r, age = born ? now - born : 1e4;
    const lines = new Map(); if (view[2] > .018) LINES.forEach(([t, P]) => P.slice(1).forEach((q, i) => { const [x0, y0] = px(P[i]), [x1, y1] = px(q), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3); for (let j = 0; j <= n; j++) lines.set(Math.round((x0 + (x1 - x0) * j / n - A / 2) / A) + "," + Math.round((y0 + (y1 - y0) * j / n - F / 2) / F), t); }));
    for (let cy = 0; cy < H; cy += F) for (let cx = 0; cx < W; cx += A) {
      const lo = view[0] + (cx + A / 2 - W / 2) * step, la = view[1] - (cy + F / 2 - H / 2) / s, q = SRC[1].d && view[2] < .05 && lo > SRC[1].w && lo < SRC[1].e && la > SRC[1].s && la < SRC[1].n ? SRC[1] : SRC[0];
      if (!q.d || lo < q.w || lo > q.e || la < q.s || la > q.n) continue;
      if (age < 900 && ((cx * 7.3 + cy * 13.7) % 97) / 97 * 700 > age) continue;
      const i = (Math.floor((q.n - la) / (q.n - q.s) * q.H) * q.W + Math.floor((lo - q.w) / (q.e - q.w) * q.W)) * 4; let R = q.d[i], G = q.d[i + 1], B = q.d[i + 2]; const l = (R * .3 + G * .59 + B * .11) / 255;
      const sea = B > R + 14, u = Math.max(0, Math.min(1, (l - .24) / .42)), key = Math.round(cx / A) + "," + Math.round(cy / F), via = lines.get(key); let g = sea ? .12 + u * .55 : .1 + u * .8, m = (R + G + B) / 3, k = (sea ? 60 + u * 110 : 46 + u * 125) / Math.max(1, m); R = m + (R - m) * 1.2; G = m + (G - m) * 1.1; B = m + (B - m) * 1.7; if (via === "river") { R = 60; G = 122; B = 190; k = 1; g = .55; } else if (via) { R = 255; G = 206; B = 128; k = 1; g = .62; }
      const dx = cx + A / 2 - a, dy = cy + F / 2 - b, e = Math.hypot(dx, dy); let off = Math.atan2(dy, dx) - dir; off = Math.abs(Math.atan2(Math.sin(off), Math.cos(off)));
      let c; if (off < wide && e < beam && e > 9) { const h = 1 - e / beam * .45; c = `rgb(${165 * h | 0},${195 * h | 0},${255 * h | 0})`; g = Math.max(g, .5 * h); } else c = `rgb(${R * k >> 3 << 3},${G * k >> 3 << 3},${(B * k + 8) >> 3 << 3})`;
      if (c !== last) x.fillStyle = last = c; x.fillText(RAMP[Math.max(1, Math.min(9, g * 10 | 0))], cx, cy);
    }
    [...pins.children].forEach(p => { const [u, v] = px(p.at); p.style.transform = `translate(${u.toFixed(1)}px,${v.toFixed(1)}px)`; p.hidden = u < 0 || v < 8 || u > W || v > H - 4 || p.matches(".place") && u > W - 78; p.classList.toggle("flip", u > W * .56); });
  }
  function fly(target) {
    const from = view.slice(), t0 = performance.now(), full = Math.hypot(W, H) * .6; cancelAnimationFrame(raf); const ms = target && motionOK() ? 900 : 0;
    const go = n => { const k = ms ? Math.min(1, (n - t0) / ms) : 1, e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2, u = motionOK() ? Math.min(1, Math.max(0, (n - t0 - ms * .75) / 550)) : 1;
      if (target) { const z = from[2] * (target[2] / from[2]) ** e, w = from[2] === target[2] ? e : (z - from[2]) / (target[2] - from[2]); view = [from[0] + (target[0] - from[0]) * w, from[1] + (target[1] - from[1]) * w, z]; }
      beam = full * (1 - (1 - u) ** 3); draw(n); if (k < 1 || u < 1 || born && n - born < 950) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go);
  }
  const WORD = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"], fit = v => {   // never past the edge of the picture
    const q = SRC[0], w = Math.min(v[2], (q.n - q.s) / KX * W / H, q.e - q.w), h = w * KX * H / W, c = (x, a, b) => Math.max(a, Math.min(b, x)); return [c(v[0], q.w + w / 2, q.e - w / 2), c(v[1], q.s + h / 2, q.n - h / 2), w]; };
  function show(i, move) {
    pic = i; const s = SPOTS[cur], [f, d] = s.p[i], o = file(f), im = shot.querySelector("img"); im.src = o.thumb; im.alt = o.name; shot.href = o.src; const big = new Image(); big.onload = () => { if (SPOTS[cur].p[pic][0] === f) im.src = o.src; }; big.src = o.src;
    say.innerHTML = `<b>${s.n}</b><span>facing ${WORD[Math.round(d / 45) % 8]}, ${Math.round(d)}°${s.id === "outpost" ? " · 3.7 miles from the pad" : ""}</span>`;
    [...strip.children].forEach((b, j) => b.setAttribute("aria-pressed", j === i)); const b = strip.children[i]; strip.scrollTo({ left: b.offsetLeft - strip.clientWidth / 2 + b.clientWidth / 2, behavior: "smooth" }); beam = 0; fly(move ? fit(s.view) : null);
  }
  function spot(n, first) {
    cur = n; const s = SPOTS[n]; [...pins.children].forEach((p, i) => i < SPOTS.length && p.setAttribute("aria-pressed", i === n));
    strip.innerHTML = s.p.map(([f]) => { const o = file(f); return `<button type="button"><img src="${o.thumb}" alt="${o.name}" loading="lazy"></button>`; }).join(""); [...strip.children].forEach((b, i) => b.onclick = () => show(i)); show(0, true); if (first) view = fit(s.view);
  }
  pins.innerHTML = SPOTS.map(s => `<button type="button" class="pinb ${s.lab || ""}"><i></i><span>${s.n}<em>${s.p.length}</em></span></button>`).join("") + `<b class="place">launch pads</b><b class="place">Gulf</b><b class="place">Rio Grande</b>`;
  [...pins.children].forEach((p, i) => { p.at = i < SPOTS.length ? SPOTS[i].at : [[-97.1545, 25.9925], [-97.1425, 25.982], [-97.183, 25.9565]][i - SPOTS.length]; if (i < SPOTS.length) p.onclick = () => spot(i); });
  root.querySelector(".mapall").onclick = () => fly(fit(SPOTS[0].view));
  size(); const start = () => Promise.all([load(SRC[0]), document.fonts ? document.fonts.load('600 9px "IBM Plex Mono"').catch(() => {}) : 0]).then(() => { born = performance.now(); spot(0, true); load(SRC[1]).then(() => draw(performance.now())); });
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: "200px" }); io.observe(root);
  let w0 = innerWidth, rt; addEventListener("resize", () => { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(rt); rt = setTimeout(() => { size(); view = fit(SPOTS[cur].view); draw(performance.now()); }, 120); });
})();
