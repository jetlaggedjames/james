// Tonight's best target for James's 12-inch, from New York: what's high while it's dark, how much the Moon gets in the way, and how well it survives city light.
(function () {
  const root = document.getElementById("target"); if (!root || !window.SKY || !SKY.night) return;
  const { set, rise } = SKY.night, MIN = 60000, HOUR = 60 * MIN, r = Math.PI / 180, TZ = "America/New_York";
  const NEB = "Uranus-M, Hα filter", PN = "Uranus-M, OIII filter", EYE = "20 mm eyepiece", PLA = "Uranus-C, 3x Barlow, UV/IR cut";
  // name, what it is, RA, Dec, worth it from a city (0-10), how much moonlight hurts (0-1), what to put on the telescope, James's own photo
  const DEEP = [["Orion Nebula", "nebula", 83.82, -5.39, 9.6, .15, NEB, "astro-m42"], ["Flame Nebula", "nebula", 85.43, -1.85, 5.2, .35, NEB], ["Crab Nebula", "supernova remnant", 83.63, 22.01, 6, .35, NEB], ["Eskimo Nebula", "planetary nebula", 112.29, 20.91, 6.6, .12, PN], ["Ring Nebula", "planetary nebula", 283.4, 33.03, 8.2, .12, PN], ["Dumbbell Nebula", "planetary nebula", 299.9, 22.72, 8, .15, PN], ["Blue Snowball", "planetary nebula", 351.47, 42.54, 6, .1, PN], ["Veil Nebula", "supernova remnant", 312.2, 30.7, 6.4, .3, PN], ["Lagoon Nebula", "nebula", 270.92, -24.38, 8, .2, NEB], ["Omega Nebula", "nebula", 275.2, -16.17, 7.8, .2, NEB], ["Eagle Nebula", "nebula", 274.7, -13.81, 6.8, .25, NEB],
    ["Hercules Cluster", "globular cluster", 250.42, 36.46, 8.4, .4, EYE], ["M92", "globular cluster", 259.28, 43.14, 6.6, .4, EYE], ["M3", "globular cluster", 205.55, 28.38, 7.6, .4, EYE], ["M5", "globular cluster", 229.64, 2.08, 7.6, .4, EYE], ["M15", "globular cluster", 322.49, 12.17, 7.2, .4, EYE], ["Wild Duck Cluster", "open cluster", 282.77, -6.27, 6.8, .3, EYE], ["M35", "open cluster", 92.27, 24.35, 6.3, .3, EYE], ["M37", "open cluster", 88.07, 32.55, 6.8, .3, EYE], ["Double Cluster", "open cluster", 34.75, 57.13, 7.2, .25, EYE], ["Albireo", "double star", 292.68, 27.96, 5.8, 0, "12.5 mm eyepiece"],
    ["Andromeda Galaxy", "galaxy", 10.68, 41.27, 6.6, .75, "Uranus-M, no filter"], ["Bode’s Galaxy", "galaxy", 148.89, 69.07, 6, .8, "Uranus-M, no filter"], ["Whirlpool Galaxy", "galaxy", 202.47, 47.2, 6.2, .85, "Uranus-M, no filter"]];
  const DIAM = { Venus: 12104, Mars: 6779, Jupiter: 139820, Saturn: 116460, Uranus: 50724, Neptune: 49244 }, SHOT = { Jupiter: "jupiter-still-poster", Saturn: "astro-saturn-1111", Mars: "astro-mars-1028", Neptune: "astro-neptune-1111", Moon: "astro-moon-mono" };
  const mid = (set + rise) / 2, m = MOON.at(mid), asec = n => DIAM[n] / (SKY.dist(n, mid) * 149597870.7) * 206265, clock = t => new Date(t).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).toLowerCase();
  const worth = { Jupiter: a => 9.6 * Math.min(1, .35 + a / 68), Saturn: a => 9 * Math.min(1, .45 + a / 36), Mars: a => Math.min(9.6, 1.6 + a * .55), Venus: a => Math.min(6, 2.5 + a / 12), Uranus: () => 4.6, Neptune: () => 3.8 };
  const L = [...Object.keys(DIAM).map(n => { const a = asec(n); return { n, k: "planet", q: n, w: worth[n](a), hurt: 0, kit: PLA, a, dark: -4 }; }), { n: "Moon", k: "Moon", q: "Moon", w: m.lit > .93 ? 4 : 5.5 + 3.8 * Math.max(0, 1 - Math.abs(m.lit - .5) * 2), hurt: 0, kit: PLA, dark: -3 },
    ...DEEP.map(([n, k, ra, de, w, hurt, kit, pic]) => ({ n, k, q: [ra + .35, de], w, hurt, kit, pic, dark: -13 }))];
  L.forEach(o => {
    o.pic = o.pic || SHOT[o.n]; let best = null, on = [];
    for (let t = set; t <= rise; t += 10 * MIN) {
      if (SKY.at("Sun", t)[0] > o.dark) continue; const [alt, az] = SKY.at(o.q, t); if (alt < 22) continue; const h = (t - set) / HOUR;
      const up = Math.sin(Math.min(alt, 70) * r) ** .8, late = new Date(t).toLocaleString("en-GB", { timeZone: TZ, hour: "2-digit" }), hr = +late, tired = hr >= 1 && hr < 12 ? Math.max(.45, 1 - (hr - .5) * .14) : 1, moonUp = SKY.at("Moon", t)[0] > 0 ? m.lit ** 1.5 : 0;
      const s = o.w * up * tired * (1 - o.hurt * moonUp); on.push(t); if (!best || s > best.s) best = { s, t, alt, az };
    }
    o.best = best; o.from = on[0]; o.to = on[on.length - 1];
  });
  const top = L.filter(o => o.best).sort((a, b) => b.best.s - a.best.s).slice(0, 5); if (!top.length) return;
  const DIR = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"]; let sky = null;
  root.innerHTML = `<div class="tpic"></div><div class="tinfo"></div><div class="tlist">${top.map((o, i) => `<button type="button"><em>${i + 1}</em><b>${o.n}</b><span>${clock(o.best.t)}</span></button>`).join("")}</div>`;
  const pic = root.querySelector(".tpic"), info = root.querySelector(".tinfo"), btn = [...root.querySelectorAll(".tlist button")];
  // no photo yet: a patch of character stars with the spot marked
  const blank = o => { let s = 7 + o.n.length * 13; const R = () => (s = s * 16807 % 2147483647) / 2147483647, g = Array.from({ length: 15 }, () => Array.from({ length: 34 }, () => R() > .955 ? ".+*·"[R() * 4 | 0] : " ")); const c = (t, y, x) => [...t].forEach((q, i) => g[y][x + i] = q); c("┌─", 4, 11); c("─┐", 4, 21); c("└─", 10, 11); c("─┘", 10, 21); if (/globular|cluster/.test(o.k)) for (let i = 0; i < 46; i++) { const a = R() * 6.28, d = R() * R() * 5; g[Math.round(7 + Math.sin(a) * d * .55)][Math.round(16.5 + Math.cos(a) * d)] = "·.*+"[R() * 4 | 0]; } else if (/galaxy/.test(o.k)) for (let i = 0; i < 60; i++) { const q = R() * 5, a = q * 1.1 + (R() > .5 ? 3.14 : 0); g[Math.round(7 + Math.sin(a) * q * .45)][Math.round(16.5 + Math.cos(a) * q)] = q < 1.2 ? "#" : q < 2.6 ? "+" : "."; } else for (let i = 0; i < 60; i++) { const a = R() * 6.28, d = /planetary/.test(o.k) ? 2.6 + R() * 1.4 : R() * 4.6; g[Math.round(7 + Math.sin(a) * d * .5)][Math.round(16.5 + Math.cos(a) * d)] = ":-=+"[R() * 4 | 0]; } return g.map(l => l.join("")).join("\n"); };
  function cloud(t) { if (!sky) return ""; let i = 0; sky.time.forEach((x, j) => { if (Math.abs(x * 1000 - t) < Math.abs(sky.time[i] * 1000 - t)) i = j; }); return Math.abs(sky.time[i] * 1000 - t) > HOUR ? "" : `<dt>clouds then</dt><dd>${sky.cloud_cover[i]}%</dd>`; }
  let on = 0;
  function show(i) {
    on = i; const o = top[i], b = o.best; btn.forEach((x, j) => x.setAttribute("aria-pressed", j === i));
    pic.innerHTML = o.pic ? `<a class="big" href="img/${o.pic}.jpg"><img src="img/${o.pic}.jpg" alt="${o.n}, photographed by James"></a>` : `<pre aria-hidden="true">${blank(o)}</pre><span>not in my photos yet</span>`;
    info.innerHTML = `<h3>${o.n === "Moon" ? "The Moon" : o.n}</h3><p>${o.k === "Moon" ? m.name : o.k}${o.a ? `, ${o.a < 10 ? o.a.toFixed(1) : Math.round(o.a)}″ wide` : ""}</p><dl><dt>best at</dt><dd>${clock(b.t)}</dd><dt>look</dt><dd>${Math.round(b.alt)}° up in the ${DIR[Math.round(b.az / 45) % 8]}</dd><dt>well placed</dt><dd>${clock(o.from)} to ${clock(o.to)}</dd><dt>use</dt><dd>${o.kit}</dd>${cloud(b.t)}</dl>`;
    SKY.mark(Array.isArray(o.q) ? o.q : null, o.n);
  }
  btn.forEach((b, i) => b.onclick = () => { show(i); SKY.go(top[i].best.t); }); show(0);
  fetch("https://api.open-meteo.com/v1/forecast?latitude=40.7&longitude=-74&hourly=cloud_cover&forecast_days=3&timeformat=unixtime").then(q => q.json()).then(j => { sky = j.hourly; show(on); }).catch(() => {});
})();
