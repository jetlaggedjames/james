import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const S = window.RoadsterSim;
const $ = id => document.getElementById(id);
const fmt = (x, d = 2) => (+x).toFixed(d);

// ---------------- parameters (tabbed) ----------------
const P = S.defaults();
P.suspK = S.SUSPENSIONS[P.suspension].k; P.suspC = S.SUSPENSIONS[P.suspension].c;
const opt = o => Object.entries(o).map(([k, v]) => [k, v.label || (S.PARTS[k] ? S.PARTS[k].name.split(',')[0] : k)]);
const schema = {
  Car: [
    { k: 'scale', l: 'Scale 1 :', min: 6, max: 10, step: 0.5, h: 'Smaller number = bigger car. 1:7 is the smallest that fits a 2 L bottle under the roof.' },
    { k: 'body', l: 'Body', sel: opt(S.BODIES) },
    { k: 'rod', l: 'Carbon rod Ø', min: 1.5, max: 3, step: 0.5, unit: 'mm', show: () => P.body === 'foamcf' },
    { k: 'strut', l: 'Printed strut size', min: 2, max: 4, step: 0.2, unit: 'mm', show: () => P.body !== 'foamcf' },
    { k: 'rodLayout', l: 'Carbon rods', sel: [['stringers', 'Lengthwise stringers only — foam panels brace (lighter, cheaper)'], ['full', 'Full X-truss of rods']], show: () => P.body === 'foamcf' },
    { k: 'stations', l: 'Body stations (ribs)', min: 6, max: 12, step: 1 },
    { k: 'battery', l: 'Battery', sel: [['lipo', 'OVONIC 3S 850 mAh ($26.72, 74 g)'], ['gnb450', 'GNB 3S 450 mAh ($9.99, 40 g)']] },
    { k: 'drive', l: 'Driving (2 motors + steering servo)', chk: true, h: 'Off = no motors: you set it down and launch. Saves about $25 and 50 g.' },
    { k: 'ownFilament', l: 'I already have PETG filament', chk: true },
    { k: 'ballast', l: 'Trim ballast', min: 0, max: 60, step: 2, unit: 'g' },
    { k: 'ballastX', l: 'Ballast position', min: -200, max: 200, step: 5, unit: 'mm' },
    { k: 'comErrX', l: 'Build error: CoM fore/aft', min: -6, max: 6, step: 0.5, unit: 'mm', h: 'How far your real centre of mass ends up from the kick foot.' },
    { k: 'comErrZ', l: 'Build error: CoM sideways', min: -6, max: 6, step: 0.5, unit: 'mm' },
  ],
  Air: [
    { k: 'tank', l: 'Air tank', sel: opt(S.TANKS) },
    { k: 'psi', l: 'Fill pressure', min: 60, max: 130, step: 5, unit: 'psi', h: 'Bike pump through a Schrader valve. A new 2 L PET bottle normally bursts above 150 psi; never fill a scratched or old bottle, and pressure-test behind a board first.' },
    { k: 'layout', l: 'Jet layout', sel: opt(S.LAYOUTS) },
    { k: 'jetValve', l: 'Jet valve', sel: Object.keys(S.JET_VALVES).map(k => [k, S.PARTS[k].name.split('—')[0].split(' 2-way')[0]]) },
    { k: 'nozzle', l: 'Nozzle bore', min: 2, max: 4.06, step: 0.02, unit: 'mm', h: '4.06 mm = a bare stub of 1/4" tube.' },
    { k: 'cant', l: 'Nozzle cant (outward)', min: 0, max: 20, step: 1, unit: '°' },
  ],
  Kick: [
    { k: 'kickMount', l: 'Cylinder mount', sel: [['lever', 'Lying flat + 1:1 bell-crank (fits)'], ['vertical', 'Vertical (needs a tall roof)']] },
    { k: 'cylinder', l: 'Cylinder', sel: [['cyl50', 'MAL32×50 (50 mm stroke)'], ['cyl25', 'MAL32×25 (25 mm stroke)']] },
    { k: 'kickValve', l: 'Kick valve', sel: [['v3v210', '3V210-08 (ElectricSolenoidValves)'], ['ussolid3', 'U.S. Solid 3-way (eBay)']] },
    { k: 'kickEff', l: 'Seal/linkage efficiency', min: 0.6, max: 1, step: 0.01 },
    { k: 'kickMs', l: 'Kick valve open time', min: 40, max: 160, step: 5, unit: 'ms' },
  ],
  Wheels: [
    { k: 'suspension', l: 'Suspension', sel: opt(S.SUSPENSIONS) },
    { k: 'suspK', l: 'Spring rate / wheel', min: 200, max: 3000, step: 50, unit: 'N/m' },
    { k: 'suspC', l: 'Damping / wheel', min: 2, max: 40, step: 1, unit: 'N·s/m' },
    { k: 'tireK', l: 'Tyre stiffness (air + foam insert)', min: 2000, max: 20000, step: 500, unit: 'N/m' },
    { k: 'tireC', l: 'Tyre damping', min: 5, max: 80, step: 1, unit: 'N·s/m' },
  ],
  Ground: [
    { k: 'surface', l: 'Surface', sel: opt(S.SURFACES) },
    { k: 'slope', l: 'Slope (uphill +)', min: -15, max: 15, step: 0.5, unit: '°' },
    { k: 'roughAmp', l: 'Roughness (bump height)', min: 0, max: 20, step: 0.5, unit: 'mm' },
    { k: 'wind', l: 'Head-wind', min: -6, max: 6, step: 0.5, unit: 'm/s' },
  ],
  Flight: [
    { k: 'trick', l: 'Trick', sel: Object.entries(S.TRICKS).map(([k, v]) => [k, v.label]) },
    { k: 'landingBurn', l: 'Landing deceleration burn', chk: true, h: 'Fires every jet that does not upset the attitude for the last part of the fall.' },
    { k: 'burnMs', l: 'Burn starts before touchdown', min: 60, max: 300, step: 10, unit: 'ms', show: () => P.landingBurn },
    { k: 'force', l: 'Continue anyway (no safety abort)', chk: true, h: 'Skips the "not enough air time" abort and the mid-air bail-out so you can watch what goes wrong.' },
    { k: 'alphaErr', l: 'Calibration error', min: 0.7, max: 1.3, step: 0.01, h: '1.00 = the CALROLL bench test matched reality.' },
    { k: 'gyroNoise', l: 'Gyro noise', min: 0, max: 0.2, step: 0.01, unit: 'rad/s' },
  ],
};
if (P.roughAmp == null) P.roughAmp = S.SURFACES[P.surface].rough;
let activeTab = 'Quick';
const PRESETS = [
  ['Cheapest that drives + rolls', Object.assign({}, S.BUDGET, { drive: true })],
  ['Cheapest, no driving', Object.assign({}, S.BUDGET)],
  ['Standard build', { battery: 'lipo', drive: true, ownFilament: false, rodLayout: 'stringers', kickValve: 'v3v210', layout: '2side2', tank: '2L', psi: 120, suspension: 'flex' }],
  ['4-corner jets (wheelie, corkscrew)', { battery: 'lipo', drive: true, ownFilament: false, rodLayout: 'stringers', kickValve: 'v3v210', layout: '4corner', tank: '2L', psi: 120, suspension: 'flex' }],
];
function buildControls() {
  const tabs = $('ptabs'); tabs.innerHTML = '';
  for (const t of ['Quick', ...Object.keys(schema), 'Sweep']) {
    const b = document.createElement('button'); b.textContent = t; b.className = t === activeTab ? 'on' : '';
    b.onclick = () => { activeTab = t; buildControls(); }; tabs.appendChild(b);
  }
  const box = $('pbody'); box.innerHTML = '';
  if (activeTab === 'Quick') {
    box.innerHTML = '<div class="hint" style="margin-bottom:8px">Pick a build, pick a trick, press <b>Space</b>. The other tabs are for fine-tuning.</div>';
    for (const [name, pr] of PRESETS) {
      const m = S.buildModel(Object.assign({}, P, pr)), on = Object.keys(pr).every(k => P[k] === pr[k]);
      const b = document.createElement('button'); b.className = 'b' + (on ? ' p' : ''); b.style.cssText = 'width:100%;margin-bottom:5px;text-align:left;display:flex;justify-content:space-between';
      b.innerHTML = `<span>${name}</span><span>$${m.cost.toFixed(0)}</span>`;
      b.onclick = () => { Object.assign(P, pr); P.suspK = S.SUSPENSIONS[P.suspension].k; P.suspC = S.SUSPENSIONS[P.suspension].c; if (pr.layout !== '4corner' && /flip|diag|wheelie|twowheel/.test(P.trick)) P.trick = 'roll-right'; buildControls(); reset(); };
      box.appendChild(b);
    }
    const quick = [schema.Flight[0], schema.Air.find(s => s.k === 'psi'), schema.Ground[0]];
    renderRows(quick, box); return;
  }
  if (activeTab === 'Car') { const b = document.createElement('div'); b.innerHTML = `<button class="b p" style="width:100%;margin-bottom:6px">Budget build (≈ $${S.buildModel(Object.assign({}, P, S.BUDGET)).cost.toFixed(0)})</button><div class="hint" style="margin-bottom:8px">Cheapest parts that still roll reliably: no driving, small battery, U.S. Solid kick valve, stringer-only rods, your own filament.</div>`;
    b.querySelector('button').onclick = () => { Object.assign(P, S.BUDGET); P.suspK = S.SUSPENSIONS[P.suspension].k; P.suspC = S.SUSPENSIONS[P.suspension].c; buildControls(); reset(); }; box.appendChild(b); }
  if (activeTab === 'Sweep') { box.innerHTML = `<div class="hint" style="margin-bottom:8px">Runs many jumps with random build errors (fill ±4 psi, calibration ±6 %, CoM ±2 mm, kick efficiency 78–90 %) to show how often the selected trick works.</div>
    <div class="row"><label>Launches <b id="nSweepV">40</b></label><input type="range" id="nSweep" min="10" max="150" step="10" value="40" oninput="nSweepV.textContent=this.value"></div>
    <button class="b p" id="sweepBtn">Run sweep</button><div id="sweepOut" style="margin-top:10px"></div>`; $('sweepBtn').onclick = sweep; return; }
  renderRows(schema[activeTab], box);
}
function renderRows(list, box) {
  for (const s of list) {
    if (s.show && !s.show()) continue;
    const d = document.createElement('div'); d.className = 'row';
    if (s.sel) {
      d.innerHTML = `<label>${s.l}</label><select>${s.sel.map(([v, t]) => `<option value="${v}" ${P[s.k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
      d.querySelector('select').onchange = e => { P[s.k] = e.target.value; if (s.k === 'suspension') { P.suspK = S.SUSPENSIONS[P.suspension].k; P.suspC = S.SUSPENSIONS[P.suspension].c; } if (s.k === 'surface') P.roughAmp = S.SURFACES[P.surface].rough; changed(s.k); buildControls(); };
    } else if (s.chk) {
      d.innerHTML = `<label class="chk" style="justify-content:flex-start"><input type="checkbox" ${P[s.k] ? 'checked' : ''}> ${s.l}</label>`;
      d.querySelector('input').onchange = e => { P[s.k] = e.target.checked; changed(s.k); buildControls(); };
    } else {
      d.innerHTML = `<label>${s.l} <b>${fmtV(s)}</b></label><input type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${P[s.k]}">`;
      const inp = d.querySelector('input'), b = d.querySelector('b');
      inp.oninput = () => { P[s.k] = +inp.value; b.textContent = fmtV(s); };
      inp.onchange = () => changed(s.k);
    }
    if (s.h) d.insertAdjacentHTML('beforeend', `<div class="hint">${s.h}</div>`);
    box.appendChild(d);
  }
}
const fmtV = s => (+P[s.k]).toFixed(s.step < 1 ? (s.step < 0.1 ? 2 : 1) : 0) + (s.unit ? ' ' + s.unit : '');
const liveKeys = new Set(['trick', 'landingBurn', 'burnMs', 'force', 'gyroNoise', 'alphaErr']);
function changed(k) {
  if (liveKeys.has(k) && sim && !sim.launched) { sim.p[k] = P[k]; sim.rearm(P.trick); refreshPanels(); return; }
  reset();
}

// ---------------- three.js scene ----------------
const view = $('view');
const renderer = new THREE.WebGLRenderer({ antialias: true });
let pixRatio = Math.min(devicePixelRatio, 1.5); renderer.setPixelRatio(pixRatio); renderer.shadowMap.enabled = true;
view.appendChild(renderer.domElement);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0xaec6dc, 6, 22);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;   // soft reflections on metal + glass
{ const skyG = new THREE.SphereGeometry(40, 32, 16), skyM = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 p; void main(){ p = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'varying vec3 p; void main(){ float h = clamp(p.y*1.6+0.15,0.,1.); vec3 c = mix(vec3(0.80,0.86,0.92), vec3(0.30,0.52,0.82), h); gl_FragColor = vec4(c,1.); }' });
  const sky = new THREE.Mesh(skyG, skyM); sky.name = 'sky'; scene.add(sky); window.__sky = sky; }
