// The gear list. Order sets the GER number, so add new things at the end of a section's items and give them the next number.
// films: clips it shot, as [file in img/, caption] (needs a small loop in img/s/)
// art: which drawing (gear-art.js) · specs: label/value pairs · shots: [picture, caption, link] · cam/lens: counts matching photos
window.GEAR = (function () {
  const S = (n, c, h) => [`img/t/${n}.jpg`, c, h];
  const PH = no => `photos.html?cat=astro#${no}`;
  return [
    { sec: "Cameras", items: [
      { n: 1, t: "Canon EOS Rebel XSi", d: "DSLR. Launches, nature, city", art: "dslr", cam: /Rebel XSi/, specs: [["sensor", "12.2 megapixels, APS-C"], ["launches", "235–250 mm, handheld"]],
        shots: [S("f15-ten-rockets", "Ten rockets, one picture", "composites.html"), S("22", "Six engines, from below", "timeline.html"), S("11", "The Sun behind the tower", "timeline.html"), S("bp-img_7700", "Starbase from a helicopter", "timeline.html")] },
      { n: 2, t: "Insta360 X3", d: "360° action camera", art: "x3", specs: [["sees", "Everything, in 360°"], ["video", "5.7K"]], href: "flight15.html",
        films: [["f15-rollout", "Ship 42 rolls out"]] },
      { n: 3, t: "Insta360 GO 3", d: "Tiny action camera", art: "go3", specs: [["weight", "35 g"], ["filmed", "Flight 15 from Rocket Ranch"]], href: "flight15.html",
        films: [["f15-liftoff", "Liftoff"], ["f15-booster", "Booster landing"], ["f15-catch", "Ship catch"]] },
      { n: 4, t: "iPhone 17 Pro", d: "Phone", art: "phone", specs: [["cameras", "Three, 48 megapixels each"]] } ] },
    { sec: "Telescopes", items: [
      { n: 5, t: "Sky-Watcher Flextube 300P", d: '12" GoTo Dobsonian', art: "dob", lens: /300P/, href: "telescope.html", specs: [["aperture", '305 mm (12")'], ["focal length", "1500 mm, f/4.9"], ["mount", "SynScan GoTo"]],
        shots: [S("tele-lawn", "On the lawn", "telescope.html"), S("astro-saturn-1111", "Saturn", "planets.html"), S("astro-moon-mono", "The Moon", "photos.html?cat=astro"), S("astro-m42", "Orion Nebula", "orion.html")] },
      { n: 6, t: 'Celestron 8" Schmidt-Cassegrain', d: "Getting a tracking rig", art: "sct", href: "eight-inch.html", specs: [["aperture", '203 mm (8")'], ["goal", "Close-ups of rockets in flight"]], shots: [S("tele-8in", "On the bench", "eight-inch.html")] } ] },
    { sec: "Astro cameras and optics", items: [
      { n: 7, t: "Player One Uranus-C", d: "Color. Planets", art: "puck", cam: /Uranus-C/, specs: [["sensor", "Sony IMX585, color"], ["resolution", "3856 × 2180"], ["body", "Bright red metal"]],
        shots: [S("jupiter-still-poster", "Jupiter and Io’s shadow", "planets.html"), S("astro-saturn-1111", "Saturn", "planets.html"), S("astro-mars-1028", "Mars", "planets.html"), S("astro-neptune-1111", "Neptune", "planets.html")] },
      { n: 8, t: "Player One Uranus-M", d: "Mono. Nebulae", art: "puckm", cam: /Uranus-M/, specs: [["sensor", "Sony IMX585, mono"], ["resolution", "3856 × 2180"], ["body", "Carbon fiber"]],
        shots: [S("astro-m42", "Orion Nebula", "orion.html"), S("astro-m42-detail", "Close-up", "orion.html"), S("tele-camera", "On the telescope", "telescope.html")] },
      { n: 9, t: "SVBONY SV216 3x Barlow", d: "Planetary close-ups", art: "barlow", specs: [["does", "Triples the focal length"], ["on the 300P", "1500 mm becomes 4500 mm"]] },
      { n: 10, t: "Hα, OIII and UV/IR cut filters", d: "Narrowband and planetary", art: "filters", specs: [["Hα", "Red glow of hydrogen"], ["OIII", "Teal glow of oxygen"], ["UV/IR cut", "Sharper planets in color"]], shots: [S("astro-m42", "Orion in Hα", "orion.html")] },
      { n: 11, t: "20 mm and 12.5 mm eyepieces", d: "70° wide angle", art: "eyepiece", specs: [["on the 300P", "75× and 120×"], ["field", "70° wide"]], shots: [S("astro-moon-eyepiece", "The Moon, through the eyepiece", "photos.html?cat=astro")] },
      { n: 12, t: "Laser collimator, Bahtinov mask", d: "Alignment and focus", art: "mask", specs: [["laser", "Lines up the mirrors"], ["mask", "Makes stars spike when focus is right"]], shots: [S("tele-collimation", "Lining up the mirrors", "telescope.html")] } ] },
    { sec: "Rocketry and workshop", items: [
      { n: 13, t: "Blue Raven altimeter", d: "Flight data", art: "raven", href: "aur.html", specs: [["logs", "Speed, height and g-force"], ["flew on", "Aur Flight 1"], ["saw", "3,354 ft and 19.1 g"]], shots: [S("aur-pad-2", "Aur on the pad", "aur.html"), S("aur-liftoff", "Ignition", "aur.html")] },
      { n: 14, t: "Creality Ender 3 V3 SE", d: "3D printer", art: "printer", specs: [["prints up to", "220 × 220 × 250 mm"]] } ] },
    { sec: "Software", soft: true, items: [
      { n: 15, t: "Photoshop", d: "Composites and photo editing" },
      { n: 16, t: "Premiere Pro", d: "Video editing" },
      { n: 17, t: "SharpCap", d: "Runs the telescope camera", url: "https://www.sharpcap.co.uk/" },
      { n: 18, t: "AutoStakkert", d: "Stacks planets", url: "https://www.autostakkert.com/" },
      { n: 19, t: "AstroSurface", d: "Sharpens planets", url: "https://astrosurface.com/" },
      { n: 20, t: "WinJUPOS", d: "Undoes a planet’s spin", url: "https://jupos.hier-im-netz.de/rWinJupos.htm" },
      { n: 21, t: "Siril", d: "Stacks nebulae", url: "https://siril.org/" },
      { n: 22, t: "GraXpert", d: "Cleans up the background", url: "https://graxpert.com/" } ] },
  ];
})();
GEAR.forEach(s => s.items.forEach(x => x.no = "GER-" + String(x.n).padStart(4, "0")));

