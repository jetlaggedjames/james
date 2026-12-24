// The Moon page: NASA's map of the Moon (LROC) lit by the real Sun angle, with craters from LRO's laser heights (LDEM).
(function () {
  const root = document.getElementById("moonview"); if (!root) return;
  const r = Math.PI / 180, DAY = 86400000, HOUR = 3600000, TZ = "America/New_York", $ = s => root.querySelector(s);
  const stage = $(".mstage"), cv = $(".mglobe"), halo = $(".mhalo"), range = $(".mt"), strip = $(".mstrip"), facts = document.getElementById("mfacts");
  const fmt = (t, o) => new Date(t).toLocaleString("en-US", Object.assign({ timeZone: TZ }, o)), cap = s => s[0].toUpperCase() + s.slice(1);

  // how far away it is, and which way it is leaning (libration), from the main terms in Meeus
  function pose(t) {
    const T = (t / DAY + 2440587.5 - 2451545) / 36525, s = x => Math.sin(x * r), c = x => Math.cos(x * r);
    const L = 218.3164477 + 481267.88123421 * T, D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, m = 134.9633964 + 477198.8675055 * T, F = 93.272095 + 483202.0175233 * T, O = 125.0445479 - 1934.1362891 * T;
    const lon = L + 6.289 * s(m) + 1.274 * s(2 * D - m) + 0.658 * s(2 * D) + 0.214 * s(2 * m) - 0.185 * s(M) - 0.114 * s(2 * F), lat = 5.128 * s(F) + 0.281 * s(m + F) + 0.278 * s(m - F) + 0.173 * s(2 * D - F);
    const W = (lon - O) * r, b = lat * r, I = 1.54242 * r, A = Math.atan2(Math.sin(W) * Math.cos(b) * Math.cos(I) - Math.sin(b) * Math.sin(I), Math.cos(W) * Math.cos(b)) / r;
    const l = ((A - F) % 360 + 540) % 360 - 180;
    return { km: 385001 - 20905 * c(m) - 3699 * c(2 * D - m) - 2956 * c(2 * D) - 570 * c(2 * m) + 246 * c(2 * D - 2 * m), l, b: Math.asin(-Math.sin(W) * Math.cos(b) * Math.sin(I) - Math.sin(b) * Math.cos(I)) / r };
  }

  // ---- the globe ----
  const VS = "#version 300 es\nin vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,0.,1.);}";
  const FS = `#version 300 es
  precision highp float; in vec2 q; out vec4 o; uniform sampler2D A,H; uniform vec2 c; uniform vec3 S; const float PI=3.14159265;
  float un(float x){ x=(x*255.-127.5)/127.5; return sign(x)*x*x*.7; }
  void main(){
    float d=length(q), aa=fwidth(d), edge=1.-smoothstep(1.-aa*1.5,1.,d); if(edge<=0.){o=vec4(0.);return;}
    vec2 k=q*min(1.,.9995/max(d,1e-4)); float w=sqrt(max(0.,1.-dot(k,k))), cb=cos(c.y), sb=sin(c.y);
    vec3 P=vec3(k.x, k.y*cb+w*sb, w*cb-k.y*sb); float lat=asin(clamp(P.y,-1.,1.)), lon=atan(P.x,P.z)+c.x, cl=max(cos(lat),.02);
    vec2 uv=vec2(lon/(2.*PI)+.5, .5-lat/PI); float a=fract(uv.x), b=fract(uv.x+.5)-.5; uv.x=fwidth(a)<=fwidth(b)+1e-5?a:b;   // no seam on the far side
    float al=texture(A,uv).r, se=un(texture(H,vec2(uv.x,uv.y*.5)).r), sn=un(texture(H,vec2(uv.x,uv.y*.5+.5)).r);
    vec3 E=vec3(P.z,0.,-P.x)/cl, N=vec3(-P.x*P.y, P.z*P.z+P.x*P.x, -P.y*P.z)/cl, n=normalize(P-1.7*(se*E+sn*N));
    n=vec3(n.x, n.y*cb-n.z*sb, n.y*sb+n.z*cb);
    float g=dot(vec3(k,w),S), m0=max(0.,dot(n,S))*smoothstep(-.06,.05,g), mu=max(n.z,.08);
    float f=mix(m0, 1.9*m0/(m0+mu), .62), day=pow(al,1.25)*f*1.18, relief=1.+(dot(n,vec3(-.35,.45,.82))/max(.2,dot(vec3(k,w),vec3(-.35,.45,.82)))-1.)*.25;
    vec3 col=day*relief*vec3(1.,.975,.94)+al*w*vec3(.020,.026,.040)*(1.-smoothstep(0.,.3,m0)); o=vec4(pow(col,vec3(.92))*edge,edge);
  }`;
  let gl = null, loc = {}, ok = false;
  try { gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false }); } catch (e) {}
  function init() {
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(P, 0, "p"); gl.linkProgram(P); gl.useProgram(P);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ["A", "H", "c", "S"].forEach(k => loc[k] = gl.getUniformLocation(P, k)); gl.uniform1i(loc.A, 0); gl.uniform1i(loc.H, 1);
  }
  const load = src => new Promise((y, n) => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => y(i), () => y(i)); i.onerror = n; i.src = src; });
  const bind = (n, im) => {
    gl.activeTexture(gl.TEXTURE0 + n); gl.deleteTexture(gl.getParameter(gl.TEXTURE_BINDING_2D)); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  const maps = k => Promise.all([load(`img/moon-map-${k}.webp`), load(`img/moon-slope-${k}.webp`)]).then(([a, h]) => { bind(0, a); bind(1, h); ok = true; paint(); });

  // ---- state ----
  const now = Date.now(), SPAN = 29.53 * DAY; let t = now, spin = [0, 0], held = null, R = 0, cx = 0, cy = 0, W = 0, H = 0, cells = [], sun = [0, 1], litNow = 0, live = false;
  range.min = 0; range.max = 29.53 * 24; range.step = 1; range.value = 0;

  function layout() {
    W = stage.clientWidth; H = stage.clientHeight; const d = Math.min(2, devicePixelRatio || 1), tall = W < 760;
    const S = Math.round(tall ? Math.min(W * .84, H * .74) : Math.min(H * .8, W * .56)); R = S / 2; cx = tall ? W / 2 : W * .56; cy = tall ? H - S / 2 - H * .05 : H / 2;
    cv.width = cv.height = S * d; Object.assign(cv.style, { width: S + "px", height: S + "px", left: cx - R + "px", top: cy - R + "px" });
    halo.width = W * d; halo.height = H * d; halo.getContext("2d").setTransform(d, 0, 0, d, 0, 0);
    const F = 10, A = 6, keep = window.clearOf ? clearOf(stage, [...root.querySelectorAll(".et>*")], 34) : () => 1; cells = [];
    for (let y = 2; y < H; y += F) for (let x = 0; x < W; x += A) {
      const dx = x + A / 2 - cx, dy = y + F / 2 - cy, e = Math.hypot(dx, dy) - R * 1.05; if (e < 0 || e > R * 1.35) continue;
      const k = keep(x + A / 2, y + F / 2); if (k > .02) cells.push([x, y, Math.atan2(dy, dx), e / (R * 1.35), k * Math.min(1, (H - y) / 40, (y + 8) / 40), Math.random()]);
    }
  }
  function paint() {
    const p = pose(t), m = MOON.at(t), a = m.e * r, size = Math.min(1, .93 * 384400 / p.km); sun = [Math.sin(a), -Math.cos(a)]; litNow = m.lit;
    cv.style.transform = `scale(${size.toFixed(4)})`;
    if (ok) { gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(loc.c, p.l * r + spin[0], Math.max(-1.5, Math.min(1.5, p.b * r + spin[1]))); gl.uniform3f(loc.S, sun[0], 0, sun[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    else if (!gl) { MOON.draw(cv, m, R * 2); }
    $(".et h2").textContent = cap(m.name); $(".et .lit").textContent = Math.round(m.lit * 100) + "% lit"; $(".et .far").textContent = Math.round(p.km / 1.609344 / 1000) + ",000 miles away";
    $(".ck").textContent = Math.abs(t - now) < HOUR / 2 ? "right now" : fmt(t, { month: "short", day: "numeric", hour: "numeric" });
  }
  // moonlight, in characters: it streams off whichever side the Sun is on
  const hx = halo.getContext("2d"), RAMP = ".:-=+*#%";
  function light(ms) {
    const s = ms / 1000; hx.clearRect(0, 0, W, H); hx.font = '500 10px "IBM Plex Mono",monospace'; hx.textBaseline = "top"; hx.fillStyle = "#8fb0ff";
    for (const [x, y, a, e, edge, n] of cells) {
      const side = litNow * litNow * .8 + Math.max(0, Math.cos(a) * sun[0]) * .75, far = e / Math.max(.12, Math.min(1, side * 1.15)); if (far >= 1) continue;
      const beam = .5 + .27 * Math.sin(a * 23 + s * .35) + .2 * Math.sin(a * 37 - s * .5 + 2) + .15 * Math.sin(a * 6 - s * .3), v = Math.max(0, beam - .36) * 1.25 * (1 - far) ** 1.3 * edge; if (v < .04 + n * .05) continue;
      hx.globalAlpha = Math.min(.8, .1 + v); hx.fillText(RAMP[Math.min(7, v * 9 + Math.sin(s * 3 + n * 40) * .5 | 0)] || ".", x, y);
    }
    hx.globalAlpha = 1;
  }
  let last = 0; const loop = ms => { if (!live) return; if (ms - last > 55) { last = ms; light(ms); } requestAnimationFrame(loop); };

  // ---- the night you picked ----
  const next = (from, goal) => { let x = from, p = (MOON.at(x).e - goal + 540) % 360 - 180; for (let i = 0; i < 24 * 31; i++) { x += HOUR; const q = (MOON.at(x).e - goal + 540) % 360 - 180; if (p < 0 && q >= 0 && q < 90) return x; p = q; } };
  function riseSet(x) {
    const c = new Date(x).toLocaleTimeString("en-GB", { timeZone: TZ }).split(":").map(Number), d0 = x - (c[0] * 3600 + c[1] * 60 + c[2]) * 1000, out = {};
    for (let i = 0, p = SKY.at("Moon", d0)[0] - .125; i < 144; i++) { const u = d0 + (i + 1) * 600000, q = SKY.at("Moon", u)[0] - .125; if (p < 0 !== q < 0) out[q > 0 ? "rise" : "set"] = u - 600000 * q / (q - p); p = q; }
    return out;
  }
  const clock = x => x ? fmt(x, { hour: "numeric", minute: "2-digit" }).toLowerCase() : "not this day", day = x => fmt(x, { month: "long", day: "numeric" });
  function tell() {
    const u = riseSet(t);
    facts.innerHTML = [["day", fmt(t, { weekday: "short", month: "short", day: "numeric" })], ["rises", clock(u.rise)], ["sets", clock(u.set)], ["next full moon", day(next(t, 180))], ["next new moon", day(next(t, 0))]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
    const i = Math.min(29, Math.round((t - now) / DAY)); [...strip.children].forEach((b, j) => b.classList.toggle("on", j === i));
  }
  const nights = Array.from({ length: 30 }, (_, i) => now + i * DAY), key = {}; [[0, "new"], [90, "first quarter"], [180, "full"], [270, "last quarter"]].forEach(([g, n]) => { let b = 0, best = 999; nights.forEach((x, i) => { const d = Math.abs((MOON.at(x).e - g + 540) % 360 - 180); if (d < best) { best = d; b = i; } }); key[b] = n; });
  strip.innerHTML = nights.map((x, i) => `<button type="button" class="${key[i] ? "key" : ""}" aria-label="${day(x)}, ${MOON.at(x).name}"><canvas></canvas><span>${i === 0 || new Date(x).toLocaleDateString("en-US", { timeZone: TZ, day: "numeric" }) === "1" ? fmt(x, { month: "short", day: "numeric" }) : fmt(x, { day: "numeric" })}</span></button>`).join("");
  [...strip.children].forEach((b, i) => { MOON.draw(b.firstChild, MOON.at(nights[i]), 30); b.onclick = () => glide(nights[i]); });

  let run = 0;
  function glide(to, ms = 700, from = t) {   // the shadow sweeps across to the night you tapped
    const id = ++run, t0 = performance.now(); if (!motionOK()) ms = 1;
    const f = n => { if (id !== run) return; const k = Math.min(1, (n - t0) / ms), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; t = from + (to - from) * e; if (t >= now) range.value = (t - now) / HOUR; paint(); if (k < 1) requestAnimationFrame(f); else tell(); };
    requestAnimationFrame(f);
  }
  range.addEventListener("input", () => { run++; t = now + range.value * HOUR; paint(); tell(); });

  // drag to turn it, let go and it swings back: from here we only ever see this side
  cv.addEventListener("pointerdown", e => { held = [e.clientX, e.clientY, ...spin]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener("pointermove", e => { if (!held) return; spin = [held[2] - (e.clientX - held[0]) / R, Math.max(-1.2, Math.min(1.2, held[3] + (e.clientY - held[1]) / R))]; paint(); });
  const drop = () => { if (!held) return; held = null; const back = () => { if (held) return; spin = spin.map(x => x * .93); if (Math.hypot(...spin) < .002) spin = [0, 0]; paint(); if (spin[0] || spin[1]) requestAnimationFrame(back); }; setTimeout(back, 900); };
  cv.addEventListener("pointerup", drop); cv.addEventListener("pointercancel", drop);

  layout(); tell(); if (gl) try { init(); } catch (e) { gl = null; console.warn(e); }
  paint();
  const start = () => { root.classList.add("ready"); glide(now, 2600, now - 13 * DAY); };
  if (gl) maps("2k").then(() => { start(); if (R * 2 * Math.min(2, devicePixelRatio || 1) > 700 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096) setTimeout(() => maps("4k").catch(() => {}), 3000); }).catch(() => { root.classList.add("ready"); });
  else start();
  if (motionOK()) new IntersectionObserver(es => { const on = es[0].isIntersecting; if (on && !live) { live = true; requestAnimationFrame(loop); } live = on; }).observe(stage); else light(0);
  let rt, w0 = innerWidth; addEventListener("resize", () => { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(rt); rt = setTimeout(() => { layout(); paint(); if (!live) light(0); }, 120); });
})();