const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 60); camera.position.set(-0.9, 0.55, 1.1);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xdbe9ff, 0x3a3326, 0.7));
const sun = new THREE.DirectionalLight(0xfff3e0, 2.4); sun.shadow.radius = 4; sun.shadow.bias = -0.0004; sun.position.set(2, 4, 1.5); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 0.1, far: 10 });
scene.add(sun); scene.add(sun.target);
let groundMesh = null;
const SURF_COL = { asphalt: 0x2c2f33, concrete: 0x77797b, carpet: 0x5a3b48, grass: 0x2f5a2a, sand: 0xb59a6a };
function buildGround(sim) {
  if (groundMesh) { scene.remove(groundMesh); groundMesh.geometry.dispose(); }
  const g = new THREE.PlaneGeometry(16, 16, 180, 180); g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3), base = new THREE.Color(SURF_COL[P.surface]);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, sim.ground.h(x, z));
    const grid = (Math.abs(x * 4 - Math.round(x * 4)) < 0.012 || Math.abs(z * 4 - Math.round(z * 4)) < 0.012) ? 1.35 : 1;
    const n = 0.9 + 0.2 * Math.sin(x * 91 + z * 37) * Math.sin(z * 53);
    col[3 * i] = base.r * grid * n; col[3 * i + 1] = base.g * grid * n; col[3 * i + 2] = base.b * grid * n;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  groundMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  groundMesh.receiveShadow = true; scene.add(groundMesh);
}

