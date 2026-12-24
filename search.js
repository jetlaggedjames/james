// Search the whole archive: projects, photos, videos, gear and pages. "/" opens it. (Try the answer to everything.)
(function () {
  const btn = document.querySelector(".find"); if (!btn) return;
  const PAGES = [
    ["About", "about.html", "james about new york rockets photography level 1"], ["Contact", "contact.html", "contact message email hire"],
    ["Work with me", "work.html", "work hire nsf press media photos portfolio resume one page"], ["What's up tonight", "sky.html", "sky tonight planets moon stars visible new york jupiter saturn mars venus"],
    ["The best 12", "best.html", "best favorite favourite top photos full screen portfolio"], ["Gear", "gear.html", "gear equipment cameras telescopes"], ["Photographs", "photos.html", "photos pictures gallery"],
    ["Videos", "flight15.html", "starship flight 15 video liftoff booster catch starbase", "VID-0001"],
  ];
  let box, input, out, items, sel = 0, last;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const script = src => new Promise(r => { const s = document.createElement("script"); s.src = src; s.onload = s.onerror = r; document.body.appendChild(s); });
  const text = async href => { try { const d = new DOMParser().parseFromString(await (await fetch(href)).text(), "text/html"); return d; } catch (e) { return null; } };

  async function load() {
    if (items) return;
    if (!window.PROJECTS) await script("projects.js?v=37");
    items = PROJECTS.map(p => ({ no: p.no, t: p.title, href: p.href, k: p.sub + " project " + STATUS[p.status], thumb: p.thumb, w: 3 }))
      .concat(PAGES.map(([t, href, k, no]) => ({ no: no || "page", t, href, k, w: 2 })))
      .concat((window.PHOTOS || []).map(p => ({ no: p.no, t: p.name, href: `photos.html?cat=${p.cat}#${p.no}`, thumb: p.thumb || (p.type === "image" ? p.src : ""),
        k: [p.cat, p.place, p.when, p.tags, p.camera, p.lens, p.settings, p.notes, "photo"].filter(Boolean).join(" "), w: 1 })));
    // tags lead to every photo that has them
    const tn = {}; (window.PHOTOS || []).forEach(p => (p.tagList || []).forEach(t => (tn[t] = tn[t] || []).push(p)));
    Object.keys(tn).forEach(t => { if (tn[t].length > 1) items.push({ no: "tag", t, n: tn[t].length, href: "photos.html?tag=" + encodeURIComponent(t), k: "photos", thumb: tn[t][0].thumb, w: 9, tag: 1 }); });
    // the words on each project page, and the gear list, come from the pages themselves
    if (!window.GEAR) await script("gear.js?v=37");
    GEAR.forEach(s => s.items.forEach(x => items.push({ no: x.no, t: x.t, k: [x.d, s.sec, "gear", ...(x.specs || []).flat()].join(" "), href: "gear.html#" + x.no, w: 2 })));
    PROJECTS.forEach(p => text(p.href).then(d => { const m = d && d.querySelector("main"); if (m) { items.find(x => x.href === p.href).body = m.textContent.replace(/\s+/g, " "); draw(); } }));
  }
  function find(q) {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return items.map(x => {
      const t = x.t.toLowerCase(), n = x.no.toLowerCase(), k = (x.k || "").toLowerCase(), b = (x.body || "").toLowerCase();
      let s = 0;
      for (const w of words) {
        const v = n === w || n.endsWith("-" + w.padStart(4, "0")) && /^\d+$/.test(w) ? 9 : n.includes(w) ? 7 : t.startsWith(w) || t.includes(" " + w) ? 8 : t.includes(w) ? 5 : (" " + k).includes(" " + w) ? 3 : b.includes(w) ? 2 : 0;
        if (!v) return null;
        s += v;
      }
      if (x.tag && t === words.join(" ")) s += 6;
      return { x, s: s * 10 + x.w };
    }).filter(Boolean).sort((a, b) => b.s - a.s || a.x.no.localeCompare(b.x.no)).slice(0, 24).map(r => r.x);
  }
  const mark = (s, q) => { let h = esc(s); q.split(/\s+/).filter(w => w.length > 1).forEach(w => { h = h.replace(new RegExp("(" + esc(w).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")(?![^<]*>)", "ig"), "<mark>$1</mark>"); }); return h; };
  function draw() {
    if (!box || !box.classList.contains("open")) return;
    const q = input.value.trim();
    if (q === "42") { location.href = "dontpanic.html"; return; }
    if (!q) { out.innerHTML = `<p class="hint">Try <button type="button">Saturn</button> <button type="button">liftoff</button> <button type="button">PRJ-0005</button> <button type="button">Teensy</button></p>`; return; }
    const r = items ? find(q) : [];
    sel = Math.min(sel, Math.max(0, r.length - 1));
    out.innerHTML = r.length ? r.map((x, i) => `<a href="${esc(x.href)}" class="${i === sel ? "on" : ""}">${x.thumb ? `<img src="${esc(x.thumb)}" alt="" loading="lazy">` : "<i></i>"}<span class="no">${esc(x.no)}</span><span class="t">${mark(x.t, q)}${x.n ? ` <em>${x.n} photos</em>` : ""}</span></a>`).join("")
      : `<p class="hint">Nothing filed under “${esc(q)}”.</p>`;
  }
  function open() {
    if (!box) {
      box = document.createElement("div"); box.className = "finder"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Search the archive");
      box.innerHTML = `<div class="fcard"><div class="fline"><span aria-hidden="true">find:</span><input type="text" inputmode="search" enterkeyhint="go" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Search the archive"><button type="button" aria-label="Close">✕</button></div><div class="fout"></div></div>`;
      document.body.appendChild(box);
      input = box.querySelector("input"); out = box.querySelector(".fout");
      input.addEventListener("input", () => { sel = 0; draw(); });
      box.addEventListener("click", e => {
        if (e.target === box || e.target.closest(".fline button")) return close();
        const h = e.target.closest(".hint button"); if (h) { input.value = h.textContent; input.focus(); draw(); }
        if (e.target.closest(".fout a")) close();
      });
      input.addEventListener("keydown", e => {
        const n = out.querySelectorAll("a").length;
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (n) { sel = (sel + (e.key === "ArrowDown" ? 1 : n - 1)) % n; draw(); out.querySelector("a.on").scrollIntoView({ block: "nearest" }); } }
        if (e.key === "Enter") { const a = out.querySelector("a.on"); if (a) a.click(); }
      });
    }
    last = document.activeElement; box.classList.add("open"); input.focus(); input.select(); draw(); load().then(draw);
  }
  function close() { box.classList.remove("open"); last && last.focus && last.focus({ preventScroll: true }); }
  btn.onclick = open;
  let typed = "";
  addEventListener("keydown", e => {
    if (e.key === "Escape" && box && box.classList.contains("open")) return close();
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest("input,textarea,select,[contenteditable]")) return;
    if (e.key === "/") { e.preventDefault(); open(); }
    typed = (typed + e.key).slice(-2); if (typed === "42") location.href = "dontpanic.html";
  });
})();
