// Where each Starbase photo was taken from. Placed by hand (the camera has no GPS), from what's in the picture, the time, and where the Sun was.
// each photo: [file name, compass direction faced]
(function () {
  const PAD = [-97.1573, 25.9972], BAY = [-97.1866, 25.9874], KX = Math.cos(25.98 * Math.PI / 180), r = Math.PI / 180;
  const to = (a, b) => (Math.atan2((b[0] - a[0]) * KX, b[1] - a[1]) / r + 360) % 360;
  const OUT = [-97.2052, 25.9617], ROAD = [-97.1583, 25.9986], WEST = [-97.1608, 25.9977], SITE = [-97.1842, 25.9868], AIR = [-97.171, 26.0055], op = to(OUT, PAD), rp = to(ROAD, PAD), wb = to(WEST, BAY);
  window.SPOTS = [
    { id: "outpost", n: "Rocket Ranch Outpost", at: OUT, view: [-97.1795, 25.9802, .098], p: [["f15-ten-rockets", op], ["18", op], ["bp-img_8028", op], ["liftoff", op], ["liftoff_tracking", op], ["bp-img_8047", op], ["5", op], ["6", 64], ["ship_ascent", 66], ["bp-img_8153", 72], ["bp-img_8167", 74], ["booster", 60], ["7", 60], ["20", op], ["23", op], ["f15-catch-composite", op], ["bp-img_8350", op], ["booster-cloud", 60], ["bp-img_8248", op], ["17", op]] },
    { id: "road", lab: "up", n: "Roadside at the pads", at: ROAD, view: [-97.1574, 25.9973, .0125], p: [["11", 142], ["8", rp], ["10", rp], ["19", rp], ["22", rp], ["bp-img_8572", 142], ["bp-img_8542", rp], ["bp-img_8550", rp], ["bp-img_8564", rp], ["landed-storm", rp], ["landed-clouds", rp], ["landed-engines", rp], ["landed-nose", rp], ["9", 96], ["bp-img_7117", 118], ["bp-img_7114", 122], ["1", 125], ["bp-img_7141", rp], ["bp-img_7153", rp], ["bp-img_7156", rp], ["bp-img_7158", rp]] },
    { id: "rollout", lab: "down", n: "Rollout crowd", at: WEST, view: [-97.1665, 25.9952, .03], p: [["bp-img_7410", 98], ["bp-img_7250", wb], ["bp-img_7274", wb], ["bp-img_7281", 95], ["2", wb], ["bp-img_7300", wb], ["bp-img_7308", wb], ["bp-img_7319", 230], ["bp-img_7328", 222], ["bp-img_7330", 214], ["bp-img_7341", 214], ["bp-img_7345", 214], ["bp-img_7349", 200], ["bp-img_7359", 150], ["bp-img_7361", 130], ["bp-img_7370", 96], ["bp-img_7391", 98], ["bp-img_7418", 100], ["bp-img_7422", 100]] },
    { id: "site", n: "Build site", at: SITE, view: [-97.184, 25.9872, .024], p: [["bp-img_7093", 300], ["bp-img_7089", 300], ["21", 305], ["bp-img_7080", 305], ["bp-img_7084", 305], ["bp-img_7437", 320], ["bp-img_7441", 320], ["bp-img_7451", 300], ["bp-img_7456", 250], ["bp-img_7476", 250], ["bp-img_7478", 290]] },
    { id: "air", n: "Helicopter", at: AIR, view: [-97.1665, 25.9965, .055], p: [["build-site-gulf", 100], ["bp-img_7567", 130], ["bp-img_7700", 118], ["bp-img_7606", 112], ["3", 150], ["bp-img_7760", 150], ["bp-img_7753", 220]] }
  ];
  const WORD = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
  window.photoId = src => src.split("/").pop().replace(/\.\w+$/, "");
  // for the photo viewer: where a picture sits on the map, or nothing
  window.mapped = id => { for (let i = 0; i < SPOTS.length; i++) { const k = SPOTS[i].p.findIndex(p => p[0] === id); if (k >= 0) return { spot: i, pic: k, name: SPOTS[i].n, facing: WORD[Math.round(SPOTS[i].p[k][1] / 45) % 8], href: "map.html?p=" + encodeURIComponent(id) }; } };
})();