// ---------------- car model ----------------
let car = null, inner = null, frameMesh = null, skinMesh = null, wheelObjs = {}, valveObjs = {}, tubeObjs = [], footObj = null, memberColors = null;
const matCF = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.35, metalness: 0.4 });
const matPETG = new THREE.MeshStandardMaterial({ color: 0xd9572b, roughness: 0.55 });
const matPLA = new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.6 });
const disposeTree = o => o.traverse(c => { if (c.geometry) c.geometry.dispose(); });
const V = v => new THREE.Vector3(v.x, v.y, v.z);
function bottleGeo(D, L) {
  const R = D / 2, pts = [];
  pts.push(new THREE.Vector2(0.001, 0));
  for (let i = 0; i <= 5; i++) { const a = i / 5; pts.push(new THREE.Vector2(R * (0.55 + 0.45 * Math.sin(a * Math.PI / 2)) * (i % 2 ? 0.96 : 1), 0.012 * a)); } // petaloid base
  pts.push(new THREE.Vector2(R, L * 0.55));
  for (let i = 1; i <= 8; i++) { const a = i / 8; pts.push(new THREE.Vector2(R * (1 - 0.72 * Math.sin(a * Math.PI / 2)), L * 0.55 + a * L * 0.33)); }
  pts.push(new THREE.Vector2(0.0125, L * 0.92), new THREE.Vector2(0.0145, L * 0.93), new THREE.Vector2(0.0145, L), new THREE.Vector2(0.001, L));
  const g = new THREE.LatheGeometry(pts, 32); g.rotateZ(-Math.PI / 2); g.translate(-L / 2, 0, 0); return g;
}
function addBox(parent, size, pos, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), mat); m.position.copy(pos); m.castShadow = true; parent.add(m); return m; }
function buildCar(sim) {
  lastShowS = null;
  if (car) { scene.remove(car); disposeTree(car); }
  const M = sim.model; car = new THREE.Group(); inner = new THREE.Group(); inner.position.set(-M.cm.x, -M.cm.y, -M.cm.z); car.add(inner);
  // frame members as instanced cylinders (coloured by material or by stress)
  const mats = M.members; const rad = (M.body.round ? M.p.rod : M.p.strut) / 2000 * 1.6;
  const cylG = new THREE.CylinderGeometry(1, 1, 1, 6); cylG.translate(0, 0.5, 0);
  frameMesh = new THREE.InstancedMesh(cylG, new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.2 }), mats.length);
  const up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), qq = new THREE.Quaternion();
  const baseCol = new THREE.Color(P.body === 'foamcf' ? 0x2a2d31 : P.body === 'petg' ? 0xd9572b : 0xe9e4d8);
  mats.forEach((m, i) => {
    const a = V(M.nodes[m.a].p), b = V(M.nodes[m.b].p), d = b.clone().sub(a), r = m.kind === 'floor' ? rad * 0.6 : rad;
    qq.setFromUnitVectors(up, d.clone().normalize()); m4.compose(a, qq, new THREE.Vector3(r, d.length(), r)); frameMesh.setMatrixAt(i, m4);
    frameMesh.setColorAt(i, m.kind === 'floor' ? new THREE.Color(0x8a4a2a) : baseCol);
  });
  frameMesh.castShadow = true; inner.add(frameMesh);
  // foam skin (translucent panels) — only on the foam/CF body
  if (P.body === 'foamcf') {
    const pos = [], col = [], secs = M.sections, paint = [0.62, 0.05, 0.06], glass = [0.25, 0.42, 0.55], dark = [0.05, 0.05, 0.06];
    for (let i = 0; i < secs.length - 1; i++) for (let j = 0; j < 8; j++) {
      const a = secs[i][j], b = secs[i][j + 1], c = secs[i + 1][j + 1], d = secs[i + 1][j];
      const xm = (a.x + c.x) / 2, sx = xm / M.L + 0.5, cabin = sx > 0.24 && sx < 0.72;
      const cc = j === 0 || j === 7 ? dark : (cabin && (j === 2 || j === 5)) || (cabin && sx > 0.6 && (j === 3 || j === 4)) ? glass : paint;
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
      for (let k = 0; k < 6; k++) col.push(...cc);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    skinMesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.35, transparent: true, opacity: $('vSolid') && $('vSolid').checked ? 0.97 : 0.42, side: THREE.DoubleSide, depthWrite: !!($('vSolid') && $('vSolid').checked) }));
    skinMesh.castShadow = true;
    inner.add(skinMesh);
  } else skinMesh = null;
  // chassis plate
  { const sh = new THREE.Shape(), o = M.plateOutline;   // chassis plate follows the floor: notched inboard of every tyre
    sh.moveTo(o[0][0], -o[0][1]); for (const [x, z] of o) sh.lineTo(x, z); for (let i = o.length - 1; i >= 0; i--) sh.lineTo(o[i][0], -o[i][1]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: M.plateT, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0008, bevelSegments: 1 }); g.rotateX(Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x9c5a33, roughness: 0.6 })); m.castShadow = true; m.receiveShadow = true; inner.add(m); }
  // internals
  valveObjs = {};
  for (const c of M.comps) {
    const p = V(c.pos);
    if (c.cat === 'tank') { const m = new THREE.Mesh(bottleGeo(c.D, c.size.x), new THREE.MeshPhysicalMaterial({ color: 0x9fd8ff, roughness: 0.08, transmission: 0.6, transparent: true, opacity: 0.55, thickness: 0.002 })); m.position.copy(p); m.castShadow = true; inner.add(m); c.obj = m; }
    else if (c.cat === 'cyl') {
      const g = new THREE.Group(); g.position.copy(p);
      const L = c.horiz ? c.size.x : c.size.y, body = new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0175, L * 0.8, 24), new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.8, roughness: 0.3 }));
      g.add(body);
      for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.BoxGeometry(0.038, L * 0.08, 0.038), new THREE.MeshStandardMaterial({ color: 0x55595f, metalness: 0.6, roughness: 0.4 })); cap.position.y = s * L * 0.42; g.add(cap); }
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L * 0.4, 12), new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 1, roughness: 0.15 })); rod.position.y = -L * 0.6; g.add(rod); g.userData.rod = rod; g.userData.L = L;
      if (c.horiz) g.rotation.z = -Math.PI / 2;   // rod points backwards toward the crank
      inner.add(g); c.obj = g; footObj = g;
    } else if (c.cat === 'valve') {
      const g = new THREE.Group(); g.position.copy(p);
      addBox(g, new THREE.Vector3(c.size.x, c.size.y * 0.42, c.size.z), new THREE.Vector3(0, -c.size.y * 0.29, 0), new THREE.MeshStandardMaterial({ color: 0xb08d57, metalness: 0.85, roughness: 0.35 }));
      const coilMat = new THREE.MeshStandardMaterial({ color: 0x1d2228, emissive: 0x000000, roughness: 0.5 });
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(c.size.x, c.size.z) * 0.45, Math.min(c.size.x, c.size.z) * 0.45, c.size.y * 0.5, 20), coilMat); coil.position.y = c.size.y * 0.2; coil.castShadow = true; g.add(coil);
      const led = new THREE.PointLight(0x4ea1ff, 0, 0.12); led.position.y = c.size.y * 0.5; g.add(led);
      inner.add(g); valveObjs[c.valve] = { coilMat, led, g };
    } else if (c.cat === 'batt') { addBox(inner, c.size, p, new THREE.MeshStandardMaterial({ color: 0x2b5fb8, roughness: 0.4 })); }
    else if (c.cat === 'elec') { addBox(inner, c.size, p, new THREE.MeshStandardMaterial({ color: c.key === 'psens' ? 0xb9bec4 : 0x1e7a45, roughness: 0.5, metalness: c.key === 'psens' ? 0.8 : 0 })); }
    else if (c.cat === 'drive') { addBox(inner, c.size, p, new THREE.MeshStandardMaterial({ color: 0x606870, metalness: 0.6, roughness: 0.4 })); }
    else if (c.key === 'crank') { const m = addBox(inner, c.size, p, matPETG); c.obj = m; }
  }
  // kick foot pad
  const foot = addBox(inner, new THREE.Vector3(0.03, 0.006, 0.03), new THREE.Vector3(M.kickX, -M.plateT - 0.003, 0), new THREE.MeshStandardMaterial({ color: 0x444444 }));
  sim.footVis = foot;
  // tubing coloured by pressure
  tubeObjs = [];
  for (const t of M.tubes) {
    const curve = new THREE.CatmullRomCurve3(t.pts.map(V), false, 'centripetal', 0.2);
    const mat = new THREE.MeshStandardMaterial({ color: 0x4ea1ff, roughness: 0.5, transparent: true, opacity: 0.9 });
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(8, t.pts.length * 8), 0.00318, 8, false), mat); inner.add(m);
    tubeObjs.push({ t, mat });
  }
  // wheels: rubber tyre (torus-ish lathe) + rim
  wheelObjs = {};
  for (const id in M.wheels) {
    const w = M.wheels[id], hub = new THREE.Group(), steer = new THREE.Group(), spin = new THREE.Group(), squash = new THREE.Group();
    hub.add(steer); steer.add(squash); squash.add(spin);
    const R = M.Rt, Wd = M.tyreW, pts = [];
    for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; pts.push(new THREE.Vector2(R - Wd * 0.3 + Math.cos(a) * Wd * 0.3, Math.sin(a) * Wd / 2)); }
    const tg = new THREE.LatheGeometry(pts, 40); tg.rotateX(Math.PI / 2);
    const tyre = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.95 })); tyre.castShadow = true; spin.add(tyre);
    for (let k = 0; k < 18; k++) { const lug = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.003, Wd * 0.9), tyre.material); const a = k / 18 * Math.PI * 2; lug.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); lug.rotation.z = a; spin.add(lug); }
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.6, R * 0.6, Wd * 0.85, 6), new THREE.MeshStandardMaterial({ color: 0x9aa2ab, metalness: 0.9, roughness: 0.25 })); rim.rotation.x = Math.PI / 2; spin.add(rim);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, Math.abs(w.mount.z) * 0.5), new THREE.MeshStandardMaterial({ color: P.suspension === 'oil' ? 0xb02a2a : 0x2a8c8c })); arm.position.z = -Math.sign(w.mount.z) * Math.abs(w.mount.z) * 0.25; hub.add(arm);
    inner.add(hub); wheelObjs[id] = { hub, steer, spin, squash, mount: w.mount };
  }
  scene.add(car); memberColors = null; applyVis();
}
function applyVis() {
  if (!car) return;
  if (skinMesh) skinMesh.visible = $('vSkin').checked;
  inner.traverse(o => { if (o.isPointLight) o.visible = true; });
}
// stress colouring
const cGood = new THREE.Color(0x3fb950), cMid = new THREE.Color(0xffd166), cBad = new THREE.Color(0xf85149), tmpC = new THREE.Color();
function stressColor(u) { if (u < 0.5) return tmpC.copy(cGood).lerp(cMid, u / 0.5); return tmpC.copy(cMid).lerp(cBad, Math.min(1, (u - 0.5) / 0.5)); }

