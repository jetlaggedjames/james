// Categories + derived fields. The photo list itself lives in photos.js (written by /admin.html).
window.CATEGORIES = [
  { id: "aerospace", name: "Aerospace", code: "AER" },   // the real ones: SpaceX, NASA, Blue Origin…
  { id: "rocketry",  name: "Rocketry",  code: "RKT" },   // James's own model rockets
  { id: "astro",     name: "Astro",     code: "AST" },
  { id: "urban",     name: "Urban",     code: "URB" },
  { id: "nature",    name: "Nature",    code: "NAT" },
  { id: "misc",      name: "Misc",      code: "MSC" },
];

window.PHOTOS = (function () {
  const n = {}, SMALL = ["liftoff_tracking", "booster", "ship_ascent", "liftoff", "astro-jupiter-io"].map(x => `img/${x}.mp4`);
  return (window.PHOTOS_RAW || []).map(raw => {
    const p = Object.assign({}, raw);
    p.type = /\.(mp4|webm|mov)$/i.test(p.src) ? "video" : "image";
    const c = window.CATEGORIES.find(c => c.id === p.cat) || window.CATEGORIES.find(c => c.id === "misc");
    n[c.id] = (n[c.id] || 0) + 1;
    p.no = c.code + "-" + String(n[c.id]).padStart(4, "0");
    // light copies for the grid and the text art (made by hand for the older clips; new uploads just use the original)
    if (SMALL.includes(p.src)) { p.small = p.src.replace("img/", "img/s/"); p.poster = p.small.replace(".mp4", ".jpg"); }
    p.name = p.title || p.place || p.no;
    p.label = p.cat === "astro" ? p.name : "";   // shown on screen; every other picture speaks for itself
    p.tagList = String(p.tags || "").split(",").map(t => t.trim().toLowerCase()).filter(Boolean);
    if (p.date) {   // "2026-11-13" + "4:47 pm" -> "13 November 2026, 4:47 pm"
      const [y, m, d] = p.date.split("-").map(Number), mon = "January February March April May June July August September October November December".split(" ")[m - 1];
      p.when = [d, mon, y].filter(Boolean).join(" ") + (p.time ? ", " + p.time : "");
    }
    return p;
  });
})();

// Engine plumes to light on the homepage: [engine x, y, plume tip x, y, half width], as fractions of the picture.
window.PLUMES = { "img/20.jpg": [0.5268, 0.503, 0.5388, 0.606, 0.0052] };

// Homepage rotation: pinned items first (home: 1, 2, 3…), then the other featured ones.
window.HOME = PHOTOS.filter(p => p.home).sort((a, b) => a.home - b.home)
  .concat(PHOTOS.filter(p => p.featured && !p.home));
