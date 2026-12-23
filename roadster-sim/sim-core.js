/* sim-core.js v3 — pneumatic Roadster: rigid-body + pneumatics + suspension/tyres + flight controller + truss stress.
 * No DOM. Browser: window.RoadsterSim. Node: module.exports.
 * Units SI. Body frame: x forward, y up, z right. Body origin = top centre of the chassis plate.
 */
(function (root) {
  'use strict';
  const G = 9.81, R_AIR = 287.05, GAM = 1.4, PA = 101325, T0 = 293.15, PSI = 6894.757, CP = GAM * R_AIR / (GAM - 1);

  // ---------- vector / quaternion ----------
  const v3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
  const add = (a, b) => v3(a.x + b.x, a.y + b.y, a.z + b.z);
  const sub = (a, b) => v3(a.x - b.x, a.y - b.y, a.z - b.z);
  const mul = (a, s) => v3(a.x * s, a.y * s, a.z * s);
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  const len = a => Math.sqrt(dot(a, a));
  const norm = a => { const l = len(a) || 1; return mul(a, 1 / l); };
  const qmul = (a, b) => ({ w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z, x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w });
  const qnorm = q => { const n = Math.hypot(q.w, q.x, q.y, q.z); return { w: q.w / n, x: q.x / n, y: q.y / n, z: q.z / n }; };
  function rot(q, v) { // body -> world (optimised)
    const tx = 2 * (q.y * v.z - q.z * v.y), ty = 2 * (q.z * v.x - q.x * v.z), tz = 2 * (q.x * v.y - q.y * v.x);
    return v3(v.x + q.w * tx + q.y * tz - q.z * ty, v.y + q.w * ty + q.z * tx - q.x * tz, v.z + q.w * tz + q.x * ty - q.y * tx);
  }
  const irot = (q, v) => rot({ w: q.w, x: -q.x, y: -q.y, z: -q.z }, v);
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

  // ---------- catalogue: every option is a real, priced listing (prices seen 2026-11-17) ----------
  const PARTS = {
    esp32:  { name: 'ESP32 Dev Board ESP-WROOM-32 (D67), Vetco VUPN2171', price: 10.95, mass: 0.0095, store: 'Vetco', url: 'https://vetco.net/products/vupn2171_esp32_development_board_esp-wroom-32_d67' },
    imu:    { name: 'MakerFocus GY-521 MPU-6050 module', price: 6.99, mass: 0.003, store: 'Amazon (via Hackster)', url: 'https://hackster.io/products/buy/379' },
    psens:  { name: 'Astyer-X 1/8" NPT stainless pressure transducer, 0.5–4.5 V (pick the 150 psi option)', price: 18.70, mass: 0.040, store: 'Amazon (via Hackster)', url: 'https://hackster.io/products/buy/65589' },
    tb6612: { name: 'Adafruit TB6612 1.2 A dual driver #2448 (drives the valve coils and the motors)', price: 6.95, mass: 0.003, store: 'Adafruit', url: 'https://www.adafruit.com/products/2448' },
    buck:   { name: 'Pololu D24V22F5 5 V 2.5 A step-down regulator #2858', price: 18.95, mass: 0.004, store: 'Pololu', url: 'https://www.pololu.com/product/2858' },
    buck5:  { name: 'Pololu D24V5F5 5 V 500 mA step-down regulator #2843 (enough without the steering servo)', price: 8.95, mass: 0.0006, store: 'Pololu', url: 'https://www.pololu.com/product/2843' },
    lipo:   { name: 'OVONIC 3S 11.1 V 850 mAh 150C LiPo, XT30', price: 26.72, mass: 0.074, store: 'Ampow', url: 'https://reach.dog/shop/ampow/products/ovonic-11-1v-150c-850mah-3s-lipo-battery-with-xt30-plug-for-3-to-5-inch-fpv-drones-150-180-size-quadcopters' },
    gnb450: { name: 'Gaoneng GNB 3S 11.1 V 450 mAh 80C LiPo (long type), XT30', price: 9.99, mass: 0.040, store: 'RaceDayQuads', url: 'https://www.racedayquads.com/products/gaoneng-gnb-11-1v-3s-450mah-80c-lihv-micro-battery-long-type-xt30' },
    n20:    { name: 'Aslong JGA12-N20-12-300 gear motor, 12 V 300 rpm', price: 6.95, mass: 0.010, store: 'RobotShop', url: 'https://www.robotshop.com/products/aslong-motor-dc-12v-300rpm-3mm-shaft-mini-metal-gearwheel-n20-geared-motor' },
    servo:  { name: 'MG90S metal-gear micro servo', price: 3.65, mass: 0.0134, store: 'easyelecmodule', url: 'https://easyelecmodule.com/product/mg90s-servo-motor-180/' },
    wheels: { name: '1/10 rally rubber tyres on wheels, set of 4, for Tamiya TT-01/TT-02 (≈65 mm)', price: 18.96, mass: 0.140, store: 'eBay vhobbyus', url: 'https://www.ebay.com/str/vhobbyus/Radio-Control-Control-Line/_i.html' },
    shocks: { name: 'JAZRIDER TT02-13116-LB aluminium oil dampers, set of 4', price: 19.74, mass: 0.048, store: 'RCJaz', url: 'https://www.rcjaz.com/tamiya-tt02-aluminum-oil-damper-set-by-jazrider-tt0213116lb-p-90063149.html' },
    cyl50:  { name: 'MAL32X50-CA aluminium mini cylinder Ø32 × 50 mm (order code 16699)', price: 9.60, mass: 0.270, store: 'SNWAY', url: 'https://www.snway.com/group/25345' },
    cyl25:  { name: 'MAL32X25-CA aluminium mini cylinder Ø32 × 25 mm (order code 16693)', price: 9.26, mass: 0.220, store: 'SNWAY', url: 'https://www.snway.com/group/25345' },
    v3v210: { name: '3V210-08 1/4" NPT 3-way 2-position solenoid valve, 12 VDC coil', price: 24.65, mass: 0.210, store: 'ElectricSolenoidValves', url: 'https://electricsolenoidvalves.com/1-4-3-way-2-position-pneumatic-solenoid-valve' },
    ussolid3: { name: 'U.S. Solid 1/4" 3-way 2-position solenoid valve, 12 VDC (USSPSV00032)', price: 20.99, mass: 0.200, store: 'eBay', url: 'https://www.ebay.com/p/1138177567' },
    xc2v025: { name: 'XC 2V025-08 2-way NC air solenoid valve — choose "DC12V + 6mm fitting"', price: 12.99, mass: 0.115, store: 'eBay', url: 'https://www.ebay.com/itm/373866874287' },
    stc2v025: { name: 'STC Valve 2V025-1/4 direct-acting 2-way NC, 12 VDC (Cv 0.23, 2 mm orifice)', price: 22.75, mass: 0.110, store: 'STC Valve', url: 'https://www.stcvalve-net.stcvalve.com/Process_Valves.htm' },
    tubing: { name: 'AndyMark am-2137 1/4" OD polyurethane tubing, 20 m', price: 22.00, mass: 0.0, store: 'AndyMark', url: 'https://cdn.andymark.com/am-2137' },
    fitN2:  { name: 'TAILONZ PC-1/4-N2 push-to-connect, 1/4" tube × 1/4" NPT, pack of 20', price: 4.99, mass: 0.0, store: 'Walmart', url: 'https://www.walmart.com/c/brand/tailonz-pneumatic' },
    fitN1:  { name: 'TAILONZ PC-1/4-N1 + PL-1/4-N1 kit, 1/4" tube × 1/8" NPT straights & elbows, pack of 30', price: 9.99, mass: 0.0, store: 'Walmart', url: 'https://www.walmart.com/c/brand/tailonz-pneumatic' },
    tee:    { name: 'John Guest PI0208S 1/4" union tee', price: 2.39, mass: 0.004, store: 'PureDirectUSA', url: 'https://puredirectusa.com/products/pi0208s' },
    bulk:   { name: 'Zoro Select 22FR67 1/4" push-to-connect brass bulkhead union (through the bottle cap)', price: 8.19, mass: 0.015, store: 'Zoro', url: 'https://zoro.com/zoro-select-bulkhead-union-14-in-tube-size-brass-silver-22fr67/i/G6149001' },
    fbulk:  { name: 'S&C 1317-860402 1/4" tube × 1/8" FPT brass female bulkhead (fill-valve + sensor ports)', price: 11.49, mass: 0.018, store: 'S&C Fastening', url: 'https://catalog.scfastening.com/printitem/bing-brass-fittings-d-o-t-push-to-connect-fittings/ttings-d-o-t-push-to-connect-female-bulkhead-union/1317-860402' },
    fill:   { name: 'Milton S-684 1/8" MNPT tank (Schrader) valve, 2-pack, 200 psi', price: 4.99, mass: 0.006, store: 'Ace Hardware', url: 'https://www.acehardware.com/p/2025053' },
    cf2:    { name: 'RMRC carbon fiber solid rod 2 mm × 1 m', price: 1.64, mass: 0.004, store: 'ReadyMadeRC', url: 'https://www.readymaderc.com/collections/airplanes/build-and-repair-parts/carbon-fiber-strips-tubes-spars/carbon-fiber-rods' },
    cf3:    { name: 'RMRC carbon fiber solid rod 3 mm × 1 m', price: 1.56, mass: 0.010, store: 'ReadyMadeRC', url: 'https://www.readymaderc.com/collections/airplanes/build-and-repair-parts/carbon-fiber-strips-tubes-spars/carbon-fiber-rods' },
    foam:   { name: 'Hobby Lobby black foam board 20" × 30" × 3/16"', price: 2.99, mass: 0.0, store: 'Hobby Lobby', url: 'https://www.hobbylobby.com/art-supplies/project-supplies/poster-projects/foam-board---20-x-30/p/101652' },
    petg:   { name: 'Overture PETG 1.75 mm, 1 kg', price: 19.99, mass: 0.0, store: 'Overture (Ampow)', url: 'https://reach.dog/shop/overture-3d/products/overture-petg' },
  };

  const TANKS = {
    '2L':   { label: 'One 2 L soda bottle', V: 2.0e-3, D: 0.105, L: 0.315, mass: 0.048, n: 1 },
    '1L':   { label: 'One 1 L soda bottle', V: 1.0e-3, D: 0.084, L: 0.285, mass: 0.036, n: 1 },
    '2x2L': { label: 'Two 2 L bottles side by side (just for kicks)', V: 4.0e-3, D: 0.105, L: 0.315, mass: 0.096, n: 2 },
    '2x0.5':{ label: 'Two 0.5 L bottles side by side', V: 1.0e-3, D: 0.065, L: 0.195, mass: 0.050, n: 2 },
  };
  const KICK_VALVES = {
    v3v210:   { S: 12e-6, delay: 0.022, ramp: 0.006 },
    ussolid3: { S: 11e-6, delay: 0.025, ramp: 0.006 },
  };
  const JET_VALVES = {
    xc2v025:  { S: 4.2e-6, delay: 0.015, ramp: 0.004 },
    stc2v025: { S: 4.0e-6, delay: 0.012, ramp: 0.003 },
  };
  const CYLINDERS = {
    cyl50: { bore: 0.032, stroke: 0.050, barrel: 0.135, fric: 9 },
    cyl25: { bore: 0.032, stroke: 0.025, barrel: 0.110, fric: 8 },
  };
  const BODIES = {
    foamcf: { label: 'Foam board skin + carbon-rod X-truss', E: 120e9, sigT: 1500e6, sigC: 1000e6, rho: 1550, round: true, note: 'Carbon rods carry the load; the foam board is a light skin glued over them. Lightest, but rods buckle under side impacts.' },
    petg:   { label: 'Printed PETG X-lattice', E: 2.1e9, sigT: 45e6, sigC: 50e6, rho: 1270, round: false, note: 'Tough and bends before it breaks. Heavier than foam + carbon.' },
    plaplus:{ label: 'Printed PLA+ X-lattice', E: 3.2e9, sigT: 40e6, sigC: 55e6, rho: 1230, round: false, note: 'Stiffer than PETG but snaps on hard landings and softens in a hot car.' },
  };
  const SURFACES = {
    asphalt: { label: 'Asphalt', mu: 0.95, rr: 0.015, rough: 1.5, kg: 1e9, cg: 0 },
    concrete:{ label: 'Smooth concrete', mu: 0.85, rr: 0.012, rough: 0.5, kg: 1e9, cg: 0 },
    carpet:  { label: 'Carpet', mu: 0.75, rr: 0.04, rough: 1, kg: 60000, cg: 300 },
    grass:   { label: 'Short grass', mu: 0.55, rr: 0.09, rough: 12, kg: 15000, cg: 250 },
    sand:    { label: 'Packed sand', mu: 0.5, rr: 0.18, rough: 6, kg: 9000, cg: 400 },
  };
  const SUSPENSIONS = {
    flex: { label: 'Printed TPU flexure arms (no extra parts)', k: 1000, c: 9, travel: 0.012 },
    oil:  { label: 'Oil shocks (JAZRIDER TT-02 set)', k: 750, c: 16, travel: 0.022 },
    rigid:{ label: 'Rigid (tyres only)', k: 30000, c: 120, travel: 0.001 },
  };
  const LAYOUTS = {
    '4corner': { label: '4-point corner jets (FL, FR, RL, RR)', ids: ['FL', 'FR', 'RL', 'RR'] },
    '2side':   { label: '2 side jets (L, R) — roll only', ids: ['L', 'R'] },
    '2side2':  { label: '2 valves per side, ganged (L×2, R×2) — roll only', ids: ['L', 'R'], gang: 2 },
    'sidefb':  { label: 'Side + front/back (L, R, F, B)', ids: ['L', 'R', 'F', 'B'] },
  };
  const TRICKS = {
    'hop':        { label: 'Hop (stay level)', kind: 'hop' },
    'boost':      { label: 'Boost hop (jets add lift)', kind: 'hop', boost: true },
    'roll-right': { label: 'Barrel roll right (360°)', kind: 'rot', axis: [1, 0], turns: 1 },
    'roll-left':  { label: 'Barrel roll left (360°)', kind: 'rot', axis: [-1, 0], turns: 1 },
    'double-roll':{ label: 'Double barrel roll (720°)', kind: 'rot', axis: [1, 0], turns: 2 },
    'backflip':   { label: 'Backflip (360° nose-up)', kind: 'rot', axis: [0, 1], turns: 1 },
    'frontflip':  { label: 'Front flip (360° nose-down)', kind: 'rot', axis: [0, -1], turns: 1 },
    'diag':       { label: 'Diagonal corkscrew (roll + pitch 360°)', kind: 'rot', axis: [0.7071, 0.7071], turns: 1 },
    'wheelie':    { label: 'Wheelie (ground, nose up 20°)', kind: 'ground', target: [0, 0.35] },
    'twowheel':   { label: 'Two-wheel ski (ground, 30° tilt)', kind: 'ground', target: [-0.52, 0] },
  };

  function defaults() {
    return {
      scale: 7, body: 'foamcf', rod: 2.0, strut: 2.6, stations: 8,
      tank: '2L', psi: 120,
      kickValve: 'v3v210', cylinder: 'cyl50', kickMount: 'lever', kickEff: 0.85, kickMs: 90,
      layout: '2side2', jetValve: 'xc2v025', nozzle: 4.06, cant: 0,
      suspension: 'flex', suspK: null, suspC: null, tireK: 7000, tireC: 25,
      surface: 'asphalt', slope: 0, roughAmp: null,
      trick: 'roll-right', force: false, landingBurn: true, burnMs: 170,
      comErrX: 0, comErrZ: 0, alphaErr: 1.0, gyroNoise: 0.03, accNoise: 0.25, psiNoise: 0.7,
      wind: 0, rho: 1.2, Cd: 1.0, seed: 1,
      ballast: 0, ballastX: 0, battery: 'lipo', drive: true, ownFilament: false, rodLayout: 'stringers', droopEst: 0.006, planDrop: 12,
    };
  }

  // ---------- geometry & mass model ----------
  function buildModel(pIn) {
    const p = Object.assign(defaults(), pIn || {});
    const k = 1 / p.scale;
    const L = 4.20 * k, W = 2.00 * k, H = 1.20 * k, WB = 2.80 * k, track = W * 0.80;
    const tyreD = 0.065, tyreW = 0.026, Rt = tyreD / 2;
    const plateT = 0.003, clr = 0.016;              // plate underside to ground at static ride height
    const hw = W / 2;
    const tk = TANKS[p.tank], cy = CYLINDERS[p.cylinder], body = BODIES[p.body], lay = LAYOUTS[p.layout];
    const susp = Object.assign({}, SUSPENSIONS[p.suspension]);
    if (p.suspK) susp.k = p.suspK; if (p.suspC) susp.c = p.suspC;
    const warnings = [];

    // Roadster-like body: low long nose, cab-forward glasshouse, fastback, tall tail with spoiler; wheel wells cut in.
    const axleF = WB / 2, axleR = -WB / 2;
    function profile(x) { // x in body coords → section shape (heights above plate top)
      const s = clamp(x / L + 0.5, 0, 1);  // 0 tail .. 1 nose
      let roof;
      const peak = 0.52;
      if (s > peak) { const t = (s - peak) / (1 - peak); roof = H * (1 - 0.66 * Math.pow(t, 1.15)); }
      else { const t = (peak - s) / peak; roof = H * (1 - 0.12 * t * t - 0.04 * t); }
      roof -= (clr + plateT);
      const endTaper = Math.min(1, Math.min(s, 1 - s) / 0.07);
      const hwMax = hw * (0.86 + 0.14 * Math.sqrt(endTaper));
      const cabin = s > 0.22 && s < 0.74;
      const shoulder = cabin ? roof * 0.52 : roof * 0.82;
      const hwTop = cabin ? hwMax * 0.62 : hwMax * 0.86;
      // wheel well: lower sides pulled inboard of the tyres near each axle
      let hwLow = hwMax * 0.94, lowY = 0.004;
      for (const ax of [axleF, axleR]) {
        const steerClr = ax === axleF ? Rt * Math.sin(0.45) : 0;      // front tyres swing inward when steered
        const reach = Rt + 0.016 + steerClr * 0.5, d = Math.abs(x - ax);
        if (d < reach + 0.012) {
          const inner = track / 2 - tyreW / 2 - 0.007 - steerClr;
          const t = clamp((d - reach) / 0.012, 0, 1);                 // 12 mm smooth ramp back to full width
          hwLow = Math.min(hwLow, inner + (hwMax * 0.94 - inner) * t * t * (3 - 2 * t));
        }
      }
      const wellTop = Rt * 2 - clr - plateT + 0.010 + susp.travel;  // tyre top at full bump + 10 mm
      const midY = Math.max(shoulder * 0.55, hwLow < hwMax * 0.9 ? Math.min(wellTop, shoulder * 0.95) : 0);
      return { roof, shoulder: Math.max(shoulder, midY + 0.006), hwMax, hwTop, hwLow, lowY, midY, cabin };
    }
    const nS = p.stations;
    const xs = []; for (let i = 0; i <= nS; i++) xs.push((-0.5 + i / nS) * L * 0.97);
    // keep a section exactly over each axle edge? (not needed) — sections are evenly spaced
    const sections = xs.map(x => {
      const pr = profile(x);
      return [
        v3(x, pr.lowY, -pr.hwLow), v3(x, pr.midY, -pr.hwMax), v3(x, pr.shoulder, -pr.hwMax * 0.97),
        v3(x, pr.roof, -pr.hwTop), v3(x, pr.roof + 0.004, 0), v3(x, pr.roof, pr.hwTop),
        v3(x, pr.shoulder, pr.hwMax * 0.97), v3(x, pr.midY, pr.hwMax), v3(x, pr.lowY, pr.hwLow)];
    });
    const np = 9;
    const nodes = []; sections.forEach((sec, i) => sec.forEach((pt, j) => nodes.push({ p: pt, i, j })));
    const nid = (i, j) => i * np + j;
    const members = [];
    const addM = (a, b, kind) => members.push({ a, b, kind });
    for (let i = 0; i <= nS; i++) for (let j = 0; j < np - 1; j++) addM(nid(i, j), nid(i, j + 1), 'ring');
    for (let i = 0; i < nS; i++) for (let j = 0; j < np; j++) addM(nid(i, j), nid(i + 1, j), 'stringer');
    for (let i = 0; i < nS; i++) for (let j = 0; j < np - 1; j++) { addM(nid(i, j), nid(i + 1, j + 1), 'x'); addM(nid(i, j + 1), nid(i + 1, j), 'x'); }
    // chassis plate as a truss of floor members (cross + diagonals) so the frame is closed underneath
    for (let i = 0; i <= nS; i++) addM(nid(i, 0), nid(i, 8), 'floor');
    for (let i = 0; i < nS; i++) { addM(nid(i, 0), nid(i + 1, 8), 'floor'); addM(nid(i, 8), nid(i + 1, 0), 'floor'); }
    for (const m of members) { const d = sub(nodes[m.b].p, nodes[m.a].p); m.L = len(d); m.e = mul(d, 1 / m.L); }

    // member sections
    const strutSide = (body.round ? p.rod : p.strut) / 1000;
    const A_frame = body.round ? Math.PI * strutSide ** 2 / 4 : strutSide ** 2;
    const I_frame = body.round ? Math.PI * strutSide ** 4 / 64 : strutSide ** 4 / 12;
    const plateBayW = (sections[0][8].z - sections[0][0].z);
    const A_floor = plateT * 0.025, I_floor = 0.025 * plateT ** 3 / 12;  // ~25 mm-wide strip of PETG plate per floor member
    let frameLen = 0, floorLen = 0;
    const foamShear = p.body === 'foamcf' && p.rodLayout === 'stringers';
    for (const m of members) {
      if (foamShear && m.kind === 'x') { m.A = 0.0048 * 0.02; m.I = 0.02 * 0.0048 ** 3 / 12; m.E = 0.25e9; m.sigT = 3e6; m.sigC = 1.5e6; m.foam = true; continue; }
      if (m.kind === 'floor') { m.A = A_floor; m.I = I_floor; m.E = 2.1e9; m.sigT = 45e6; m.sigC = 50e6; floorLen += m.L; }
      else { m.A = A_frame; m.I = I_frame; m.E = body.E; m.sigT = body.sigT; m.sigC = body.sigC; frameLen += m.L; }
    }
    const frameMass = frameLen * A_frame * body.rho * 1.08 + nodes.length * (body.round ? 0.0008 : strutSide ** 3 * 2.5 * body.rho);
    // foam skin area (each bay quad), 0.26 kg/m² foam board
    let skinArea = 0;
    if (p.body === 'foamcf') for (let i = 0; i < nS; i++) for (let j = 0; j < np - 1; j++) {
      const a = sections[i][j], b = sections[i][j + 1], c = sections[i + 1][j];
      skinArea += len(cross(sub(b, a), sub(c, a)));
    }
    const skinMass = skinArea * 0.26;
    const plateL = L * 0.9; let plateArea = 0; for (let i = 0; i < 40; i++) { const x = (-0.5 + (i + 0.5) / 40) * plateL; plateArea += 2 * (profile(x).hwLow - 0.003) * plateL / 40; } const plateW = plateArea / plateL;
    const plateOutline = []; for (let i = 0; i <= 60; i++) { const x = (-0.5 + i / 60) * plateL; plateOutline.push([x, profile(x).hwLow - 0.003]); }
    const plateMass = plateArea * plateT * 0.32 * 1270;   // 55 % lightened PETG plate

    // ---------- components ----------
    const comps = [];
    const C = (key, name, m, x, y, z, sx, sy, sz, cat, extra) => comps.push(Object.assign({ key, name, m, pos: v3(x, y, z), size: v3(sx, sy, sz), cat }, extra || {}));
    const lever = p.kickMount === 'lever';
    const barrel = cy.barrel, cylD = 0.040;
    // jets
    const xF = axleF - Rt - 0.03, xR = axleR + Rt + 0.03, jzC = track / 2 - tyreW / 2 - 0.020;
    let kickX = 0;
    const jetDefs = () => {
      const J = {};
      const jzS = Math.min(profile(kickX).hwLow, hw * 0.9) - 0.02;
      if (p.layout === '4corner') { J.FL = v3(xF, 0, -jzC); J.FR = v3(xF, 0, jzC); J.RL = v3(xR, 0, -jzC); J.RR = v3(xR, 0, jzC); }
      else if (p.layout === 'sidefb') { J.L = v3(kickX, 0, -jzS); J.R = v3(kickX, 0, jzS); J.F = v3(L / 2 - 0.06, 0, 0); J.B = v3(-L / 2 + 0.06, 0, 0); }
      else { J.L = v3(kickX, 0, -jzS); J.R = v3(kickX, 0, jzS); }
      return J;
    };
    let jets, tankX;
    const gang = lay.gang || 1;
    for (let iter = 0; iter < 16; iter++) {
      comps.length = 0;
      jets = jetDefs();
      // bottle behind the kick foot (neck forward to the manifold); cylinder ahead of it, kick valve on top of the cylinder
      tankX = lever ? -L * 0.46 + tk.L / 2 : Math.max(kickX - cylD / 2 - 0.008 - tk.L / 2, -L * 0.46 + tk.L / 2);
      if (tk.n === 1) C('tank', 'Air tank: ' + tk.label, tk.mass, tankX, tk.D / 2 + 0.003, 0, tk.L, tk.D, tk.D, 'tank', { D: tk.D });
      else { C('tank', 'Air tank L', tk.mass / 2, tankX, tk.D / 2 + 0.003, -tk.D / 2 - 0.002, tk.L, tk.D, tk.D, 'tank', { D: tk.D }); C('tank', 'Air tank R', tk.mass / 2, tankX, tk.D / 2 + 0.003, tk.D / 2 + 0.002, tk.L, tk.D, tk.D, 'tank', { D: tk.D }); }
      const cylPart = PARTS[p.cylinder];
      const cylX = lever ? tankX + tk.L / 2 + 0.012 + barrel / 2 : kickX;
      if (lever) {
        C('cyl', 'Kick cylinder ' + cylPart.name.split(' ')[0] + ' (lying flat, pushes a 1:1 bell-crank)', cylPart.mass, cylX, cylD / 2 + 0.003, 0, barrel, cylD, cylD, 'cyl', { horiz: true });
        C('crank', 'Bell-crank + kick foot (printed PETG, M4 pivot) — sits under the bottle at the CoM', 0.025, kickX, 0.006, 0, 0.028, 0.012, 0.03, 'misc');
      } else C('cyl', 'Kick cylinder ' + cylPart.name.split(' ')[0] + ' (vertical)', cylPart.mass, kickX, barrel / 2 - 0.009, 0, cylD, barrel, cylD, 'cyl');
      C('valveK', 'Kick valve (' + PARTS[p.kickValve].name.split(' ')[0] + ')', PARTS[p.kickValve].mass, lever ? cylX + barrel * 0.22 : kickX + 0.045, lever ? cylD + 0.003 + 0.017 : 0.019, 0, 0.045, 0.032, 0.03, 'valve', { valve: 'K' });
      for (const id in jets) { const vx = p.layout === '4corner' || id === 'F' || id === 'B' ? jets[id].x : jets[id].x - 0.06; const zz = jets[id].z, lim = Math.min(profile(vx - 0.015).hwLow, profile(vx + 0.015).hwLow) - 0.006 - 0.015 * gang; C('valve' + id, 'Jet valve ' + id + (gang > 1 ? ' ×' + gang : ''), PARTS[p.jetValve].mass * gang, vx, 0.032, zz === 0 ? 0 : Math.sign(zz) * Math.min(Math.abs(zz), lim), 0.026, 0.058, 0.03 * gang, 'valve', { valve: id }); }
      const fwd = axleF - 0.01;
      C('batt', 'Battery: ' + PARTS[p.battery].name, PARTS[p.battery].mass, fwd, 0.013, 0, p.battery === 'lipo' ? 0.059 : 0.064, p.battery === 'lipo' ? 0.023 : 0.019, p.battery === 'lipo' ? 0.030 : 0.0175, 'batt');
      C('elec', 'ESP32 + MPU-6050 + 3× TB6612 + D24V22F5 deck', 0.040, lever ? cylX - barrel * 0.22 : kickX + 0.05, lever ? cylD + 0.003 + 0.008 : 0.02, lever ? 0 : 0.04, 0.06, 0.012, 0.05, 'elec');
      C('psens', 'Pressure transducer', PARTS.psens.mass, tankX + tk.L / 2 + 0.006, 0.02, tk.D / 2 + 0.002 > 0.05 ? 0.035 : 0.03, 0.02, 0.03, 0.02, 'elec');
      if (p.drive) {
        C('motors', 'Drive: 2× N20 + gearing', 2 * PARTS.n20.mass + 0.012, axleR, 0.012, 0, 0.05, 0.022, track * 0.5, 'drive');
        C('servo', 'Steering servo MG90S + linkage', PARTS.servo.mass + 0.006, axleF - 0.03, 0.015, 0, 0.03, 0.03, 0.02, 'drive');
      }
      C('plate', 'Chassis plate (PETG, 2 printed halves)', plateMass, 0, -plateT / 2, 0, plateL, plateT, plateW, 'chassis');
      C('frame', 'Body frame: ' + body.label, frameMass, 0, H * 0.4, 0, L, H * 0.75, W, 'frame');
      if (skinMass) C('skin', 'Foam-board skin (' + (skinArea).toFixed(2) + ' m²)', skinMass, 0, H * 0.45, 0, L, H * 0.8, W, 'frame');
      C('susp', 'Suspension: ' + susp.label, p.suspension === 'oil' ? PARTS.shocks.mass + 0.03 : 0.03, 0, 0.01, 0, WB, 0.02, track, 'misc');
      C('plumb', 'Tubing, fittings, tees, bulkheads, fill valve', 0.075, tankX + tk.L / 2, 0.05, 0, 0.08, 0.03, 0.06, 'misc');
      C('wiring', 'Wiring, screws, glue', 0.040, 0, 0.03, 0, 0.1, 0.02, 0.05, 'misc');
      if (p.ballast) C('ballast', 'Trim ballast', p.ballast / 1000, p.ballastX / 1000, 0.006, 0, 0.02, 0.008, 0.02, 'misc');
      var m = 0, cm = v3();
      for (const c of comps) { m += c.m; cm = add(cm, mul(c.pos, c.m)); }
      cm = mul(cm, 1 / m);
      if (Math.abs(cm.x - kickX) < 1e-4) break;
      kickX = cm.x;
    }
    const wheelsMass = PARTS.wheels.mass;
    const wheelPos = { FL: v3(axleF, 0, -track / 2), FR: v3(axleF, 0, track / 2), RL: v3(axleR, 0, -track / 2), RR: v3(axleR, 0, track / 2) };
    // wheels are separate (unsprung) bodies but count toward total mass for CoM/inertia at rest
    const mu_w = wheelsMass / 4 + 0.008;
    const mSprung = m;
    const mTot = m + 4 * mu_w;
    // CoM including build error
    cm = v3(cm.x + p.comErrX / 1000, cm.y, cm.z + p.comErrZ / 1000);
    let Ixx = 0, Iyy = 0, Izz = 0;
    for (const c of comps) {
      const d = sub(c.pos, cm), s = c.size;
      let f = c.cat === 'frame' ? 1 / 6 : 1 / 12;
      Ixx += c.m * (f * (s.y * s.y + s.z * s.z) + d.y * d.y + d.z * d.z);
      Iyy += c.m * (f * (s.x * s.x + s.z * s.z) + d.x * d.x + d.z * d.z);
      Izz += c.m * (f * (s.x * s.x + s.y * s.y) + d.x * d.x + d.y * d.y);
    }
    // fit check: every internal part must sit inside the body profile
    const fit = [];
    for (const c of comps) {
      if (['frame', 'chassis', 'misc'].includes(c.cat) && c.key !== 'crank') continue;
      for (const xx of [c.pos.x - c.size.x / 2, c.pos.x, c.pos.x + c.size.x / 2]) {
        const pr = profile(xx);
        const top = c.pos.y + c.size.y / 2;
        const out = Math.abs(c.pos.z) + c.size.z / 2;
        if (Math.abs(xx) > L * 0.485) { fit.push(`${c.name.split(':')[0]} sticks out of the ${xx > 0 ? 'nose' : 'tail'}`); break; }
        if (top > pr.roof - 0.004) { fit.push(`${c.name.split(':')[0]} is ${((top - pr.roof + 0.004) * 1000).toFixed(0)} mm taller than the roof at x=${(xx * 1000).toFixed(0)} mm`); break; }
        const allow = top < pr.midY ? pr.hwLow : top < pr.shoulder ? pr.hwMax * 0.95 : pr.hwTop;
        if (out > allow - 0.003) { fit.push(`${c.name.split(':')[0]} is ${((out - allow + 0.003) * 1000).toFixed(0)} mm too wide at x=${(xx * 1000).toFixed(0)} mm`); break; }
      }
    }
    if (!lever && barrel + 0.004 > profile(kickX).roof) fit.push(`A vertical ${p.cylinder === 'cyl50' ? '32×50' : '32×25'} cylinder (${(barrel * 1000).toFixed(0)} mm) is taller than the roof (${(profile(kickX).roof * 1000).toFixed(0)} mm) — use the lever mount or a bigger scale`);
    // static suspension sag
    const sag = (mTot * G / 4) / susp.k;
    if (sag > susp.travel * 0.8) warnings.push(`Suspension too soft for ${(mTot * 1000).toFixed(0)} g: static sag ${(sag * 1000).toFixed(1)} mm of ${(susp.travel * 1000).toFixed(0)} mm travel — it will bottom out`);

    // wheel mounts: body-frame point the hub hangs from; hub centre = mount - (0, hang - s, 0)
    const hang0 = Rt + 0; // hub sits Rt below plate-bottom-ish at full droop… set so that at static sag plate underside is clr above ground
    // plate underside at y = -plateT; ground at y = -(plateT + clr) at static; hub centre y_static = ground + Rt
    const hubStaticY = -(plateT + clr) + Rt;
    const wheels = {};
    for (const id in wheelPos) {
      const wp = wheelPos[id];
      wheels[id] = { id, mount: v3(wp.x, hubStaticY - sag, wp.z), front: id[0] === 'F', left: id[1] === 'L', drive: id[0] === 'R' };
    }
    // hull contact points
    const hull = [];
    sections.forEach((sec, i) => sec.forEach((pt, j) => { if (j !== 0 && j !== 8) hull.push(pt); }));
    hull.push(v3(L * 0.49, 0.01, 0), v3(-L * 0.49, 0.02, 0));
    for (let i = 0; i <= nS; i += Math.max(1, Math.floor(nS / 5))) { const e = profile(xs[i]).hwLow - 0.003; hull.push(v3(xs[i], -plateT, -e), v3(xs[i], -plateT, e)); }

    // plumbing layout (for drawing + line volumes)
    const manifold = v3(tankX + tk.L / 2 + 0.006, tk.n === 1 ? tk.D / 2 + 0.003 : tk.D + 0.01, 0);
    const tubes = [];
    const pathLen = pts => { let l = 0; for (let i = 1; i < pts.length; i++) l += len(sub(pts[i], pts[i - 1])); return l; };
    const vK = comps.find(c => c.valve === 'K').pos;
    tubes.push({ id: 'upK', valve: 'K', kind: 'up', pts: [manifold, v3(manifold.x, 0.05, 0), v3(vK.x, 0.05, vK.z), vK] });
    tubes.push({ id: 'dnK', valve: 'K', kind: 'down', pts: [vK, lever ? v3(vK.x - 0.015, 0.026, 0) : v3(kickX, barrel, 0)] });
    for (const id in jets) {
      const vp = comps.find(c => c.valve === id).pos;
      tubes.push({ id: 'up' + id, valve: id, kind: 'up', pts: [manifold, v3(manifold.x, 0.07, 0), v3(manifold.x, 0.07, vp.z * 0.8), v3(vp.x, 0.07, vp.z * 0.8), v3(vp.x, 0.065, vp.z), v3(vp.x, vp.y + 0.03, vp.z)] });
      tubes.push({ id: 'dn' + id, valve: id, kind: 'down', pts: [v3(vp.x, vp.y - 0.03, vp.z), v3(jets[id].x, -plateT - 0.004, jets[id].z)] });
    }
    for (const t of tubes) t.len = pathLen(t.pts);
    const tubeTotal = tubes.reduce((a, t) => a + t.len, 0);

    // ---------- bill of materials & cost ----------
    const nJetValves = Object.keys(jets).length * gang;
    const bom = [];
    const B = (key, qty, why) => { const pt = PARTS[key]; bom.push({ key, qty, why, name: pt.name, unit: pt.price, cost: pt.price * qty, url: pt.url, store: pt.store }); };
    B('esp32', 1, 'flight computer'); B('imu', 1, 'gyro + accelerometer'); B('psens', 1, 'tank pressure');
    const channels = 1 + nJetValves / gang + (p.drive ? 1 : 0);   // kick + jet groups + drive (both motors share one channel)
    B('tb6612', Math.ceil(channels / 2), `${channels} switched channels (valves + drive)`);
    B(p.drive ? 'buck' : 'buck5', 1, '5 V for sensor/ESP32' + (p.drive ? '/servo' : '')); B(p.battery, 1, 'power'); if (p.drive) { B('n20', 2, 'rear drive'); B('servo', 1, 'steering'); }
    B('wheels', 1, '65 mm tyres with foam inserts'); if (p.suspension === 'oil') B('shocks', 1, 'oil dampers');
    B(p.cylinder, 1, 'kick'); B(p.kickValve, 1, 'kick valve'); B(p.jetValve, nJetValves, 'jets');
    B('tubing', 1, `${(tubeTotal * 100).toFixed(0)} cm needed`); B('fitN2', 1, 'valve ports (1/4" NPT)'); B('fitN1', 1, 'cylinder + sensor (1/8" NPT)');
    B('tee', 2 + Math.max(0, Object.keys(jets).length - 2), 'manifold'); B('bulk', tk.n, 'through bottle cap' + (tk.n > 1 ? 's' : '')); B('fbulk', 2, 'fill + sensor ports'); B('fill', 1, 'bike-pump fill');
    if (p.body === 'foamcf') { const rodM = frameLen * 1.15; B(p.rod >= 2.5 ? 'cf3' : 'cf2', Math.ceil(rodM / 0.95), `${rodM.toFixed(1)} m of rod`); B('foam', Math.ceil(skinArea * 1.6 / 0.387), `${skinArea.toFixed(2)} m² of skin`); }
    if (!p.ownFilament) B('petg', 1, p.body === 'foamcf' ? 'chassis plate, crank, mounts' : 'lattice + chassis');
    const cost = bom.reduce((a, b) => a + b.cost, 0);

    return { p, L, W, H, WB, track, tyreD, tyreW, Rt, plateT, clr, hw, profile, sections, nodes, members, np, nS, xs,
      comps, plateOutline, mass: mTot, mSprung, mu_w, cm, I: v3(Ixx, Iyy, Izz), kickX, jets, gang, wheels, susp, sag, hull, tubes, manifold,
      tk, cy, body, lay, lever, barrel, fit, warnings, bom, cost, frameLen, frameMass, skinArea, skinMass, plateMass, tankX, A_frame, I_frame };
  }

  // ---------- gas dynamics ----------
  function mdotOrifice(Pu, Tu, Pd, A) {
    if (A <= 0 || Pu <= Pd) return 0;
    const pr = Pd / Pu;
    if (pr <= 0.5283) return A * Pu * Math.sqrt(GAM / (R_AIR * Tu)) * 0.5787;
    return A * Pu * Math.sqrt(2 * GAM / ((GAM - 1) * R_AIR * Tu) * (Math.pow(pr, 2 / GAM) - Math.pow(pr, (GAM + 1) / GAM)));
  }
  function nozzleThrust(P, T, A) {
    if (P <= PA * 1.0005) return { F: 0, md: 0, ve: 0 };
    const md = mdotOrifice(P, T, PA, A);
    if (P / PA > 1.893) { const ve = Math.sqrt(2 * GAM / (GAM + 1) * R_AIR * T); return { F: md * ve + (P * 0.5283 - PA) * A, md, ve }; }
    const ve = Math.sqrt(2 * CP * T * (1 - Math.pow(PA / P, (GAM - 1) / GAM)));
    return { F: md * ve, md, ve };
  }
  const seriesArea = (...as) => { let s = 0; for (const a of as) { if (a <= 0) return 0; s += 1 / (a * a); } return 1 / Math.sqrt(s); };
  const tubeArea = (id, Lt) => Math.PI * id * id / 4 / Math.sqrt(1.5 + 0.03 * Lt / id);

  // ---------- ground ----------
  function makeGround(p) {
    const sf = SURFACES[p.surface];
    const amp = (p.roughAmp != null ? p.roughAmp : sf.rough) / 1000;
    const tg = Math.tan(p.slope * Math.PI / 180);
    const h = (x, z) => x * tg + amp * (0.55 * Math.sin(x * 23.1) * Math.sin(z * 19.7) + 0.3 * Math.sin((x + 0.7 * z) * 41.3) + 0.15 * Math.sin(x * 87 + z * 63));
    const grad = (x, z) => { const e = 0.002; return [(h(x + e, z) - h(x - e, z)) / (2 * e), (h(x, z + e) - h(x, z - e)) / (2 * e)]; };
    return { sf, h, grad, amp, tg };
  }

  // ---------- flight controller (identical logic in firmware/controller.h) ----------
  function makeController(p, model) {
    const trick = TRICKS[p.trick];
    const fP = psi => Math.max(psi - 42, 2);
    const aPlan = (cA, psi, T, tau) => { const a1 = cA * fP(psi), a2 = cA * fP((psi + 14.7) * Math.exp(-0.45 * T / tau) - 14.7); return 2 / (1 / a1 + 1 / a2); };   // jet thrust ∝ (tank psi − 42): fitted to the line + valve + nozzle losses
    // jets: torque direction per jet in (roll, pitch) for unit thrust; from position (x, z) and cant
    const jets = Object.keys(model.jets).map(id => {
      const j = model.jets[id], r = sub(j, model.cm);
      return { id, t: [-r.z, r.x] };           // τ = r × (0,F,0) → roll = -z·F, pitch = x·F
    });
    // "bench calibration" priors: roll/pitch accel at 90 psi with the jets that push each way (what CALROLL/CALPITCH measure)
    const F90 = 0.8 * nozzleThrust(90 * PSI + PA, T0, seriesArea(JET_VALVES[p.jetValve].S * model.gang, Math.PI * (p.nozzle / 1000) ** 2 / 4 * 0.85 * model.gang)).F;
    const alphaAxis = (u) => { let tq = 0; for (const j of jets) { const c = j.t[0] * u[0] + j.t[1] * u[1]; if (c > 0) tq += c * F90; } return tq / (u[0] * u[0] * model.I.x + u[1] * u[1] * model.I.z); };
    const c = { phase: 'ARMED', t: 0, th: [0, 0], vEst: 0, airborne: false, why: '', wT: 0, alphaMeas: 0, replanned: false,
      onset: -1, delayMeas: 0, tLand: 0, spinT0: 0, w0: 0, cA: 0, tau: 0, pSpin0: -1, tSpin0: 0, target: [0, 0], burning: false, groundT: 0, gxLift: 0, gzLift: 0 };
    const out = { K: 0 }; for (const j of jets) out[j.id] = 0;
    const u = trick.axis ? (() => { const l = Math.hypot(trick.axis[0], trick.axis[1]); return [trick.axis[0] / l, trick.axis[1] / l]; })() : [1, 0];
    const prior = trick.kind === 'rot' ? p.alphaErr * alphaAxis(u) : 0;
    c.prior = prior; c.priorRoll = p.alphaErr * alphaAxis([1, 0]); c.priorPitch = p.alphaErr * alphaAxis([0, 1]);
    // choose jets for a desired torque direction (roll, pitch); 'exclusive' = only jets that help
    function fire(Td, minCos) {
      const m = Math.hypot(Td[0], Td[1]);
      for (const j of jets) {
        const tl = Math.hypot(j.t[0], j.t[1]) || 1;
        out[j.id] = m > 1e-6 && (j.t[0] * Td[0] + j.t[1] * Td[1]) / (tl * m) > minCos ? 1 : 0;
      }
    }
    function holdTorque(target, g) { return [-(8 * (c.th[0] - target[0]) + 1.0 * g[0]), -(8 * (c.th[1] - target[1]) + 1.0 * g[1])]; }
    function holdFire(target, g) { const T = holdTorque(target, g); const m = Math.hypot(T[0], T[1]); if (m > 1) fire(T, 0.35); else fire([0, 0], 1); }
    c.launch = () => { if (trick.kind === 'ground') { c.phase = 'GROUND'; c.groundT = 0; } else { c.phase = 'KICK'; out.K = 1; } };
    c.step = (s) => {   // s: {gx, gz, az, amag, psi}
      const dt = 0.001;
      if (c.phase === 'ARMED' || c.phase === 'LANDED' || c.phase === 'DONE') return out;
      c.t += 1;
      c.th[0] += s.gx * dt; c.th[1] += s.gz * dt;
      const g = [s.gx, s.gz];
      if (c.phase === 'GROUND') {   // wheelie / two-wheel: hold an attitude on the ground with the jets
        c.groundT += 1;
        const tgt = c.groundT < 1600 ? trick.target : [0, 0];
        holdFire(tgt, g);
        if (s.psi < 30 || c.groundT > 2200) { for (const k in out) out[k] = 0; c.phase = 'DONE'; }
        return out;
      }
      if (c.phase === 'KICK') {
        c.vEst += (s.az - G) * dt;
        if (c.t >= p.kickMs) out.K = 0;
        if (c.t > 12 && s.amag < 0.3 * G) {
          out.K = 0; c.airborne = true; c.tLift = c.t; c.gxLift = s.gx; c.gzLift = s.gz;
          const vv = Math.max(c.vEst, 0), tAir = (vv + Math.sqrt(vv * vv + 2 * G * p.droopEst)) / G; c.tLand = c.t + tAir * 1000;
          if (trick.kind === 'hop') { c.phase = trick.boost ? 'BOOST' : 'HOLD'; c.target = [0, 0]; }
          else {
            const tAvail = tAir - 0.06, Th = trick.turns * 2 * Math.PI;
            c.cA = 0.95 * prior / fP(90); const a = aPlan(c.cA, s.psi, tAir, p.tauEst || 1.4 * model.tk.V / 2e-3);
            const w0 = u[0] * s.gx + u[1] * s.gz, prog0 = u[0] * c.th[0] + u[1] * c.th[1];
            const wp = Math.max(w0, 0), th = Th - prog0 + wp * wp / (2 * a), B = tAvail + wp / a, disc = B * B - 4 * th / a;
            const needT = 2 * Math.sqrt(Math.max(th, 0) / a) - wp / a + Math.max(-w0, 0) * 2 / a;
            if (!p.force && (a <= 0 || tAvail < 0.95 * needT)) { c.phase = 'ABORT'; c.why = `predicted ${tAir.toFixed(2)} s of air, needs ≥ ${(0.95 * needT + 0.06).toFixed(2)} s`; }
            else {
              c.wT = Math.min(Math.max(disc > 0 ? (B - Math.sqrt(disc)) * a / 2 : B * a / 2, wp), 35);
              c.spinT0 = c.t; c.w0 = w0;
              c.phase = w0 >= c.wT ? 'COAST' : 'SPIN';
            }
          }
        }
        if (c.t > 400 && c.phase === 'KICK') { c.phase = 'ABORT'; c.why = 'no lift-off detected'; out.K = 0; }
      }
      const isRot = trick.kind === 'rot';
      const w = u[0] * s.gx + u[1] * s.gz;
      const prog = u[0] * c.th[0] + u[1] * c.th[1];
      const v = [-u[1], u[0]];                       // axis orthogonal to the trick axis
      const offW = v[0] * s.gx + v[1] * s.gz, offTh = v[0] * c.th[0] + v[1] * c.th[1];
      const Th = isRot ? trick.turns * 2 * Math.PI : 0;
      if (c.phase === 'SPIN') {
        if (c.pSpin0 < 0) { c.pSpin0 = s.psi + 14.7; c.tSpin0 = c.t; }
        const pa = s.psi + 14.7, el = (c.t - c.tSpin0) / 1000;
        if (el > 0.04 && pa < c.pSpin0) c.tau = Math.min(10, Math.max(0.2, -el / Math.log(pa / c.pSpin0)));
        const dw = w - c.w0;
        if (c.onset < 0 && dw > 0.3) { c.onset = c.t; c.delayMeas = (c.onset - c.spinT0) / 1000; }
        if (c.onset > 0 && !c.replanned && dw > 3.0 && c.t - c.onset >= 6) {
          c.replanned = true; c.alphaMeas = (dw - 0.3) / ((c.t - c.onset) / 1000);
          c.cA = c.alphaMeas / fP(s.psi); const T = (c.tLand - c.t) / 1000 - 0.08; const a = aPlan(c.cA, s.psi, T, c.tau > 0 ? c.tau : (p.tauEst || 1.4 * model.tk.V / 2e-3));
          const w0 = Math.max(w, 0);
          const th = Th - prog + w0 * w0 / (2 * a), B = T + w0 / a, disc = B * B - 4 * th / a;
          c.wT = Math.min(Math.max(disc > 0 ? (B - Math.sqrt(disc)) * a / 2 : B * a / 2, w0), 35);
          const needT = 2 * Math.sqrt(Math.max(Th - prog, 0) / a) * 1.1;
          const a1 = 1.2 * c.cA * fP(s.psi), B1 = T + w0 / a1, disc1 = B1 * B1 - 4 * (Th - prog + w0 * w0 / (2 * a1)) / a1;
          if (!p.force && disc1 <= 0 && prog < 0.8 && w < 12) { c.phase = 'ABORT'; c.why = 'not enough air left to finish — rolled back to level mid-air'; }
        }
        if (c.phase === 'SPIN' && w >= c.wT) c.phase = 'COAST';
      } else if (c.phase === 'COAST') {
        const tu = c.tau > 0 ? c.tau : 1.0, P0a = s.psi + 14.7;
        let ww = w, ang = w * Math.max(c.delayMeas, 0.02), tt = 0;
        while (ww > 0 && tt < 1.5) { const a = c.cA * fP(P0a * Math.exp(-tt / tu) - 14.7) * 0.92; ang += ww * 0.002; ww -= a * 0.002; tt += 0.002; }
        if (Th - prog <= ang + 0.08) c.phase = 'BRAKE';
      } else if (c.phase === 'BRAKE') {
        if (w <= 0.3) { c.phase = 'HOLD'; c.target = [u[0] * Th, u[1] * Th]; }
      }
      // jet selection
      if (c.airborne) {
        const hold = holdTorque(c.phase === 'ABORT' ? [0, 0] : c.target, g);
        const offHold = -(8 * offTh + 1.0 * offW);           // keep the other axis level during the trick
        const late = (c.tLand - c.t) <= p.burnMs;
        const level = Math.abs(c.th[0] - c.target[0]) < 0.35 && Math.abs(c.th[1] - c.target[1]) < 0.35;
        if (c.phase === 'SPIN') fire([u[0] * 10 + v[0] * clamp(offHold, -3, 3), u[1] * 10 + v[1] * clamp(offHold, -3, 3)], 0.35);
        else if (c.phase === 'BRAKE') fire([-u[0] * 10 + v[0] * clamp(offHold, -3, 3), -u[1] * 10 + v[1] * clamp(offHold, -3, 3)], 0.35);
        else if (c.phase === 'COAST') { const T = [v[0] * offHold, v[1] * offHold]; if (Math.hypot(T[0], T[1]) > 1) fire(T, 0.35); else fire([0, 0], 1); }
        else if ((c.phase === 'BOOST' && c.t < (c.tLand + c.tLift) / 2 && s.psi > 40) || (p.landingBurn && late && level && (c.phase === 'HOLD' || c.phase === 'ABORT' || c.phase === 'BOOST'))) {
          c.burning = true; fire(hold, -0.2);              // all jets that don't fight the attitude: lift
          if (Math.hypot(hold[0], hold[1]) < 1) for (const j of jets) out[j.id] = 1;
        } else holdFire(c.phase === 'ABORT' ? [0, 0] : c.target, g);
      }
      if (c.phase === 'SETTLE') {   // on the ground: fight any roll-over for 0.6 s
        c.settleT += 1;
        const up = [Math.round(c.th[0] / (2 * Math.PI)) * 2 * Math.PI, Math.round(c.th[1] / (2 * Math.PI)) * 2 * Math.PI];
        const e0 = c.th[0] - up[0], e1 = c.th[1] - up[1];
        if (Math.abs(e0) > 0.12 || Math.abs(e1) > 0.12 || Math.abs(s.gx) > 1 || Math.abs(s.gz) > 1) holdFire(up, g); else fire([0, 0], 1);
        out.K = 0;
        if (c.settleT >= 600 || s.psi < 20) { for (const k in out) out[k] = 0; c.phase = 'LANDED'; }
        return out;
      }
      if ((c.airborne && c.t > 120 && s.amag > 3 * G) || c.t > 2500) { for (const k in out) out[k] = 0; c.phase = 'SETTLE'; c.settleT = 0; }
      return out;
    };
    c.out = out; c.jets = jets;
    return c;
  }

  // ---------- the simulator (stateful, steppable) ----------
  class Sim {
    constructor(pIn) {
      this.p = Object.assign(defaults(), pIn || {});
      const p = this.p, M = this.model = buildModel(p);
      this.ground = makeGround(p);
      let seed = p.seed * 9301 + 49297; this.rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      this.gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += this.rnd(); return (u - 3) / Math.sqrt(0.5); };
      this.dt = 2e-4;   // 5 kHz physics: checked against 10 kHz — same air time, roll and outcome
      this.t = 0;
      this.input = { throttle: 0, steer: 0 };
      this.cmRel = v => sub(v, M.cm);
      // pneumatics
      const tk = M.tk;
      this.tank = { V: tk.V, T: T0 };   // PET bottles stretch ~3 % at 120 psi
      this.tank.m = (p.psi * PSI + PA) * tk.V / (R_AIR * T0); this.tank.m0 = this.tank.m; this.tank.mPrev = this.tank.m;
      const tubeID = 0.00406, nozA = Math.PI * (p.nozzle / 1000) ** 2 / 4 * 0.85;
      this.valves = {};
      const mk = (id, spec, Vd, Aexit, n) => {
        const up = M.tubes.find(t => t.id === 'up' + id), dn = M.tubes.find(t => t.id === 'dn' + id);
        const Vline = Vd + Math.PI * tubeID ** 2 / 4 * dn.len;
        this.valves[id] = { id, S: spec.S * n, delay: spec.delay, ramp: spec.ramp, cmd: 0, cmdT: -1, open: 0,
          Aup: tubeArea(tubeID, up.len) * Math.sqrt(n), Adn: tubeArea(tubeID, dn.len) * n, Vd: Vline,
          m: PA * Vline / (R_AIR * T0), Aexit: Aexit * n, F: 0, md: 0, P: PA, ve: 0 };
      };
      mk('K', KICK_VALVES[p.kickValve], 3e-6, 0, 1);
      for (const id in M.jets) mk(id, JET_VALVES[p.jetValve], 0.4e-6, nozA, M.gang);
      this.jetR = {}; for (const id in M.jets) this.jetR[id] = this.cmRel(v3(M.jets[id].x, -M.plateT - 0.006, M.jets[id].z));
      const ca = p.cant * Math.PI / 180;
      this.jetDir = {}; for (const id in M.jets) { const sz = Math.sign(M.jets[id].z); this.jetDir[id] = v3(0, Math.cos(ca), -sz * Math.sin(ca)); } // canted outward: exhaust outward → force inward
      // kick
      const cy = M.cy; this.Ap = Math.PI * cy.bore ** 2 / 4;
      this.footR = this.cmRel(v3(M.kickX, -M.plateT - 0.0, 0));
      this.footGap0 = 0.006; this.s = 0; this.footDown = false; this.snatched = false;
      this.kickEff = p.kickEff * (M.lever ? 0.92 : 1);
      // wheels
      this.W = {};
      for (const id in M.wheels) { const w = M.wheels[id]; this.W[id] = { id, mount: this.cmRel(w.mount), s: M.sag, sd: 0, spin: 0, spinRate: 0, steer: 0, Fn: 0, defl: 0, front: w.front, drive: w.drive, left: w.left }; }
      this.hull = M.hull.map(h => ({ r: this.cmRel(h), k: p.body === 'foamcf' ? 7000 : 12000, c: 60, mu: 0.45 }));
      // rigid body
      this.m = M.mass; this.I = M.I;
      this.pos = v3(0, 0, 0); this.vel = v3(0, 0, 0); this.q = { w: 1, x: 0, y: 0, z: 0 }; this.w = v3();
      // place so plate underside is clr above ground (static)
      this.pos.y = M.plateT + M.clr - (-M.cm.y) * 0 + (M.cm.y);
      this.pos.y = this.ground.h(0, 0) + M.clr + M.plateT + M.cm.y;
      this.ctrl = makeController(p, M);
      this.launched = false; this.liftAt = -1; this.landedAt = -1; this.airborne = false;
      this.maxH = 0; this.peakG = 0; this.peakImpact = 0; this.maxTiltAfter = 0; this.nextCtrl = 0; this.nextRec = 0;
      this.rec = []; this.contactLog = null;
      this.lastAcc = v3(); this.lastWdot = v3(); this.events = [];
      this.groundY0 = this.ground.h(0, 0);
    }
    trigger(force) {
      if (this.launched) return false;
      if (force !== undefined) this.p.force = force;
      this.launched = true; this.tLaunch = this.t; this.ctrl.launch(); this.events.push({ t: this.t, e: 'launch' });
      return true;
    }
    airSeconds() {   // seconds of firing one side's jets before the tank drops to 45 psi (below that the jets barely push)
      const M = this.model, ids = Object.keys(this.valves).filter(k => k !== 'K');
      const n = ids.length >= 4 ? 2 : 1, v = this.valves[ids[0]];
      const A = seriesArea(v.S, v.Aup, v.Adn, v.Aexit) * n;
      let m = this.tank.m, t = 0; const V = this.tank.V, Pmin = 45 * PSI + PA;
      while (t < 30) { const P = m * R_AIR * T0 / V; if (P <= Pmin) break; m -= mdotOrifice(P, T0, PA, A) * 0.005; t += 0.005; }
      return t;
    }
    rearm(trick) {   // new attempt without refilling (the tank keeps whatever is left)
      if (trick) this.p.trick = trick;
      this.ctrl = makeController(this.p, this.model);
      this.launched = false; this.airborne = false; this.liftAt = -1; this.landedAt = -1; this.snatched = false; this.footDown = false;
      this.maxH = 0; this.peakG = 0; this.peakImpact = 0; this.vTouch = 0; this.maxTiltAfter = 0;
    }
    rideHeight() { return this.pos.y - this.ground.h(this.pos.x, this.pos.z); }
    step(n) {
      const p = this.p, M = this.model, dt = this.dt, gr = this.ground;
      for (let it = 0; it < n; it++) {
        const q = this.q;
        // ---- pneumatics ----
        const Pt = this.tank.m * R_AIR * this.tank.T / this.tank.V;
        for (const id in this.valves) {
          const v = this.valves[id];
          if (v.cmdT >= 0) {
            const el = this.t - v.cmdT - v.delay;
            if (v.cmd) { if (el > 0) v.open = Math.min(1, v.open + dt / v.ramp); }
            else if (el > -v.delay * 0.4) v.open = Math.max(0, v.open - dt / (v.ramp * 0.8));
          }
          let Vd = v.Vd; if (id === 'K') Vd += this.Ap * this.s;
          const Pd = v.m * R_AIR * T0 / Vd; v.P = Pd;
          const Aval = v.S * v.open;
          if (Aval > 0) { const A = seriesArea(v.Aup, Aval, v.Adn); const md = mdotOrifice(Pt, this.tank.T, Pd, A) - mdotOrifice(Pd, T0, Pt, A); this.tank.m -= md * dt; v.m += md * dt; }
          if (id === 'K') { const mdx = mdotOrifice(Pd, T0, PA, v.S * (1 - v.open) * 0.9); v.m -= mdx * dt; }
          else { const th = nozzleThrust(Pd, T0, v.Aexit); v.F = th.F; v.md = th.md; v.ve = th.ve; v.m -= th.md * dt; const mmin = PA * Vd / (R_AIR * T0); if (v.m < mmin) v.m = mmin; }
        }
        this.tank.T = this.tank.T * Math.pow(this.tank.m / this.tank.mPrev, GAM - 1) + (T0 - this.tank.T) * dt / 4.0;
        this.tank.mPrev = this.tank.m;
        // ---- forces ----
        let F = v3(0, -this.m * G, 0), Tb = v3();
        const upW = rot(q, v3(0, 1, 0));
        for (const id in this.jetR) {
          const v = this.valves[id]; if (v.F <= 0) continue;
          const fb = mul(this.jetDir[id], v.F);
          F = add(F, rot(q, fb)); Tb = add(Tb, cross(this.jetR[id], fb));
        }
        // kick piston + foot
        const vk = this.valves.K, cy = M.cy;
        const Pc = vk.m * R_AIR * T0 / (vk.Vd + this.Ap * this.s);
        const Fp = Math.max(0, (Pc - PA) * this.Ap * this.kickEff - 10);
        const mountW = add(this.pos, rot(q, this.footR));
        const gap = (mountW.y - gr.h(mountW.x, mountW.z)) / Math.max(upW.y, 0.2) - 0 ;
        let Fbody = 0;
        const gapEff = gap - 0.0;   // foot rests 6 mm above ground when retracted (mount at plate underside, foot pad 6 mm)
        if (Fp > 0 && upW.y > 0.3 && gapEff - this.footGap0 <= cy.stroke) {
          this.s = Math.max(0, gapEff - this.footGap0);
          if (gapEff - this.footGap0 >= 0) Fbody = Math.max(0, Fp - cy.fric);
          this.footDown = true;
        } else {
          if (this.footDown && gapEff - this.footGap0 > cy.stroke && !this.snatched) { this.snatched = true; const vu = dot(this.vel, upW); this.vel = sub(this.vel, mul(upW, vu * 0.03 / (this.m + 0.03))); }
          this.footDown = false;
          this.s = Fp > 0 ? cy.stroke : Math.max(0, this.s - dt * 0.4);
        }
        F = add(F, mul(upW, Fbody));
        Tb = add(Tb, cross(v3(this.footR.x, 0, this.footR.z), v3(0, Fbody, 0)));
        // wheels: suspension + tyre
        let anyContact = false, contactSum = 0;
        const fwdB = v3(1, 0, 0);
        const steerCmd = clamp(this.input.steer, -1, 1) * 0.42;
        for (const id in this.W) {
          const wl = this.W[id];
          if (wl.front) { const d = steerCmd - wl.steer; wl.steer += clamp(d, -10 * dt, 10 * dt); }
          const hubB = v3(wl.mount.x, wl.mount.y + wl.s, wl.mount.z);
          const C = add(this.pos, rot(q, hubB));
          const axB = wl.front ? v3(Math.sin(wl.steer), 0, Math.cos(wl.steer)) : v3(0, 0, 1);
          const ax = rot(q, axB);
          let d = sub(v3(0, -1, 0), mul(ax, -ax.y)); const dl = len(d);
          let Ftire = v3(), pen = 0, Q = C;
          if (dl > 0.25) {
            d = mul(d, 1 / dl);
            const rt = M.tyreW / 2 * 0.9, Rc = M.Rt - rt;
            Q = add(C, mul(d, Rc));
            const gh = gr.h(Q.x, Q.z);
            pen = rt - (Q.y - gh);
            if (pen > 0) {
              anyContact = true;
              const gg = gr.grad(Q.x, Q.z); const n = norm(v3(-gg[0], 1, -gg[1]));
              const cp = add(Q, mul(n, -rt));      // contact patch
              const rB = sub(irot(q, sub(cp, this.pos)), v3(0, 0, 0));
              const vp = add(this.vel, rot(q, cross(this.w, rB)));
              const vn = dot(vp, n);
              const kEff = 1 / (1 / p.tireK + 1 / gr.sf.kg), cEff = p.tireC + gr.sf.cg;
              let Fn = kEff * pen - cEff * vn; if (Fn < 0) Fn = 0;
              const hd = rot(q, wl.front ? v3(Math.cos(wl.steer), 0, -Math.sin(wl.steer)) : fwdB);
              let hdg = sub(hd, mul(n, dot(hd, n))); hdg = norm(hdg);
              const lat = cross(n, hdg);
              const vt = sub(vp, mul(n, vn));
              const vl = dot(vt, hdg), vlat = dot(vt, lat);
              const mu = gr.sf.mu;
              const slip = Math.atan2(vlat, Math.abs(vl) + 0.08);
              const Fy = -mu * Fn * Math.tanh(slip / 0.12);
              let Fx = -gr.sf.rr * Fn * Math.tanh(vl * 25);
              const omega = vl / M.Rt; wl.spinRate = omega;
              if (wl.drive && p.drive) {   // N20 300 rpm: stall torque ≈ 0.05 N·m, no-load 31.4 rad/s (one motor per rear wheel)
                const Ts = 0.05, w0 = 31.4;
                const thr = clamp(this.input.throttle, -1, 1);
                const T = Ts * (thr - omega / w0);
                Fx += clamp(T / M.Rt, -mu * Fn, mu * Fn);
              }
              const lim = mu * Fn; const Fh = Math.hypot(Fx, Fy); const sc = Fh > lim ? lim / Fh : 1;
              Ftire = add(mul(n, Fn), add(mul(hdg, Fx * sc), mul(lat, Fy * sc)));
              wl.Fn = Fn; contactSum += Fn;
            } else wl.Fn = 0;
          } else wl.Fn = 0;
          wl.defl = Math.max(0, pen);
          // suspension: tyre force along the suspension axis drives the unsprung mass; the spring pushes the body
          const ftAxis = dot(Ftire, upW);
          const ks = M.susp.k, cs = M.susp.c;
          let Fs = ks * wl.s + cs * wl.sd;
          if (wl.s > M.susp.travel) Fs += 30000 * (wl.s - M.susp.travel) + 80 * wl.sd;
          const sdd = (ftAxis - Fs - M.mu_w * G * upW.y) / M.mu_w;
          wl.sd += sdd * dt; wl.s += wl.sd * dt;
          if (wl.s < 0) { wl.s = 0; if (wl.sd < 0) wl.sd = 0; }
          // body: spring force at the mount, plus the in-plane tyre forces through the hub
          const mountWv = rot(q, wl.mount);
          F = add(F, mul(upW, Fs)); Tb = add(Tb, cross(hubB, v3(0, Fs, 0)));
          const Fplane = sub(Ftire, mul(upW, ftAxis));
          F = add(F, Fplane); Tb = add(Tb, cross(irot(q, sub(Q, this.pos)), irot(q, Fplane)));
          F = add(F, mul(upW, -M.mu_w * 0)); // unsprung weight handled in sdd
          wl.spin += wl.spinRate * dt;
        }
        // hull contacts (body, roof, nose…)
        const hullF = [];
        const farUp = this.pos.y - gr.h(this.pos.x, this.pos.z) > M.L * 0.6;   // body can't touch the ground: skip the hull checks
        for (let i = 0; !farUp && i < this.hull.length; i++) {
          const c = this.hull[i];
          const pw = add(this.pos, rot(q, c.r));
          const gh = gr.h(pw.x, pw.z), d = gh - pw.y + 0.003;
          if (d <= 0) continue;
          anyContact = true;
          const vp = add(this.vel, rot(q, cross(this.w, c.r)));
          const kg = 1 / (1 / c.k + 1 / gr.sf.kg);
          let Fn = kg * d - c.c * vp.y; if (Fn < 0) Fn = 0;
          contactSum += Fn;
          const vt = v3(vp.x, 0, vp.z), vl = len(vt);
          const Ft = vl > 1e-9 ? mul(vt, -Math.min(c.mu * Fn, vl * 300) / vl) : v3();
          const Fc = v3(Ft.x, Fn, Ft.z);
          F = add(F, Fc); Tb = add(Tb, cross(c.r, irot(q, Fc)));
          if (hullF) hullF.push([i, irot(q, Fc)]);
        }
        // aerodynamics: drag on the silhouette that is actually solid
        const solid = p.body === 'foamcf' ? 0.85 : 0.45;
        const vRel = sub(this.vel, v3(-p.wind, 0, 0)), vb = irot(q, vRel);
        const Ax = M.W * M.H * 0.75 * solid, Ay = M.L * M.W * 0.8 * solid, Az = M.L * M.H * 0.65 * solid, kd = 0.5 * p.rho * p.Cd;
        F = add(F, rot(q, v3(-kd * Ax * vb.x * Math.abs(vb.x), -kd * Ay * vb.y * Math.abs(vb.y), -kd * Az * vb.z * Math.abs(vb.z))));
        const cr = 0.5 * p.rho * p.Cd * solid;
        Tb = add(Tb, v3(-cr * M.L * Math.pow(M.W / 2, 4) / 2 * this.w.x * Math.abs(this.w.x), -cr * M.H * Math.pow(M.L / 2, 4) / 2 * this.w.y * Math.abs(this.w.y), -cr * M.W * Math.pow(M.L / 2, 4) / 2 * this.w.z * Math.abs(this.w.z)));
        // ---- integrate ----
        const acc = mul(F, 1 / this.m);
        this.vel = add(this.vel, mul(acc, dt)); this.pos = add(this.pos, mul(this.vel, dt));
        const I = this.I, w = this.w;
        const wdot = v3((Tb.x - (w.y * I.z * w.z - w.z * I.y * w.y)) / I.x, (Tb.y - (w.z * I.x * w.x - w.x * I.z * w.z)) / I.y, (Tb.z - (w.x * I.y * w.y - w.y * I.x * w.x)) / I.z);
        this.w = add(w, mul(wdot, dt));
        this.q = qnorm(qmul(this.q, { w: 1, x: this.w.x * dt / 2, y: this.w.y * dt / 2, z: this.w.z * dt / 2 }));
        this.lastAcc = acc; this.lastWdot = wdot; this.lastHull = hullF;
        const sfW = add(acc, v3(0, G, 0)), sfB = irot(this.q, sfW), gl = len(sfW) / G;
        if (this.airborne && anyContact) this.peakImpact = Math.max(this.peakImpact, gl);
        if (this.launched) this.peakG = Math.max(this.peakG, gl);
        if (this.launched && !this.airborne && this.snatched && !anyContact && !this.footDown) { this.airborne = true; this.liftAt = this.t; this.events.push({ t: this.t, e: 'liftoff' }); }
        if (this.airborne && anyContact && this.landedAt < 0 && this.t - this.liftAt > 0.1) { this.landedAt = this.t; this.events.push({ t: this.t, e: 'touchdown' }); this.vTouch = this.vel.y; }
        const hgt = this.rideHeight() - (M.clr + M.plateT + M.cm.y);
        if (this.launched) this.maxH = Math.max(this.maxH, hgt);
        if (this.landedAt > 0 && this.t - this.landedAt > 0.08) { const upy = rot(this.q, v3(0, 1, 0)).y; this.maxTiltAfter = Math.max(this.maxTiltAfter, Math.acos(clamp(upy, -1, 1)) * 180 / Math.PI); }
        // ---- controller @1 kHz ----
        if (this.t >= this.nextCtrl) {
          this.nextCtrl += 0.001;
          if (this.launched) {
            const sens = { gx: this.w.x + this.gauss() * p.gyroNoise, gz: this.w.z + this.gauss() * p.gyroNoise,
              az: sfB.y + this.gauss() * p.accNoise, amag: len(sfB) + Math.abs(this.gauss() * p.accNoise), psi: (Pt - PA) / PSI + this.gauss() * p.psiNoise };
            const o = this.ctrl.step(sens);
            if (this.logCtrl) this.logCtrl.push([sens.gx, sens.gz, sens.az, sens.amag, sens.psi, ...['K', ...Object.keys(this.model.jets)].map(k => o[k] ? 1 : 0), this.ctrl.phase]);
            for (const id in this.valves) { const want = o[id] ? 1 : 0; if (want !== this.valves[id].cmd) { this.valves[id].cmd = want; this.valves[id].cmdT = this.t; } }
          }
        }
        // ---- record @500 Hz ----
        if (this.t >= this.nextRec) {
          this.nextRec += 0.002;
          this.record(Pt, Pc, hgt, gl, contactSum);
        }
        this.t += dt;
      }
    }
    record(Pt, Pc, hgt, gl, contactSum) {
      const q = this.q;
      const sinr = 2 * (q.w * q.x + q.y * q.z), cosr = 1 - 2 * (q.x * q.x + q.z * q.z);
      const sinp = clamp(2 * (q.w * q.z - q.x * q.y), -1, 1);
      const f = { t: this.t, x: this.pos.x, y: this.pos.y, z: this.pos.z, q: { w: q.w, x: q.x, y: q.y, z: q.z },
        roll: Math.atan2(sinr, cosr), pitch: Math.asin(sinp), wx: this.w.x, wy: this.w.y, wz: this.w.z,
        vx: this.vel.x, vy: this.vel.y, vz: this.vel.z, s: this.s, ptank: (Pt - PA) / PSI, ttank: this.tank.T - 273.15, pc: (Pc - PA) / PSI,
        h: hgt, g: gl, phase: this.ctrl.phase, cf: contactSum,
        acc: this.lastAcc, wdot: this.lastWdot,
        v: {}, wh: {} };
      for (const id in this.valves) { const v = this.valves[id]; f.v[id] = { cmd: v.cmd, open: v.open, P: (v.P - PA) / PSI, F: v.F || 0, md: v.md || 0, ve: v.ve || 0 }; }
      for (const id in this.W) { const w = this.W[id]; f.wh[id] = { s: w.s, spin: w.spin, steer: w.steer, defl: w.defl, Fn: w.Fn }; }
      if (this.lastHull) f.hullF = this.lastHull;
      this.rec.push(f);
      if (this.rec.length > 12000) this.rec.splice(0, 2000);
    }
    result() {
      const r = this.rec, last = r[r.length - 1];
      const up = rot(last.q, v3(0, 1, 0));
      let rollTot = 0, pitchTot = 0;
      for (let i = 1; i < r.length; i++) if (r[i].t >= (this.tLaunch || 0)) { const d = r[i].t - r[i - 1].t; rollTot += r[i].wx * d; pitchTot += r[i].wz * d; }
      const c = this.ctrl;
      return { onWheels: up.y > 0.85 && this.W.FL.Fn + this.W.FR.Fn + this.W.RL.Fn + this.W.RR.Fn > 0.5 * this.m * G * 0.5,
        tilt: Math.acos(clamp(up.y, -1, 1)) * 180 / Math.PI, airtime: this.liftAt > 0 && this.landedAt > 0 ? this.landedAt - this.liftAt : 0,
        apex: this.maxH, rollDeg: rollTot * 180 / Math.PI, pitchDeg: pitchTot * 180 / Math.PI, landingG: this.peakImpact,
        vTouch: this.vTouch || 0, phase: c.phase, why: c.why, aborted: c.why !== '', forced: !!this.p.force, wTarget: c.wT, alphaMeas: c.alphaMeas,
        psiEnd: last.ptank, usedAirPct: (1 - this.tank.m / this.tank.m0) * 100, prior: c.prior, burned: c.burning, tiltAfter: this.maxTiltAfter || 0, gxLift: c.gxLift, gzLift: c.gzLift };
    }
  }

  // headless: settle, launch, run until landed + settle
  function runTrick(pIn, opts = {}) {
    const sim = new Sim(pIn);
    if (opts.logCtrl) sim.logCtrl = [];
    if (opts.approach) sim.vel = v3(opts.approach, 0, 0);
    sim.input.throttle = opts.throttle || 0;
    sim.step(2500);                              // 0.25 s settle
    sim.trigger();
    const trick = TRICKS[sim.p.trick];
    const tEnd = sim.t + (trick.kind === 'ground' ? 3.2 : 2.6);
    while (sim.t < tEnd) {
      sim.step(100);
      if (sim.landedAt > 0 && sim.t - sim.landedAt > 0.9) break;
      if (trick.kind === 'ground' && sim.ctrl.phase === 'DONE' && sim.t - sim.tLaunch > 2.6) break;
    }
    return { sim, result: sim.result(), rec: sim.rec, model: sim.model };
  }

  // ---------- truss stress (direct stiffness, 3-2-1 restrained, inertia-relief loads) ----------
  function makeStress(model) {
    const N = model.nodes.length, n = 3 * N;
    const K = new Float64Array(n * n);
    for (const m of model.members) {
      const kax = m.E * m.A / m.L, e = [m.e.x, m.e.y, m.e.z];
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        const kv = kax * e[a] * e[b];
        const ia = 3 * m.a + a, ib = 3 * m.b + a, ja = 3 * m.a + b, jb = 3 * m.b + b;
        K[ia * n + ja] += kv; K[ib * n + jb] += kv; K[ia * n + jb] -= kv; K[ib * n + ja] -= kv;
      }
    }
    // restraints: node (0,0) xyz, node (0,8) yz, node (nS,0) y
    const nS = model.nS, np = model.np;
    const fixed = [3 * 0, 3 * 0 + 1, 3 * 0 + 2, 3 * 8 + 1, 3 * 8 + 2, 3 * (nS * np) + 1];
    for (const d of fixed) { for (let j = 0; j < n; j++) { K[d * n + j] = 0; K[j * n + d] = 0; } K[d * n + d] = 1; }
    // tiny regularisation so nearly-mechanism nodes don't blow up
    for (let i = 0; i < n; i++) K[i * n + i] += 1e-3 * (K[i * n + i] || 1);
    // Cholesky-like LU (symmetric positive) — in place LDLᵀ via plain Gaussian elimination
    const LU = K; const piv = new Int32Array(n);
    for (let k = 0; k < n; k++) {
      let p = k, mx = Math.abs(LU[k * n + k]);
      for (let i = k + 1; i < n; i++) { const v = Math.abs(LU[i * n + k]); if (v > mx) { mx = v; p = i; } }
      piv[k] = p;
      if (p !== k) for (let j = 0; j < n; j++) { const t = LU[k * n + j]; LU[k * n + j] = LU[p * n + j]; LU[p * n + j] = t; }
      const d = LU[k * n + k] || 1e-12;
      for (let i = k + 1; i < n; i++) {
        const f = (LU[i * n + k] /= d);
        if (f === 0) continue;
        for (let j = k + 1; j < n; j++) LU[i * n + j] -= f * LU[k * n + j];
      }
    }
    function solve(bIn) {
      const b = Float64Array.from(bIn);
      for (const d of fixed) b[d] = 0;
      for (let k = 0; k < n; k++) { const p = piv[k]; if (p !== k) { const t = b[k]; b[k] = b[p]; b[p] = t; } }
      for (let i = 0; i < n; i++) { let s = b[i]; for (let j = 0; j < i; j++) s -= LU[i * n + j] * b[j]; b[i] = s; }
      for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= LU[i * n + j] * b[j]; b[i] = s / LU[i * n + i]; }
      return b;
    }
    // lumped masses: frame self-weight to its nodes; components to the 4 floor nodes of their bay
    const nodeMass = new Float64Array(N);
    for (const m of model.members) { const mm = m.A * m.L * (m.kind === 'floor' ? 1270 * 0 : model.body.rho); nodeMass[m.a] += mm / 2; nodeMass[m.b] += mm / 2; }
    const xs = model.xs;
    const bayOf = x => { let i = 0; while (i < nS - 1 && xs[i + 1] < x) i++; const t = clamp((x - xs[i]) / (xs[i + 1] - xs[i]), 0, 1); return [i, t]; };
    const compLoads = [];
    for (const c of model.comps) {
      if (c.cat === 'frame' || c.key === 'skin') { if (c.key === 'skin') { const per = c.m / N; for (let i = 0; i < N; i++) nodeMass[i] += per; } continue; }
      const [i, t] = bayOf(c.pos.x), zt = clamp((c.pos.z - model.nodes[i * np].p.z) / (model.nodes[i * np + 8].p.z - model.nodes[i * np].p.z), 0, 1);
      compLoads.push({ m: c.m, pos: c.pos, nodes: [[i * np, (1 - t) * (1 - zt)], [i * np + 8, (1 - t) * zt], [(i + 1) * np, t * (1 - zt)], [(i + 1) * np + 8, t * zt]] });
    }
    const mountNodes = {}; for (const id in model.wheels) { const w = model.wheels[id]; const [i, t] = bayOf(w.mount.x); const j = w.left ? 0 : 8; mountNodes[id] = [[i * np + j, 1 - t], [(i + 1) * np + j, t]]; }
    const [ki, kt] = bayOf(model.kickX); const kickNodes = [[ki * np, (1 - kt) / 2], [ki * np + 8, (1 - kt) / 2], [(ki + 1) * np, kt / 2], [(ki + 1) * np + 8, kt / 2]];
    const jetNodes = {}; for (const id in model.jets) { const jj = model.jets[id]; const [i, t] = bayOf(jj.x); const j = jj.z < 0 ? 0 : jj.z > 0 ? 8 : -1; jetNodes[id] = j < 0 ? [[i * np, (1 - t) / 2], [i * np + 8, (1 - t) / 2], [(i + 1) * np, t / 2], [(i + 1) * np + 8, t / 2]] : [[i * np + j, 1 - t], [(i + 1) * np + j, t]]; }
    const hullNode = [];
    model.sections.forEach((sec, i) => sec.forEach((pt, j) => { if (j !== 0 && j !== 8) hullNode.push(i * np + j); }));
    // evaluate member utilisation for a recorded frame f
    function evaluate(f, sim) {
      const b = new Float64Array(n);
      const qf = f.q, qi = { w: qf.w, x: -qf.x, y: -qf.y, z: -qf.z };
      const aB = rot(qi, f.acc || v3()), gB = rot(qi, v3(0, -G, 0));
      const w = v3(f.wx, f.wy, f.wz), al = f.wdot || v3();
      const cm = model.cm;
      const inert = (m, pos) => { const r = sub(pos, cm); const ar = add(aB, add(cross(al, r), cross(w, cross(w, r)))); return mul(sub(gB, ar), m); };
      const addF = (list, Fv) => { for (const [ni, wgt] of list) { b[3 * ni] += Fv.x * wgt; b[3 * ni + 1] += Fv.y * wgt; b[3 * ni + 2] += Fv.z * wgt; } };
      for (let i = 0; i < N; i++) { const Fi = inert(nodeMass[i], model.nodes[i].p); b[3 * i] += Fi.x; b[3 * i + 1] += Fi.y; b[3 * i + 2] += Fi.z; }
      for (const cl of compLoads) addF(cl.nodes, inert(cl.m, cl.pos));
      // suspension spring forces (body frame up) at mounts
      for (const id in mountNodes) { const wh = f.wh[id]; if (!wh) continue; const ks = model.susp.k, Fs = ks * wh.s + (wh.s > model.susp.travel ? 30000 * (wh.s - model.susp.travel) : 0); addF(mountNodes[id], v3(0, Fs, 0)); }
      // kick force at the floor around the piston
      if (f.pc > 1 && f.s > 0 && f.s < model.cy.stroke) addF(kickNodes, v3(0, Math.max(0, (f.pc * PSI) * Math.PI * model.cy.bore ** 2 / 4 * 0.85), 0));
      for (const id in jetNodes) { const v = f.v[id]; if (v && v.F > 0) addF(jetNodes[id], v3(0, v.F, 0)); }
      if (f.hullF) for (const [hi, Fv] of f.hullF) { const ni = hullNode[hi]; if (ni !== undefined) { b[3 * ni] += Fv.x; b[3 * ni + 1] += Fv.y; b[3 * ni + 2] += Fv.z; } }
      const u = solve(b);
      const util = new Float32Array(model.members.length); let worst = 0, worstI = 0;
      model.members.forEach((m, k) => {
        const du = v3(u[3 * m.b] - u[3 * m.a], u[3 * m.b + 1] - u[3 * m.a + 1], u[3 * m.b + 2] - u[3 * m.a + 2]);
        const Nf = m.E * m.A / m.L * dot(m.e, du);        // + tension
        const sig = Nf / m.A;
        const Pcr = (m.kind === "floor" || m.foam) ? Infinity : Math.PI * Math.PI * m.E * m.I / (m.L * m.L);   // plate + glued panels do not buckle like free struts
        const uval = Nf >= 0 ? sig / m.sigT : Math.max(-sig / m.sigC, -Nf / Pcr);
        util[k] = uval; if (uval > worst) { worst = uval; worstI = k; }
      });
      return { util, worst, worstMember: model.members[worstI] };
    }
    return { evaluate };
  }

  const BUDGET = { battery: 'gnb450', drive: false, ownFilament: true, rodLayout: 'stringers', kickValve: 'ussolid3', suspension: 'flex', layout: '2side2', tank: '2L', psi: 120 };
  const api = { BUDGET, Sim, runTrick, buildModel, defaults, makeStress, makeController, PARTS, TANKS, KICK_VALVES, JET_VALVES, CYLINDERS, BODIES, SURFACES, SUSPENSIONS, LAYOUTS, TRICKS, PSI, v3, rot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RoadsterSim = api;
})(typeof window !== 'undefined' ? window : globalThis);