// ---------------- plumes (particles) ----------------
const NP = 2400; const pGeo = new THREE.BufferGeometry(); const pPos = new Float32Array(NP * 3), pCol = new Float32Array(NP * 3);
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
const pMat = new THREE.PointsMaterial({ size: 0.012, vertexColors: true, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
const plume = new THREE.Points(pGeo, pMat); plume.frustumCulled = false; scene.add(plume);
const parts = []; for (let i = 0; i < NP; i++) parts.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3() }); let pHead = 0;
function emit(pos, vel, n, spread) {
  for (let k = 0; k < n; k++) { const pa = parts[pHead]; pHead = (pHead + 1) % NP; pa.life = 0.22 + Math.random() * 0.1; pa.p.copy(pos); pa.v.copy(vel).addScaledVector(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), spread); pa.age = 0; }
}
function stepParticles(dt, ground) {
  for (let i = 0; i < NP; i++) {
    const pa = parts[i];
    if (pa.life <= 0) { pPos[3 * i + 1] = -99; continue; }
    pa.age += dt; pa.life -= dt;
    pa.v.multiplyScalar(Math.exp(-dt * 9));            // turbulent mixing slows the jet
    pa.p.addScaledVector(pa.v, dt);
    const gh = ground.h(pa.p.x, pa.p.z) + 0.002;
    if (pa.p.y < gh) {                                   // hits the ground → spreads out radially
      pa.p.y = gh; const vh = Math.hypot(pa.v.x, pa.v.z) + Math.abs(pa.v.y) * 0.7, a = Math.atan2(pa.v.z, pa.v.x) + (Math.random() - 0.5) * 2.5;
      pa.v.set(Math.cos(a) * vh, Math.abs(pa.v.y) * 0.08, Math.sin(a) * vh);
    }
    pPos[3 * i] = pa.p.x; pPos[3 * i + 1] = pa.p.y; pPos[3 * i + 2] = pa.p.z;
    const f = Math.max(0, pa.life / 0.3); pCol[3 * i] = 0.55 * f + 0.2; pCol[3 * i + 1] = 0.75 * f + 0.2; pCol[3 * i + 2] = 1.0 * f + 0.2;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

// ---------------- simulation driver ----------------
let sim = null, stress = null, simAcc = 0, lastStress = null, peakUtil = 0, peakUtilT = 0, keys = {}, followCam = true, lastResultShown = false;
function reset(autoTrigger) {
  sim = new S.Sim(Object.assign({}, P));
  stress = S.makeStress(sim.model);
  buildGround(sim); buildCar(sim);
  simAcc = 0; peakUtil = 0; lastResultShown = false; $('banner').style.display = 'none';
  sim.step(1500);                                 // let it settle on its tyres
  if (autoTrigger) sim.trigger();
  refreshPanels(); renderResult(null);
}
function trigger() {
  if (!sim) return;
  if (sim.launched) { if (sim.ctrl.phase === 'LANDED' || sim.ctrl.phase === 'DONE' || sim.ctrl.phase === 'ABORT') { sim.rearm(P.trick); } else return; }
  peakUtil = 0; lastResultShown = false; $('banner').style.display = 'none';
  sim.p.force = P.force; sim.trigger();
}
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); trigger(); }
  if (e.code === 'KeyR') reset();
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
for (const [id, k] of [['bW', 'KeyW'], ['bS', 'KeyS'], ['bA', 'KeyA'], ['bD', 'KeyD']]) {
  const b = $(id);
  b.onpointerdown = () => keys[k] = true; b.onpointerup = b.onpointerleave = () => keys[k] = false;
}
$('bGo').onclick = trigger; $('bReset').onclick = () => reset(); $('bRun').onclick = () => reset(true);
$('bForce').onclick = () => { P.force = true; buildControls(); reset(true); };
$('vSkin').onchange = applyVis;
$('vDetails').onchange = e => { document.body.classList.toggle('details', e.target.checked); $('charts').style.display = e.target.checked ? '' : 'none'; resize(); };
$('vStress').addEventListener('change', e => { $('stressKey').style.display = e.target.checked ? '' : 'none'; }); $('vSolid').onchange = () => buildCar(sim); $('vFollow').onchange = e => followCam = e.target.checked;

