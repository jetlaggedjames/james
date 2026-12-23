// The project index. Order here sets the PRJ number, so add new ones at the end.
// status: "wip" | "done" | "cancelled"   thumb: any image in img/ (shown as text art, photo on hover)
window.PROJECTS = [
  { sub: "rocketry",  title: "Aur",                    status: "done", date: "2026-12-02", href: "aur.html",        thumb: "img/t/aur-pad-2.jpg" },
  { sub: "telescope", title: '12" telescope',          status: "done", date: "",           href: "telescope.html",  thumb: "img/t/tele-lawn.jpg" },
  { sub: "telescope", title: "Orion Nebula",           status: "done", date: "2026-12-12", href: "orion.html",      thumb: "img/t/astro-m42.jpg" },
  { sub: "telescope", title: '8" tracking telescope',  status: "wip",  date: "",           href: "eight-inch.html", thumb: "img/t/tele-8in.jpg" },
  { sub: "aerospace", title: "Flight 15 composites",   status: "done", date: "2026-11-14", href: "composites.html", thumb: "img/t/f15-ten-rockets.jpg" },
  { sub: "rocketry",  title: "Thrust-vector rocket",   status: "wip",  date: "",           href: "tvc.html",        thumb: "img/t/tvc-teensy.jpg" },
  { sub: "rocketry",  title: "Two-stage Starship",     status: "wip",  date: "",           href: "two-stage.html",  thumb: "img/t/starship-kit.jpg" },
  { sub: "telescope", title: "Planet Season",          status: "done", date: "2026-11-11", href: "planets.html",    thumb: "img/t/jupiter-still-poster.jpg" },
  { sub: "misc",      title: "Air-powered Roadster",   status: "cancelled",  date: "",           href: "roadster.html",   thumb: "img/t/roadster-air.jpg" },
  { sub: "aerospace", title: "Flight 15, start to finish", status: "done", date: "2026-11-15", href: "timeline.html", thumb: "img/t/bp-img_8047.jpg" },
].map((p, i) => Object.assign(p, { no: "PRJ-" + String(i + 1).padStart(4, "0") }));

window.STATUS = { wip: "WIP", done: "Done", cancelled: "Cancelled" };
window.badge = s => STATUS[s] ? `<span class="badge-s ${s}">${STATUS[s]}</span>` : "";
