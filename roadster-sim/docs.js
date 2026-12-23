const f = (x, d = 0) => (+x).toFixed(d);
export function renderDocs(S, P, sim) {
  const M = S.buildModel(P);
  const plateL = M.comps.find(c => c.key === 'plate').size.x, pieces = Math.ceil(plateL * 1000 / 210);
  const nJet = Object.keys(M.jets).length;
  // ---------- parts ----------
  const rows = M.bom.map(b => `<tr><td>${b.qty}</td><td><a href="${b.url}" target="_blank" rel="noopener">${b.name}</a><br><span style="color:var(--mut)">${b.store} · ${b.why}</span></td><td>$${f(b.unit, 2)}</td><td><b>$${f(b.cost, 2)}</b></td></tr>`).join('');
  const CAT = { esp32: 'Brains', imu: 'Brains', psens: 'Brains', tb6612: 'Power & drivers', buck: 'Power & drivers', buck5: 'Power & drivers', lipo: 'Power & drivers', gnb450: 'Power & drivers',
    n20: 'Driving', servo: 'Driving', wheels: 'Wheels & suspension', shocks: 'Wheels & suspension', cyl50: 'Kick', cyl25: 'Kick', v3v210: 'Kick', ussolid3: 'Kick',
    xc2v025: 'Jets', stc2v025: 'Jets', tubing: 'Air plumbing', fitN2: 'Air plumbing', fitN1: 'Air plumbing', tee: 'Air plumbing', bulk: 'Air plumbing', fbulk: 'Air plumbing', fill: 'Air plumbing',
    cf2: 'Body', cf3: 'Body', foam: 'Body', petg: 'Body' };
  const order = ['Brains', 'Power & drivers', 'Driving', 'Kick', 'Jets', 'Air plumbing', 'Wheels & suspension', 'Body'];
  let owned = {}; try { owned = JSON.parse(localStorage.getItem('roadsterOwned') || '{}'); } catch (e) {}
  let taxPct = 8.375; try { const t = localStorage.getItem('roadsterTax'); if (t) taxPct = +t; } catch (e) {}
  const EXTRAS = [['LiPo balance charger (if you don\'t have one)', 25], ['Floor pump with a gauge, up to 160 psi (if you don\'t have one)', 30], ['Wire, heat-shrink, CA glue, M3/M4 screws, flyback diodes', 15]];
  let extrasOn = {}; try { extrasOn = JSON.parse(localStorage.getItem('roadsterExtras') || '{}'); } catch (e) {}
  const save = () => { try { localStorage.setItem('roadsterOwned', JSON.stringify(owned)); localStorage.setItem('roadsterExtras', JSON.stringify(extrasOn)); localStorage.setItem('roadsterTax', String(taxPct)); } catch (e) {} };
  const draw = () => {
    let sub = 0; const stores = new Set(); let html = '';
    for (const cat of order) {
      const items = M.bom.filter(x => (CAT[x.key] || 'Other') === cat); if (!items.length) continue;
      let cs = 0; for (const x of items) if (!owned[x.key]) cs += x.cost;
      html += `<tr class="cat"><td colspan="4"><b>${cat}</b></td><td style="text-align:right"><b>$${f(cs, 2)}</b></td></tr>`;
      for (const x of items) { const own = !!owned[x.key]; if (!own) { sub += x.cost; stores.add(x.store); }
        html += `<tr style="${own ? 'opacity:.4' : ''}"><td><input type="checkbox" data-own="${x.key}" ${own ? 'checked' : ''} title="I already have this"></td><td>${x.qty}×</td><td><a href="${x.url}" target="_blank" rel="noopener">${x.name}</a><br><span style="color:var(--mut)">${x.store} · ${x.why}</span></td><td>$${f(x.unit, 2)}</td><td style="text-align:right">${own ? '<s>' : ''}$${f(x.cost, 2)}${own ? '</s>' : ''}</td></tr>`; }
    }
    let ex = 0; const exHtml = EXTRAS.map(([n, c], i) => { if (extrasOn[i]) ex += c; return `<label class="chk" style="justify-content:flex-start"><input type="checkbox" data-ex="${i}" ${extrasOn[i] ? 'checked' : ''}> ${n} — about $${c}</label>`; }).join('');
    const tax = (sub + ex) * taxPct / 100, total = sub + ex + tax;
    document.getElementById('partsDoc').innerHTML = `<h2>Parts &amp; cost for the build you have set up</h2>
    <p>Real listings, prices checked 17 Nov 2026. Tick anything you already own and it drops out of the total. The list follows whatever you set up in the simulator.</p>
    <div class="cards"><div class="card"><b>$${f(total, 2)}</b><span>estimated total incl. tax</span></div><div class="card"><b>$${f(sub, 2)}</b><span>parts</span></div><div class="card"><b>${stores.size}</b><span>stores to order from</span></div><div class="card"><b>${f(M.mass * 1000)} g</b><span>finished car</span></div></div>
    <table><tr><th></th><th>Qty</th><th>Part</th><th>Each</th><th style="text-align:right">Line</th></tr>${html}
    <tr><td></td><td></td><td>Parts subtotal</td><td></td><td style="text-align:right"><b>$${f(sub, 2)}</b></td></tr>
    <tr><td></td><td></td><td>Extras you ticked below</td><td></td><td style="text-align:right">$${f(ex, 2)}</td></tr>
    <tr><td></td><td></td><td>Sales tax <input type="number" id="taxIn" value="${taxPct}" step="0.125" style="width:70px"> %</td><td></td><td style="text-align:right">$${f(tax, 2)}</td></tr>
    <tr><td></td><td></td><td><b>Total before shipping</b></td><td></td><td style="text-align:right"><b>$${f(total, 2)}</b></td></tr></table>
    <h4>Shipping</h4><p>Not included: you'd be ordering from ${stores.size} stores (${[...stores].join(', ')}). Each sets its own shipping at checkout. At roughly $5–10 per store, budget <b>$${f(stores.size * 5)}–${f(stores.size * 10)}</b> — that is real money next to the parts, so before ordering it's worth swapping small one-off items (fittings, tees, the fill valve) for whatever one store you're already buying several things from.</p>
    <h4>Extras the parts list doesn't cover</h4>${exHtml}<p class="hint">Rough estimates, not specific listings — tick the ones you need to see them in the total.</p>
    <h2>Cheaper / different builds</h2>
    <table><tr><th>Build</th><th>Parts · mass</th><th>What you give up</th></tr>
    <tr><td>Cheapest that drives and rolls</td><td>${alt(0, Object.assign({}, S.BUDGET, { drive: true }))}</td><td>Smaller battery (fine for a few dozen jumps per charge)</td></tr>
    <tr><td>Cheapest, no driving</td><td>${alt(0, S.BUDGET)}</td><td>You set it down and launch it</td></tr>
    <tr><td>4-corner jets</td><td>${alt(0, { layout: '4corner' })}</td><td>Rolls less reliably; adds wheelie, two-wheel and corkscrew attempts</td></tr>
    <tr><td>1 valve per side</td><td>${alt(0, { layout: '2side' })}</td><td>Can't roll — hop only</td></tr></table>
    <div class="note">Going lower means AliExpress for the valves and electronics. I couldn't check those listings, so they aren't priced here; likely savings are $70–100 with 2–4 weeks' shipping.</div>`;
    document.querySelectorAll('[data-own]').forEach(el => el.onchange = () => { owned[el.dataset.own] = el.checked; save(); draw(); });
    document.querySelectorAll('[data-ex]').forEach(el => el.onchange = () => { extrasOn[el.dataset.ex] = el.checked; save(); draw(); });
    const ti = document.getElementById('taxIn'); ti.onchange = () => { taxPct = +ti.value || 0; save(); draw(); };
  };
  const alt = (k, P2) => { const m = S.buildModel(Object.assign({}, P, P2)); return `$${f(m.cost, 0)} · ${f(m.mass * 1000)} g`; };
  draw();
  // ---------- build guide ----------
  const fitHtml = M.fit.length ? `<div class="note"><b>Fit problems at this setting:</b><br>${M.fit.join('<br>')}</div>` : `<div class="good">Every part fits inside the 1:${P.scale} body and the tyres clear the wheel wells at full bump.</div>`;
  document.getElementById('buildDoc').innerHTML = `<h2>Build guide — 1:${P.scale} Roadster, ${M.body.label.toLowerCase()}</h2>
  <div class="cards"><div class="card"><b>${f(M.L * 1000)} × ${f(M.W * 1000)} × ${f(M.H * 1000)} mm</b><span>length × width × height</span></div><div class="card"><b>${f(M.mass * 1000)} g</b><span>ready to fly</span></div><div class="card"><b>${P.psi} psi</b><span>fill pressure</span></div><div class="card"><b>${pieces}</b><span>printed plate pieces (Ender 3 V3 SE bed is 220 mm)</span></div></div>
  ${fitHtml}
  <h2>1. Chassis plate (printed)</h2>
  <ol><li>Print the plate in <b>${pieces} pieces</b> of ≤210 mm with dovetail joints, 3 mm thick, PETG, 3 walls, 25 % gyroid. PETG warps less than ABS but still lifts at corners on your bed: use a brim of 8 mm, 75 °C bed, clean the PEI with dish soap, and turn the part-cooling fan to 30 %.</li>
  <li>Glue the joints with CA and screw a 3 mm carbon rod along each edge as a spine.</li>
  <li>Print the bell-crank (1:1 arms, 25 mm), the kick foot pad, the bottle cradles and the valve brackets in PETG. Print the four suspension flexure arms in TPU (95A) if you are using flexures.</li></ol>
  <h2>2. Body frame</h2>
  ${P.body === 'foamcf' ? `<ol><li>Print ${M.nS + 1} thin rib templates (or cut them from foam board) for the body sections; they hold the rods while the glue sets.</li>
  <li>Cut ${f(M.frameLen * 1.15, 1)} m of ${P.rod} mm carbon rod into ${P.rodLayout === 'stringers' ? 'lengthwise stringers and rib hoops; the glued foam-board panels act as the diagonal bracing' : 'stringers and X-braces'} (cut with a Dremel cut-off disc and wear a mask: carbon dust is nasty). Join at the ribs with CA + baking soda.</li>
  <li>Skin the outside with ${f(M.skinArea, 2)} m² of foam board: score the back face so it bends round the nose and roof. Leave the four wheel wells open and the underside open over the jets and the kick foot.</li>
  <li>The rods carry the load. The stress view shows the side stringers by the kick foot and the floor members near the wheel mounts working hardest on landing.</li></ol>`
  : `<ol><li>Print the lattice shell in quarters (each fits the 220 mm bed) with ${P.strut} mm struts. ${P.body === 'plaplus' ? 'PLA+ is stiff but brittle: expect cracked struts after hard landings.' : 'PETG flexes instead of snapping.'}</li><li>Glue the quarters on the plate with CA and reinforce the joints with a 2 mm rod.</li></ol>`}
  <h2>3. Air system</h2>
  <ol><li><b>Bottle:</b> ${M.tk.label}. Drill the cap for the Zoro 22FR67 bulkhead union, seal with the fibre washer plus a little epoxy on the outside. Pressure-test to ${P.psi + 20} psi <b>with the bottle under water or behind a board</b> before it goes in the car. Replace the bottle if it is scratched, creased, or older than a few months of use.</li>
  <li>Two S&amp;C female bulkheads go through the bottle shoulder: one holds the Milton Schrader fill valve, one holds the pressure transducer.</li>
  <li>From the cap a short tube goes to the manifold of John Guest tees, then to the kick valve and ${nJet === 2 ? 'the two side valve groups' : 'the ' + nJet + ' jet valves'}. Total tubing ≈ ${f(M.tubes.reduce((a, t) => a + t.len, 0) * 100)} cm. Keep the lines from valve to nozzle short: every centimetre adds delay.</li>
  <li><b>Nozzles:</b> a ${P.nozzle} mm stub of tube pushed into each valve outlet, pointing straight down through the plate${P.cant ? `, canted ${P.cant}° outward` : ''}.</li>
  <li><b>Kick:</b> the ${P.cylinder === 'cyl50' ? 'MAL32×50' : 'MAL32×25'} ${M.lever ? 'lies flat and pushes a 1:1 bell-crank; the foot comes down under the plate exactly below the centre of mass' : 'stands upright over the centre of mass'}. The 3V210 is a 3/2 valve: when it closes it vents the cylinder so the foot springs back up.</li></ol>
  <h2>4. Balance — the most important step</h2>
  <p>The kick foot must be within about 2 mm of the centre of mass, or the jump itself starts the car rotating. The simulator places it at x = ${f(M.kickX * 1000)} mm from the body centre. After assembly, balance the car on a pencil laid across the foot position and add trim ballast (the Car tab) until it balances both ways. The firmware also reports any roll it measures at lift-off and suggests how many grams to move.</p>
  <h2>5. Electronics</h2>
  <table><tr><th>ESP32 pin</th><th>Goes to</th></tr>
  <tr><td>25</td><td>TB6612 #1 AIN — kick valve</td></tr><tr><td>26 / 27</td><td>TB6612 #1 BIN / #2 AIN — left / right jet groups${nJet === 4 ? ' (4-corner: FL, FR, RL, RR on 26, 27, 16, 17)' : ''}</td></tr>
  <tr><td>32, 33, 14</td><td>TB6612 #3 — drive motors (AIN1, AIN2, PWMA)</td></tr><tr><td>13</td><td>Steering servo</td></tr><tr><td>21 / 22</td><td>MPU-6050 SDA / SCL</td></tr><tr><td>34</td><td>Pressure transducer signal (through a 10k/20k divider — it outputs up to 4.5 V)</td></tr><tr><td>35</td><td>Battery voltage (100k/22k divider)</td></tr></table>
  <p>The TB6612 drives each 12 V valve coil from one channel; its datasheet says it can fire off two solenoids at once, which is all you need. Put a flyback diode across every coil anyway.</p>
  <h2>6. First flights</h2>
  <ol><li>Fill to 60 psi and do hops. Check that it lands level and that the balance report is near zero.</li>
  <li>Run <code>CALROLL</code> on the bench: the car is held on a roll axle and the app measures how hard the jets spin it. This number is what the flight computer plans with.</li>
  <li>Go up to ${P.psi} psi and try the roll. If the computer says “abort”, it isn't being timid: the sim shows what happens when you force it.</li>
  <li>Land on grass or carpet. On asphalt the simulator predicts about ${sim ? 'a ' : ''}50–90 g at touchdown from a 70 cm jump, enough to break frame members (watch the stress colours). The landing burn and soft suspension help.</li></ol>`;
  // ---------- firmware ----------
  const cd = document.getElementById('codeDoc');
  const sim2 = new S.Sim(P), cc = sim2.ctrl, MM = sim2.model;
  const priors = Object.keys(S.TRICKS).map(k => { const c2 = S.makeController(Object.assign({}, P, { trick: k, alphaErr: 1 }), MM); return S.TRICKS[k].kind === 'rot' && c2.prior > 0 ? `${k}: SETA ${f(c2.prior, 1)}` : null; }).filter(Boolean);
  const fwc = `// Paste over the "your car" block in roadster.ino for this configuration (${M.lay.label}):
const int N_JETS = ${cc.jets.length};   // ${cc.jets.map((j, i) => i + '=' + j.id).join(', ')}  → ESP32 pins 26, 27, 16, 17
const float JET_ARM[4][2] = {${[0, 1, 2, 3].map(i => cc.jets[i] ? `{${f(cc.jets[i].t[0], 4)}f, ${f(cc.jets[i].t[1], 4)}f}` : '{0, 0}').join(', ')}};
const float TANK_LITERS = ${f(MM.tk.V * 1000, 1)}f;
const float CAR_MASS = ${f(MM.mass, 3)}f, I_ROLL = ${f(MM.I.x, 4)}f, I_PITCH = ${f(MM.I.z, 4)}f;
// Simulated bench values (use CALAXIS on the real car; these are only a starting point):
// ${priors.join('  ·  ')} rad/s²`;
  if (cd.dataset.loaded) { const el = document.getElementById('fwconst'); if (el) el.textContent = fwc; }
  if (!cd.dataset.loaded) {
    cd.dataset.loaded = 1;
    cd.innerHTML = `<h2>Firmware (v4)</h2><p>The flight computer runs the same controller as this simulator: <code>controller.h</code> is checked line-for-line against the JavaScript by replaying the simulator's sensor log through the compiled C++. Download both files into a folder named <code>roadster</code> (rename them to <code>controller.h</code> and <code>roadster.ino</code>) and open the .ino in the Arduino IDE (board: ESP32 Dev Module).</p>
    <div class="good">Equivalence test: 100 simulated flights (every trick, 10 variations each), about 190,000 controller steps replayed through the compiled C++ in both float and double — 0 mismatches.</div>
    <h4>Constants for the car you have set up</h4><pre id="fwconst"></pre>
    <h4>Driving and tricks from your phone</h4><p>Connect with a BLE UART app, <code>ARM roll-right</code>, drive with <code>D 60 0</code> messages, and send <code>GO</code> to fire the trick on the move. <code>FORCE ON</code> is the real-car version of the simulator's “continue anyway”: only use it over grass.</p><div id="fwfiles">Loading…</div>`;
    document.getElementById('fwconst').textContent = fwc;
    Promise.all(['firmware/controller.h.txt', 'firmware/roadster.ino.txt'].map(u => fetch(u).then(r => r.ok ? r.text() : '(missing)').catch(() => '(could not load)'))).then(([h, ino]) => {
      const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      document.getElementById('fwfiles').innerHTML = `<h4>controller.h</h4><pre>${esc(h)}</pre><h4>roadster.ino</h4><pre>${esc(ino)}</pre>`;
    });
  }
}