const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3();
function pose() {
  const f = sim.rec[sim.rec.length - 1]; if (!f) return;
  car.position.set(sim.pos.x, sim.pos.y, sim.pos.z); car.quaternion.set(sim.q.x, sim.q.y, sim.q.z, sim.q.w);
  for (const id in wheelObjs) {
    const w = wheelObjs[id], st = sim.W[id];
    w.hub.position.set(w.mount.x, w.mount.y + st.s, w.mount.z);
    w.steer.rotation.y = st.steer; w.spin.rotation.z = -st.spin;
    const sq = Math.max(0.85, 1 - st.defl / sim.model.Rt); w.squash.scale.set(1, sq, 1); w.squash.position.y = -(1 - sq) * sim.model.Rt * 0.5;
  }
  // valves glow when energised
  for (const id in valveObjs) { const on = sim.valves[id].cmd, o = valveObjs[id]; o.coilMat.emissive.setHex(on ? (id === 'K' ? 0xff7a1a : 0x2f8cff) : 0x000000); o.coilMat.emissiveIntensity = on ? 1.6 : 0; o.led.intensity = on ? 0.6 : 0; o.led.color.setHex(id === 'K' ? 0xff7a1a : 0x4ea1ff); }
  // kick rod + foot
  if (sim.footVis) sim.footVis.position.y = -sim.model.plateT - 0.003 - sim.s;
  if (footObj) footObj.userData.rod.position.y = -footObj.userData.L * 0.6 - sim.s * 0.9;
  // tubes by pressure
  const ptank = f.ptank;
  for (const o of tubeObjs) { const P_ = o.t.kind === 'up' ? ptank : (f.v[o.t.valve] ? f.v[o.t.valve].P : 0); const u = Math.max(0, Math.min(1, P_ / 130)); o.mat.color.setRGB(0.2 + 0.8 * u, 0.35 + 0.3 * (1 - u), 1 - 0.8 * u); }
}
function emitPlumes(dt) {
  const M = sim.model;
  for (const id in sim.jetR) {
    const v = sim.valves[id]; if (!(v.F > 0.05)) continue;
    const rb = sim.jetR[id], d = sim.jetDir[id];
    const pw = tmpV.set(rb.x, rb.y, rb.z).applyQuaternion(tmpQ.set(sim.q.x, sim.q.y, sim.q.z, sim.q.w)).add(new THREE.Vector3(sim.pos.x, sim.pos.y, sim.pos.z)).clone();
    const dir = new THREE.Vector3(-d.x, -d.y, -d.z).applyQuaternion(tmpQ);
    const speed = Math.min(v.ve, 320) * 0.012;                         // drawn at ~1 % of the real ~300 m/s exhaust speed so you can see it
    emit(pw, dir.multiplyScalar(speed).add(new THREE.Vector3(sim.vel.x, sim.vel.y, sim.vel.z)), Math.min(60, Math.ceil(v.md * 4e4 * dt * 60)), speed * 0.25);
  }
  // kick valve exhaust puff when it vents
  const k = sim.valves.K; if (!k.cmd && k.P > 20 && Math.random() < 0.5) { const pw = new THREE.Vector3(M.kickX - M.cm.x, 0.03 - M.cm.y, 0).applyQuaternion(tmpQ).add(new THREE.Vector3(sim.pos.x, sim.pos.y, sim.pos.z)); emit(pw, new THREE.Vector3(0, 1.2, 0), 1, 0.8); }
}

