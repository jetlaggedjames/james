// Everything that moves or opens: silent loops, films, carousels and the full-screen viewer.
(function () {
  const ok = () => !window.motionOK || motionOK();

  // ---- silent loops: <video data-src poster muted loop>. Loads when near the screen, plays while on it. ----
  const loops = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
    if (!isIntersecting) return v.pause();
    if (!v.getAttribute("src")) v.src = v.dataset.src;
    if (ok()) v.play().catch(() => {});
  }), { rootMargin: "120px" });
  window.loopVideos = root => root.querySelectorAll("video[data-src]").forEach(v => loops.observe(v));
  loopVideos(document);

  // ---- films: a loop that turns into the full video, with sound, when you press play ----
  // <figure class="film" data-full="img/x.mp4"><video data-src="img/s/x.mp4" …></video></figure>
  document.querySelectorAll(".film").forEach(f => {
    const v = f.querySelector("video");
    f.insertAdjacentHTML("beforeend", `<button type="button" class="playb"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3l12 7-12 7z"/></svg>${f.dataset.label || "play"}</button>`);
    f.querySelector(".playb").onclick = () => {
      document.querySelectorAll(".film video[controls]").forEach(x => x.pause());
      loops.unobserve(v); f.classList.add("on"); v.loop = false; v.muted = false; v.controls = true; v.preload = "auto"; v.src = f.dataset.full; v.play().catch(() => {});
    };
  });

  // ---- carousels: <div class="car"><a href="full"><img|video></a>…</div> ----
  document.querySelectorAll(".car").forEach(c => {
    const box = document.createElement("div"); box.className = "carbox"; c.before(box); box.append(c);
    box.insertAdjacentHTML("beforeend", `<div class="carnav"><button type="button" aria-label="Previous">←</button><i><b></b></i><span></span><button type="button" aria-label="Next">→</button></div>`);
    const items = [...c.children], [prev, next] = box.querySelectorAll("button"), bar = box.querySelector("b"), n = box.querySelector("span");
    const mid = e => e.offsetLeft + e.offsetWidth / 2;
    const at = () => { const x = c.scrollLeft + c.clientWidth / 2; if (c.scrollLeft < 4) return 0; if (c.scrollLeft > c.scrollWidth - c.clientWidth - 4) return items.length - 1; let b = 0; items.forEach((e, i) => { if (Math.abs(mid(e) - x) < Math.abs(mid(items[b]) - x)) b = i; }); return b; };
    const go = i => c.scrollTo({ left: mid(items[Math.max(0, Math.min(items.length - 1, i))]) - c.clientWidth / 2, behavior: ok() ? "smooth" : "auto" });
    let want = null, idle; prev.onclick = () => go(want = Math.max(0, (want ?? at()) - 1)); next.onclick = () => go(want = Math.min(items.length - 1, (want ?? at()) + 1));
    const upd = () => { const room = c.scrollWidth - c.clientWidth, w = Math.min(1, c.clientWidth / c.scrollWidth); bar.style.width = w * 100 + "%"; bar.style.left = (room > 0 ? c.scrollLeft / room : 0) * (1 - w) * 100 + "%"; n.textContent = `${at() + 1} / ${items.length}`; clearTimeout(idle); idle = setTimeout(() => want = null, 250); };
    c.addEventListener("scroll", upd, { passive: true }); const ro = new ResizeObserver(upd); ro.observe(c); items.forEach(e => ro.observe(e)); upd();
  });

  // ---- full-screen viewer for pictures and clips; swipe or arrow keys to move within the group ----
  const lb = document.createElement("div");
  lb.className = "lb"; lb.setAttribute("role", "dialog"); lb.setAttribute("aria-label", "Viewer");
  lb.innerHTML = '<button type="button" class="x" aria-label="Close">×</button><button type="button" class="p" aria-label="Previous">←</button><div class="lbm"></div><button type="button" class="n" aria-label="Next">→</button>';
  document.body.append(lb);
  const slot = lb.querySelector(".lbm"); let set = [], i = 0, from = null;
  function show(k) {
    i = (k + set.length) % set.length; const a = set[i], vid = /\.mp4$/i.test(a.getAttribute("href")), el = document.createElement(vid ? "video" : "img");
    el.src = a.href; if (vid) Object.assign(el, { controls: true, autoplay: true, playsInline: true, loop: true, muted: a.dataset.sound !== "1" }); else el.alt = (a.querySelector("img") || {}).alt || "";
    slot.replaceChildren(el); lb.classList.toggle("one", set.length < 2);
  }
  document.addEventListener("click", e => {
    const a = e.target.closest(".car a, .mos a, .pgrid a, a.big"); if (!a || !/\.(mp4|jpe?g|png|webp)$/i.test(a.getAttribute("href"))) return;
    e.preventDefault(); const g = a.closest(".car, .mos, .pgrid"); set = g ? [...g.querySelectorAll("a")] : [a]; from = a;
    lb.classList.add("open"); show(set.indexOf(a)); lb.querySelector(".x").focus({ preventScroll: true });
  });
  const close = () => { lb.classList.remove("open"); slot.replaceChildren(); if (from) from.focus({ preventScroll: true }); };
  lb.addEventListener("click", e => { if (e.target.closest(".p")) show(i - 1); else if (e.target.closest(".n")) show(i + 1); else if (!e.target.closest("video")) close(); });
  let x0 = null; lb.addEventListener("touchstart", e => x0 = e.touches.length === 1 ? e.touches[0].clientX : null, { passive: true });
  lb.addEventListener("touchend", e => { if (x0 === null || set.length < 2) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 60) { e.preventDefault(); show(i + (d < 0 ? 1 : -1)); } });
  addEventListener("keydown", e => { if (!lb.classList.contains("open")) return; if (e.key === "Escape") close(); if (e.key === "ArrowLeft") show(i - 1); if (e.key === "ArrowRight") show(i + 1); });
})();