// Paints an item's drawing (gear-art.js) onto a canvas: characters type in when it scrolls into view, and ripple on hover.
window.gearDrawing = function (cv, key) {
  const { cols: C, rows: R, line: LH, art } = GEAR_ASCII, a = art[key], x = cv.getContext("2d"), AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", MIX = "#%&@+=*";
  const rgb = a.p.match(/.{6}/g).map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16))), wait = Float32Array.from({ length: C * R }, () => Math.random() * 260);
  let raf = 0, t0 = -1, mode = "in", F = 0, d = 1, dark = false, ink = [];
  const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
  function setup() {
    const w = cv.clientWidth; if (!w) return false;
    d = Math.min(3, devicePixelRatio || 1); F = w / C / .6; cv.width = Math.round(w * d); cv.height = Math.round(R * F * LH * d); x.setTransform(d, 0, 0, d, 0, 0);
    x.font = `700 ${F}px "IBM Plex Mono",monospace`; x.textBaseline = "alphabetic"; dark = getComputedStyle(document.documentElement).colorScheme.includes("dark");
    // the same color has to read on paper and on black: darken the pale ones, or lift the dark ones
    ink = rgb.map(c => { const l = lum(c); return "rgb(" + (dark ? c.map(v => v + (255 - v) * Math.max(0, 88 - l * .36) / (256 - l)) : l > 110 ? c.map(v => v * (110 / l) ** .95) : c).map(Math.round).join() + ")"; });
    return true;
  }
  function paint(now) {
    const G = dark ? a.d : a.l, t = now - t0; let busy = false; x.clearRect(0, 0, cv.width, cv.height);
    for (let r = 0, i = 0; r < R; r++) for (let c = 0; c < C; c++, i++) {
      let g = G[i]; if (g === " ") continue;
      if (t0 >= 0) { const at = c / C * 420 + r / R * 160 + wait[i], k = t - at; if (k < 170) { busy = true; if (mode === "in") { if (k < 0) continue; g = MIX[(i + (now / 45 | 0)) % 7]; } else if (k > 0) g = MIX[(i + (now / 45 | 0)) % 7]; } }
      x.fillStyle = ink[AB.indexOf(a.c[i])]; x.globalAlpha = dark ? .13 : .1; x.fillRect(c * F * .6, r * F * LH, F * .6 + .3, F * LH + .3);   // a faint wash keeps the shape solid at small sizes
      x.globalAlpha = 1; x.fillText(g, c * F * .6, (r + .96) * F * LH);
    }
    raf = busy ? requestAnimationFrame(paint) : 0; if (!busy) t0 = -1;
  }
  const run = m => { if (raf || !setup()) return; mode = m; t0 = m && motionOK() ? performance.now() : -1; paint(performance.now()); };
  return { show: () => run("in"), ripple: () => run("ripple"), redraw: () => { cancelAnimationFrame(raf); raf = 0; run(""); } };
};