// ---------------- HUD, results, banner ----------------
function refreshPanels() {
  const M = sim.model, cm = M.cm;
  $('mass').innerHTML = `<table class="kv">
    <tr><td>Scale</td><td>1 : ${P.scale} &nbsp;(${fmt(M.L * 1000, 0)} × ${fmt(M.W * 1000, 0)} × ${fmt(M.H * 1000, 0)} mm)</td></tr>
    <tr><td>All-up mass</td><td>${fmt(M.mass * 1000, 0)} g</td></tr>
    <tr><td>CoM (from body centre)</td><td>${fmt(cm.x * 1000, 0)}, ${fmt(cm.y * 1000, 0)}, ${fmt(cm.z * 1000, 1)} mm</td></tr>
    <tr><td>Roll / pitch inertia</td><td>${fmt(M.I.x * 1e4, 1)} / ${fmt(M.I.z * 1e4, 1)} g·m²·10</td></tr>
    <tr><td>Body frame</td><td>${fmt(M.frameLen, 1)} m, ${fmt(M.frameMass * 1000, 0)} g${M.skinMass ? ' + ' + fmt(M.skinMass * 1000, 0) + ' g skin' : ''}</td></tr>
    <tr><td>Static sag</td><td>${fmt(M.sag * 1000, 1)} of ${fmt(M.susp.travel * 1000, 0)} mm</td></tr>
    <tr><td><b>Parts cost (this config)</b></td><td><b>$${fmt(M.cost, 2)}</b></td></tr></table>`;
  const warn = [...M.fit.map(f => '⛔ ' + f), ...M.warnings.map(w => '⚠️ ' + w)];
  $('fit').innerHTML = warn.length ? warn.map(w => `<div class="hint" style="color:var(--warn)">${w}</div>`).join('') : '<div class="hint" style="color:var(--ok)">✓ Every part fits inside the body; tyres clear the wheel wells at full bump.</div>';
}
function renderResult(r) {
  const el = $('verdict');
  if (!r) { el.className = 'verdict'; el.innerHTML = `Press <b>Space</b> for “${S.TRICKS[P.trick].label}”. <small>W A S D to drive · R to refill</small>`; return; }
  const tr = S.TRICKS[P.trick];
  let cls, txt;
  if (!r.onWheels) { cls = 'bad'; txt = r.tiltAfter > 60 && r.airtime > 0 ? `Tipped over after landing — try again or adjust a setting` : `Didn't land upright this time — try again or adjust a setting`; }
  else if (r.tiltAfter > 35) { cls = 'skip'; txt = `Landed, but nearly rolled over (tipped ${fmt(r.tiltAfter, 0)}° after touchdown)`; }
  else if (r.aborted && !r.forced) { cls = 'skip'; txt = 'Played it safe — skipped the trick and landed level'; }
  else { cls = 'ok'; txt = tr.kind === 'rot' ? `Landed the ${tr.label.toLowerCase()}` : 'Landed it'; }
  el.className = 'verdict ' + cls;
  el.innerHTML = `${txt}<small>${r.why ? 'Controller: ' + r.why + '. ' : ''}${r.forced ? 'Safety checks were OFF. ' : ''}${fmt(r.airtime, 2)} s in the air · ${fmt(r.apex * 100, 0)} cm high · ${fmt(r.usedAirPct, 0)} % of the air used${document.body.classList.contains('details') ? ` · rolled ${fmt(r.rollDeg, 0)}° · landing ${fmt(r.landingG, 0)} g · frame ${fmt(peakUtil * 100, 0)} % of strength` : ''}</small>`;
  if (r.aborted && !r.forced) { $('banner').style.display = 'flex'; $('bannerTxt').textContent = 'The car decided this one was too risky (' + r.why + ').'; }
}
let lastAirS = 0, lastAirT = -1;
function fuel(f) {
  if (sim.t - lastAirT > 0.1 || sim.t < lastAirT) { lastAirS = sim.airSeconds(); lastAirT = sim.t; }
  const frac = Math.max(0, Math.min(1, f.ptank / P.psi)), col = f.ptank > 90 ? '#3fb950' : f.ptank > 60 ? '#ffd166' : '#f85149';
  $('fuel').innerHTML = `<div style="display:flex;justify-content:space-between"><b>AIR</b><span>${fmt(f.ptank, 0)} / ${P.psi} psi</span></div><div class="bar" style="height:10px"><i style="width:${frac * 100}%;background:${col}"></i></div><div style="margin-top:3px">${fmt(lastAirS, 2)} s of jet firing left</div>`;
}
const mcv = () => $('map'), mctx = () => $('map').getContext('2d');
function drawMap(f) {
  const cv = mcv(), M = sim.model, dpr = devicePixelRatio, w = cv.width = cv.clientWidth * dpr, h = cv.height = cv.clientHeight * dpr, c = mctx();
  c.clearRect(0, 0, w, h);
  const s = Math.min((w - 20 * dpr) / M.L, (h - 20 * dpr) / M.W), X = x => w / 2 + x * s, Y = z => h / 2 + z * s;
  // body outline (top view) and plate
  c.strokeStyle = '#4a5666'; c.lineWidth = 1.2 * dpr; c.beginPath();
  for (let i = 0; i <= 40; i++) { const x = (-0.5 + i / 40) * M.L * 0.97; const y = M.profile(x).hwMax; i ? c.lineTo(X(x), Y(-y)) : c.moveTo(X(x), Y(-y)); }
  for (let i = 40; i >= 0; i--) { const x = (-0.5 + i / 40) * M.L * 0.97; c.lineTo(X(x), Y(M.profile(x).hwMax)); } c.closePath(); c.stroke();
  c.fillStyle = 'rgba(156,90,51,.35)'; c.beginPath(); M.plateOutline.forEach(([x, z], i) => i ? c.lineTo(X(x), Y(-z)) : c.moveTo(X(x), Y(-z))); for (let i = M.plateOutline.length - 1; i >= 0; i--) c.lineTo(X(M.plateOutline[i][0]), Y(M.plateOutline[i][1])); c.fill();
  // wheels
  c.fillStyle = '#111'; c.strokeStyle = '#666';
  for (const id in M.wheels) { const wm = M.wheels[id].mount, st = sim.W[id].steer; c.save(); c.translate(X(wm.x), Y(wm.z)); c.rotate(-st); c.fillRect(-M.Rt * s, -M.tyreW / 2 * s, 2 * M.Rt * s, M.tyreW * s); c.strokeRect(-M.Rt * s, -M.tyreW / 2 * s, 2 * M.Rt * s, M.tyreW * s); c.restore(); }
  // tubes by pressure / flow
  for (const t of M.tubes) { const v = f.v[t.valve], P_ = t.kind === 'up' ? f.ptank : (v ? v.P : 0), on = v && v.cmd, u = Math.max(0, Math.min(1, P_ / 130));
    c.strokeStyle = on ? '#9fd0ff' : `rgb(${50 + 150 * u},${90 + 40 * u},${200 - 100 * u})`; c.lineWidth = (on ? 3 : 1.6) * dpr; c.beginPath(); t.pts.forEach((p, i) => i ? c.lineTo(X(p.x), Y(p.z)) : c.moveTo(X(p.x), Y(p.z))); c.stroke(); }
  // components
  const frac = Math.max(0, Math.min(1, f.ptank / P.psi));
  for (const k of M.comps) {
    const x0 = X(k.pos.x - k.size.x / 2), z0 = Y(k.pos.z - k.size.z / 2), ww = k.size.x * s, hh = k.size.z * s;
    if (k.cat === 'tank') { c.strokeStyle = '#9fd8ff'; c.lineWidth = 1.5 * dpr; c.strokeRect(x0, z0, ww, hh); c.fillStyle = 'rgba(78,161,255,.55)'; c.fillRect(x0, z0, ww * frac, hh);
      c.fillStyle = '#e6edf3'; c.font = `${10 * dpr}px Inter`; c.fillText(fmt(f.ptank, 0) + ' psi', x0 + 4 * dpr, z0 + hh / 2 + 3 * dpr); }
    else if (k.cat === 'cyl') { const on = sim.valves.K.cmd || f.pc > 5; c.fillStyle = on ? '#ff7a1a' : '#8a9099'; c.fillRect(x0, z0, ww, hh); }
    else if (k.cat === 'valve') { const v = sim.valves[k.valve], on = v.cmd; c.fillStyle = on ? (k.valve === 'K' ? '#ff7a1a' : '#4ea1ff') : '#3a3f46'; c.fillRect(x0, z0, ww, hh); if (on) { c.strokeStyle = '#fff'; c.lineWidth = 1.5 * dpr; c.strokeRect(x0 - 1, z0 - 1, ww + 2, hh + 2); } c.fillStyle = '#e6edf3'; c.font = `${9 * dpr}px Inter`; c.fillText(k.valve, x0 + 2 * dpr, z0 + hh / 2 + 3 * dpr); }
    else if (k.cat === 'batt') { c.fillStyle = '#2b5fb8'; c.fillRect(x0, z0, ww, hh); }
    else if (k.cat === 'elec') { c.fillStyle = k.key === 'psens' ? '#b9bec4' : '#1e7a45'; c.fillRect(x0, z0, ww, hh); }
    else if (k.key === 'crank') { c.fillStyle = sim.s > 0.002 ? '#ff7a1a' : '#d9572b'; c.beginPath(); c.arc(X(k.pos.x), Y(k.pos.z), 5 * dpr, 0, 7); c.fill(); }
  }
  // nozzles with thrust
  for (const id in M.jets) { const j = M.jets[id], v = sim.valves[id]; c.beginPath(); c.arc(X(j.x), Y(j.z), (2 + Math.min(6, (v.F || 0) * 2)) * dpr, 0, 7); c.fillStyle = v.F > 0.05 ? 'rgba(160,210,255,.9)' : '#555'; c.fill(); }
  c.fillStyle = '#8b98a8'; c.font = `${10 * dpr}px Inter`; c.fillText('front →', w - 50 * dpr, 14 * dpr);
}
function hud() {
  const f = sim.rec[sim.rec.length - 1]; if (!f) return;
  fuel(f); drawMap(f);
  const v = Math.hypot(sim.vel.x, sim.vel.z);
  const jets = Object.keys(sim.valves).filter(k => sim.valves[k].cmd).join(' ') || '—';
  $('hud').innerHTML = `t ${fmt(sim.t, 2)} s · <b>${sim.ctrl.phase}</b><br>tank ${fmt(f.ptank, 0)} psi (${fmt(f.ttank, 0)} °C)<br>speed ${fmt(v, 2)} m/s · height ${fmt(Math.max(0, f.h) * 100, 1)} cm<br>roll ${fmt(f.roll * 57.3, 0)}° pitch ${fmt(f.pitch * 57.3, 0)}°<br>valves on: ${jets}<br>frame stress ${fmt((lastStress ? lastStress.worst : 0) * 100, 0)} % (peak ${fmt(peakUtil * 100, 0)} %)`;
}

