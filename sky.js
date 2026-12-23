// Tonight's sky over New York. Planets from JPL's approximate orbital elements (1800–2050), the Moon from the main Meeus terms.
(function () {
  const r = Math.PI / 180, LAT = 40.7, LON = -74.0, TZ = "America/New_York";
  const EL = { // a, e, I, L, long.peri, long.node + rates per century
    Mercury: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
    Venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
    Earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
    Mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    Jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    Saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
    Uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
    Neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
  };
  const helio = (n, T) => {
    const E = EL[n], [a, e, I, L, w, O] = [0, 1, 2, 3, 4, 5].map(i => E[i] + E[i + 6] * T);
    const M = (((L - w) % 360) + 540) % 360 - 180; let x = M * r + e * Math.sin(M * r);
    for (let i = 0; i < 8; i++) x -= (x - e * Math.sin(x) - M * r) / (1 - e * Math.cos(x));
    const X = a * (Math.cos(x) - e), Y = a * Math.sqrt(1 - e * e) * Math.sin(x), o = (w - O) * r, N = O * r, i = I * r;
    const co = Math.cos(o), so = Math.sin(o), cN = Math.cos(N), sN = Math.sin(N), ci = Math.cos(i), si = Math.sin(i);
    return [(co * cN - so * sN * ci) * X + (-so * cN - co * sN * ci) * Y, (co * sN + so * cN * ci) * X + (-so * sN + co * cN * ci) * Y, so * si * X + co * si * Y];
  };
  const JC = t => (t / 86400000 + 2440587.5 - 2451545) / 36525;
  const eq = (lon, lat, T, j2000) => { // ecliptic → RA/Dec of date
    if (j2000) lon += 1.396971 * T; const e = (23.4393 - 0.013 * T) * r, l = lon * r, b = lat * r;
    return [Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l)) / r, Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l)) / r];
  };
  function pos(n, t) {
    const T = JC(t);
    if (n === "Moon") {
      const s = x => Math.sin(x * r), L = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T;
      return eq(L + 6.289 * s(m) + 1.274 * s(2 * D - m) + 0.658 * s(2 * D) + 0.214 * s(2 * m) - 0.185 * s(M) - 0.114 * s(2 * F) + 0.059 * s(2 * D - 2 * m) + 0.057 * s(2 * D - M - m) + 0.053 * s(2 * D + m),
        5.128 * s(F) + 0.281 * s(m + F) + 0.278 * s(m - F) + 0.173 * s(2 * D - F) + 0.055 * s(2 * D - m + F) + 0.046 * s(2 * D - m - F), T);
    }
    const E = helio("Earth", T), P = n === "Sun" ? [0, 0, 0] : helio(n, T), v = P.map((x, i) => x - E[i]);
    return eq(Math.atan2(v[1], v[0]) / r, Math.atan2(v[2], Math.hypot(v[0], v[1])) / r, T, true);
  }
  function altaz([ra, dec], t) {
    const T = JC(t), H = ((280.46061837 + 360.98564736629 * (T * 36525) + LON - ra) % 360) * r, d = dec * r, p = LAT * r;
    const alt = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H));
    const az = Math.atan2(-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(p) - Math.cos(d) * Math.sin(p) * Math.cos(H));
    return [alt / r, (az / r + 360) % 360];
  }
  const at = (n, t) => altaz(typeof n === "string" ? pos(n, t) : n, t);
  window.SKY = { at, pos };

  const root = document.getElementById("sky"); if (!root) return;
  const MIN = 60000, step = 5 * MIN, now = Date.now(), sun = t => at("Sun", t)[0];
  let rise = Math.ceil(now / MIN) * MIN; while (sun(rise) > -0.8) rise += MIN * 2; while (sun(rise) < -0.8) rise += MIN * 2;   // next sunrise after the coming (or current) dark
  let set = rise - 60 * MIN; while (sun(set) < -0.8) set -= MIN * 2;
  const clock = t => new Date(t).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).toLowerCase();
  const DIR = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"], WORD = { N: "north", NE: "northeast", E: "east", SE: "southeast", S: "south", SW: "southwest", W: "west", NW: "northwest" };
  const dir = az => DIR[Math.round(az / 45) % 8];

  // bright stars: name, RA (deg), Dec, size
  const STARS = [["Sirius", 101.29, -16.72, 3], ["Capella", 79.17, 46, 2], ["Rigel", 78.63, -8.2, 2], ["Procyon", 114.83, 5.22, 2], ["Betelgeuse", 88.79, 7.41, 2], ["Aldebaran", 68.98, 16.51, 2], ["Pollux", 116.33, 28.03, 2], ["Regulus", 152.09, 11.97, 2], ["Spica", 201.3, -11.16, 2], ["Arcturus", 213.92, 19.18, 3], ["Vega", 279.23, 38.78, 3], ["Altair", 297.7, 8.87, 2], ["Deneb", 310.36, 45.28, 2], ["Antares", 247.35, -26.43, 2], ["Fomalhaut", 344.41, -29.62, 2],
    ["", 113.65, 31.89, 1], ["", 83, -0.3, 1], ["", 84.05, -1.2, 1], ["", 85.19, -1.94, 1], ["", 81.28, 6.35, 1], ["", 86.94, -9.67, 1], ["", 56.87, 24.11, 1], ["", 81.57, 28.61, 1], ["", 31.79, 23.46, 1], ["", 2.1, 29.09, 1], ["", 17.43, 35.62, 1], ["", 30.97, 42.33, 1], ["", 346.19, 15.21, 1], ["", 345.94, 28.08, 1], ["", 104.66, -28.97, 1], ["", 107.1, -26.39, 1], ["", 177.26, 14.57, 1], ["", 154.99, 19.84, 1], ["", 222.72, -16.04, 1], ["", 229.25, -9.38, 1], ["", 263.4, -37.1, 1], ["", 283.82, -26.3, 1], ["", 141.9, -8.66, 1]];
  const BODIES = [["Moon", 1], ["Venus", 1], ["Jupiter", 1], ["Mars", 1], ["Saturn", 1], ["Mercury", 1], ["Uranus", 0], ["Neptune", 0]];

  // who can be seen: up 8° or more while the sky is dark enough
  const seen = BODIES.map(([n, eye]) => {
    const up = []; for (let t = set; t <= rise; t += step) { const [a, z] = at(n, t); if (a >= 8 && sun(t) < (n === "Moon" || n === "Venus" || n === "Jupiter" ? -3 : eye ? -7 : -14)) up.push([t, a, z]); }
    if (!up.length) return { n, eye };
    const best = up.reduce((a, b) => b[1] > a[1] ? b : a);
    return { n, eye, from: up[0], to: up[up.length - 1], best };
  });
  const list = document.getElementById("list");
  const line = s => `<div class="row in"><span>${s.n}</span><span class="t">${s.from[0] <= set + 75 * MIN ? "From nightfall" : "From " + clock(s.from[0])} ${s.to[0] >= rise - 75 * MIN ? "until dawn" : "until " + clock(s.to[0])}</span><span>best ${clock(s.best[0])}, ${Math.round(s.best[1])}° up in the ${WORD[dir(s.best[2])]}</span></div>`;
  const eye = seen.filter(s => s.from && s.eye).sort((a, b) => a.from[0] - b.from[0]), tele = seen.filter(s => s.from && !s.eye), none = seen.filter(s => !s.from && s.eye);
  list.innerHTML = `<div class="row"><span>by eye</span><span></span><span></span></div>` + (eye.map(line).join("") || `<div class="row in"><span></span><span class="t">Nothing bright tonight</span><span></span></div>`) +
    (tele.length ? `<div class="row sec"><span>by telescope</span><span></span><span></span></div>` + tele.map(line).join("") : "");
  document.getElementById("none").textContent = none.length ? "Not up while it’s dark: " + none.map(s => s.n).join(", ") + "." : "";
  const day = t => new Date(t).toLocaleDateString("en-US", { timeZone: TZ, weekday: "long", month: "long", day: "numeric" });
  document.getElementById("when").textContent = "night of " + day(set);
  document.getElementById("sun").textContent = `Sunset ${clock(set)}, sunrise ${clock(rise)}.`;

  // the picture: looking south, east on the left, west on the right
  const pre = root.querySelector("pre"), tags = root.querySelector(".tags"), range = document.getElementById("t"), lab = document.getElementById("tl"), A0 = 50, A1 = 310, TOP = 78;
  range.min = 0; range.max = Math.round((rise - set) / step); range.value = Math.round(((now > set && now < rise ? now : set + 100 * MIN) - set) / step);
  const noise = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  function draw() {
    const t = set + range.value * step, W = root.clientWidth, H = root.clientHeight, fs = Math.max(7, W / 130 / 0.6), C = Math.floor(W / (fs * 0.6)), R = Math.floor(H / fs), G = Math.max(4, Math.round(R * 0.13));
    pre.style.fontSize = fs + "px";
    const g = Array.from({ length: R }, () => new Array(C).fill(" ")), s = sun(t), dark = Math.min(1, Math.max(0, (-s - 5) / 10));
    const xy = ([a, z]) => a < 1 || z < A0 || z > A1 ? null : [(z - A0) / (A1 - A0), 1 - Math.min(1, a / TOP)];
    const sky = R - G;
    STARS.forEach(([, ra, de, m]) => { if (dark < (m > 1 ? 0.2 : 0.6)) return; const p = xy(at([ra + 0.35, de], t)); if (p) g[Math.min(sky - 1, Math.floor(p[1] * sky))][Math.min(C - 1, Math.floor(p[0] * C))] = m === 3 ? "*" : m === 2 ? "+" : "·"; });
    if (dark < 0.9) for (let y = Math.floor(sky * (0.35 + dark * 0.6)); y < sky; y++) for (let x = 0; x < C; x++) { const west = range.value / range.max < 0.5 ? x / C : 1 - x / C; if (g[y][x] === " " && noise(x, y) < (y / sky - 0.3) * west * (1 - dark) * 0.9) g[y][x] = y / sky > 0.85 ? ":" : "."; }
    for (let x = 0; x < C; x++) { const b = Math.floor(x / 5), h = 1 + Math.floor(noise(b, 3) * (G - 1.2)) + (noise(b, 9) > 0.86 ? 1 : 0); for (let y = 0; y < G; y++) if (y >= G - h) g[sky + y][x] = noise(x, y + 50) > 0.8 ? "." : "#"; }
    pre.textContent = g.map(l => l.join("")).join("\n");
    let h = "";
    const all = BODIES.map(([n]) => [n, xy(at(n, t))]).filter(b => b[1]);   // a close neighbour on the right pushes the label to the left
    BODIES.forEach(([n, eye]) => { const p = xy(at(n, t)), crowd = p && all.some(([m, q]) => m !== n && q[0] >= p[0] && (q[0] - p[0]) * W < 74 && Math.abs(q[1] - p[1]) * H < 13); if (!p || (eye ? dark < 0.05 && n !== "Moon" : dark < 0.8)) return; h += `<span class="${n === "Moon" ? "moonp" : eye ? "" : "faint"}${p[0] > 0.8 || crowd && p[0] > 0.2 ? " left" : ""}" style="left:${p[0] * 100}%;top:${p[1] * sky / R * 100}%"><i></i>${n}</span>`; });
    if (W > 560) STARS.forEach(([n, ra, de]) => { if (!n || dark < 0.5) return; const p = xy(at([ra + 0.35, de], t)); if (p && p[0] < 0.94) h += `<span class="star" style="left:${p[0] * 100}%;top:${p[1] * sky / R * 100}%">${n}</span>`; });
    tags.innerHTML = h;
    lab.textContent = clock(t);
  }
  range.addEventListener("input", draw); let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 100); });
  draw();
})();