// ---------------- charts ----------------
const cv = $('chart'), cx = cv.getContext('2d');
function drawChart() {
  const w = cv.width = cv.clientWidth * devicePixelRatio, h = cv.height = cv.clientHeight * devicePixelRatio; cx.clearRect(0, 0, w, h);
  if (!sim || sim.rec.length < 2) return;
  const r = sim.rec, tEnd = r[r.length - 1].t, t0 = Math.max(r[0].t, tEnd - 3), dpr = devicePixelRatio;
  const rows = [
    { name: 'height cm', f: x => x.h * 100, lo: 0, hi: 80, c: '#4ea1ff' },
    { name: 'roll° / pitch°', f: x => x.roll * 57.3, f2: x => x.pitch * 57.3, lo: -180, hi: 180, c: '#ffd166', c2: '#c792ea' },
    { name: 'tank psi / kick-cyl psi', f: x => x.ptank, f2: x => x.pc, lo: 0, hi: 130, c: '#3fb950', c2: '#ff7a1a' },
    { name: 'valves', valves: true },
  ];
  const rh = h / rows.length, X = t => 40 * dpr + (t - t0) / Math.max(0.001, tEnd - t0) * (w - 50 * dpr);
  cx.font = `${10 * dpr}px Inter`; cx.lineWidth = 1.4 * dpr;
  rows.forEach((row, i) => {
    const y0 = i * rh; cx.fillStyle = '#8b98a8'; cx.fillText(row.name, 4 * dpr, y0 + 12 * dpr);
    cx.strokeStyle = '#263140'; cx.beginPath(); cx.moveTo(0, y0 + rh); cx.lineTo(w, y0 + rh); cx.stroke();
    if (row.valves) {
      const ids = Object.keys(r[r.length - 1].v);
      ids.forEach((id, k) => { const yy = y0 + 16 * dpr + k * (rh - 20 * dpr) / ids.length, hh = (rh - 24 * dpr) / ids.length; cx.fillStyle = '#8b98a8'; cx.fillText(id, 22 * dpr, yy + hh); cx.fillStyle = id === 'K' ? '#ff7a1a' : '#4ea1ff';
        for (let j = 1; j < r.length; j++) if (r[j].t >= t0 && r[j].v[id] && r[j].v[id].open > 0.05) cx.fillRect(X(r[j - 1].t), yy, Math.max(1, X(r[j].t) - X(r[j - 1].t)), hh * r[j].v[id].open); });
      return;
    }
    const Y = v => y0 + rh - 4 * dpr - (v - row.lo) / (row.hi - row.lo) * (rh - 18 * dpr);
    for (const [fn, col] of [[row.f, row.c], [row.f2, row.c2]]) { if (!fn) continue; cx.strokeStyle = col; cx.beginPath(); let st = false;
      for (const x of r) { if (x.t < t0) continue; const yv = Y(Math.max(row.lo, Math.min(row.hi, fn(x)))); if (!st) { cx.moveTo(X(x.t), yv); st = true; } else cx.lineTo(X(x.t), yv); } cx.stroke(); }
  });
}

// ---------------- main loop ----------------
let lastT = performance.now(), frameN = 0, lastShowS = null, slowFrames = 0;
let restT = 0, camMoved = true, lastFrameAt = 0, physMsAvg = 0;
controls.addEventListener('change', () => { camMoved = true; });
window.addEventListener('pointerdown', () => { restT = 0; }); window.addEventListener('keydown', () => { restT = 0; });
function atRest() {   // nothing is happening: car parked, no keys, no valves, no particles in flight
  if (!sim) return true;
  if (keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD) return false;
  const busy = sim.launched && !['LANDED', 'DONE', 'ABORT', 'ARMED'].includes(sim.ctrl.phase);
  if (busy) return false;
  for (const id in sim.valves) if (sim.valves[id].cmd || sim.valves[id].open > 0) return false;
  return Math.hypot(sim.vel.x, sim.vel.y, sim.vel.z) < 0.01 && Math.hypot(sim.w.x, sim.w.y, sim.w.z) < 0.02;
}
function loop(now) {
  requestAnimationFrame(loop);
  if (now - lastFrameAt < 15.5) return;                 // cap at ~60 fps even on 120/144 Hz screens
  const wall = lastFrameAt ? (now - lastFrameAt) / 1000 : 0; lastFrameAt = now;
  const dtR = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  restT = atRest() ? restT + wall : 0;
  if (restT > 1.5 && !camMoved) { controls.update(); return; }   // idle: no physics, no redraw → ~0 % CPU
  camMoved = false;
  if (dtR > 0.028) slowFrames++; else slowFrames = Math.max(0, slowFrames - 1);
  if (slowFrames > 90 && pixRatio > 0.75) { pixRatio = Math.max(0.75, pixRatio - 0.25); renderer.setPixelRatio(pixRatio); resize(); slowFrames = 0; }   // auto-lower resolution on slow machines
  if (sim) {
    const slow = +$('slow').value;
    sim.input.throttle = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    sim.input.steer = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
    simAcc += dtR * slow; let n = Math.floor(simAcc / sim.dt); simAcc -= n * sim.dt;
    const maxN = Math.max(20, Math.floor(8 / Math.max(physMsAvg, 0.001)));   // spend at most ~8 ms of each frame on physics;
    if (n > maxN) { n = maxN; simAcc = 0; }                                       // on a slow CPU the sim runs a bit slower instead of freezing
    if (restT > 1.5) n = 0;
    if (n > 0) { const t0 = performance.now(); sim.step(n); physMsAvg = 0.9 * physMsAvg + 0.1 * (performance.now() - t0) / n; }
    pose(); emitPlumes(dtR * slow); stepParticles(dtR * slow, sim.ground);
    // stress on the live frame
    const f = sim.rec[sim.rec.length - 1];
    const showS = $('vStress').checked, wantStress = showS || $('vDetails').checked;
    if (f && wantStress && frameN % 6 === 0) {          // stress solve ~10×/s, only when it's being shown
      lastStress = stress.evaluate(f, sim);
      if (sim.launched && lastStress.worst > peakUtil) { peakUtil = lastStress.worst; peakUtilT = f.t; }
    }
    if (showS !== lastShowS || (showS && frameN % 6 === 0 && lastStress)) {
      const floorC = new THREE.Color(0x8a4a2a), baseC = new THREE.Color(P.body === 'foamcf' ? 0x2a2d31 : P.body === 'petg' ? 0xd9572b : 0xe9e4d8);
      for (let i = 0; i < sim.model.members.length; i++) frameMesh.setColorAt(i, showS && lastStress ? stressColor(lastStress.util[i]) : (sim.model.members[i].kind === 'floor' ? floorC : baseC));
      frameMesh.instanceColor.needsUpdate = true; lastShowS = showS;
    }
    if (sim.launched && !lastResultShown && ((sim.landedAt > 0 && sim.t - sim.landedAt > 0.7) || (sim.ctrl.phase === 'DONE' && sim.t - sim.tLaunch > 2.4))) { lastResultShown = true; renderResult(sim.result()); }
    if (frameN % 4 === 0) { hud(); if ($('vDetails').checked) drawChart(); }
    if (followCam) { const tgt = new THREE.Vector3(sim.pos.x, sim.pos.y, sim.pos.z); const d = tgt.clone().sub(controls.target); controls.target.add(d); camera.position.add(d); }
    sun.position.set(sim.pos.x + 2, sim.pos.y + 4, sim.pos.z + 1.5); if (window.__sky) window.__sky.position.set(sim.pos.x, 0, sim.pos.z); sun.target.position.set(sim.pos.x, sim.pos.y, sim.pos.z);
  }
  controls.update(); renderer.render(scene, camera); frameN++;
}
function resize() { const w = view.clientWidth, h = view.clientHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
window.addEventListener('resize', resize);

// ---------------- reliability sweep ----------------
function sweep() {
  const N = +$('nSweep').value, out = $('sweepOut'); let i = 0, full = 0, safe = 0, crash = 0, util = 0; const bad = [];
  const tr = S.TRICKS[P.trick];
  (function next() {
    const t0 = performance.now();
    while (i < N && performance.now() - t0 < 40) {
      let sd = i * 7 + 3; const r = () => { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
      const Q = Object.assign({}, P, { seed: i + 1, psi: P.psi + (r() - 0.5) * 8, alphaErr: 0.94 + r() * 0.12, comErrX: P.comErrX + (r() - 0.5) * 4, comErrZ: P.comErrZ + (r() - 0.5) * 3, kickEff: 0.78 + r() * 0.12 });
      const res = S.runTrick(Q).result;
      const want = tr.turns || 0, turned = Math.hypot(res.rollDeg, res.pitchDeg);
      if (!res.onWheels) { crash++; bad.push(`#${i + 1}: ${fmt(res.rollDeg, 0)}° roll, ${fmt(res.pitchDeg, 0)}° pitch`); }
      else if (res.aborted && !res.forced) safe++;
      else if (tr.kind !== 'rot' || turned > 360 * want - 60) full++; else safe++;
      i++;
    }
    const pc = x => fmt(100 * x / Math.max(1, i), 0) + ' %';
    out.innerHTML = `<div class="bar"><i style="width:${100 * i / N}%"></i></div><table class="kv" style="margin-top:8px"><tr><td>Launches</td><td>${i} / ${N}</td></tr><tr><td style="color:var(--ok)">Trick landed</td><td>${full} (${pc(full)})</td></tr><tr><td style="color:var(--warn)">Safe abort / skipped</td><td>${safe} (${pc(safe)})</td></tr><tr><td style="color:var(--bad)">Crash</td><td>${crash} (${pc(crash)})</td></tr></table>${bad.length ? '<div class="hint">' + bad.slice(0, 6).join('<br>') + '</div>' : ''}`;
    if (i < N) setTimeout(next, 0);
  })();
}

// ---------------- docs ----------------
import('./docs.js').then(d => { window.renderDocs = () => d.renderDocs(S, P, sim); window.renderDocs(); });
document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#tabs button').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.id === 't-' + b.dataset.t));
  if (b.dataset.t === 'sim') resize(); else if (window.renderDocs) window.renderDocs();
});
buildControls(); resize(); reset(); requestAnimationFrame(loop);
window.__sim = () => sim;
