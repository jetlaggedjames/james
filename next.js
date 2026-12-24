// Countdown to the next Starship flight, from The Space Devs' Launch Library. It only ticks once a real time has been set.
(function () {
  const home = document.querySelector(".top.home"), spots = [...document.querySelectorAll("[data-next]")]; if (!spots.length && !home) return;
  // on the homepage it sits in the bottom bar, beside the Moon
  if (home) { const a = document.createElement("a"); a.className = "nextl"; a.href = "timeline.html"; a.hidden = true; a.dataset.next = "line"; spots.push(a); const put = () => document.querySelector("footer .moon").after(a); document.querySelector("footer .moon") ? put() : addEventListener("moonready", put, { once: true }); }
  // used only if the live list can't be reached (it allows a limited number of visits an hour)
  const SAVED = { name: "Starship | Starlink Group 30-1 (Starship Flight 17)", net: "2027-01-31T00:00:00Z", p: 7 };
  const KEY = "nextship", HOUR = 3600000, get = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const pick = list => list.filter(l => /starship/i.test(l.name) && new Date(l.net) > Date.now() - 2 * HOUR && !(l.status && [3, 4, 7].includes(l.status.id))).sort((a, b) => new Date(a.net) - new Date(b.net))[0];
  async function data() {
    const old = get(), fresh = old && Date.now() - old.at < (old.near ? HOUR / 4 : HOUR); if (fresh) return old.l;
    try {
      const r = await fetch("https://ll.thespacedevs.com/2.3.0/launches/upcoming/?search=starship&limit=6&mode=list&format=json"); if (!r.ok) throw 0;
      const l = pick((await r.json()).results); if (!l) throw 0; const o = { name: l.name, net: l.net, p: l.net_precision ? l.net_precision.id : 7 };
      try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), l: o, near: new Date(l.net) - Date.now() < 48 * HOUR })); } catch (e) {} return o;
    } catch (e) { return [old && old.l, SAVED].find(l => l && new Date(l.net) > Date.now() - 2 * HOUR) || null; }
  }
  data().then(l => {
    if (!l) return; const n = (l.name.match(/flight\s+(\d+)/i) || [])[1], title = n ? "Flight " + n : l.name.replace(/^starship\s*\|\s*/i, ""), T = new Date(l.net), p = l.p, two = x => String(x).padStart(2, "0");
    const month = T.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }), date = T.toLocaleDateString("en-US", Object.assign({ month: "long", day: "numeric" }, p <= 2 ? {} : { timeZone: "UTC" }));
    const when = p <= 2 ? `${date}, ${T.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZoneName: "short" })}` : p <= 5 ? date + ", time not set" : p === 6 ? "week of " + date : p === 7 ? month + ", day not set" : "sometime in " + T.getUTCFullYear();
    spots.forEach(el => {
      const big = el.dataset.next === "big"; el.hidden = false;
      el.innerHTML = big ? `<div class="nx"><h2>Next: Starship ${title}</h2><p>${when}</p></div><div class="nclock" role="timer" aria-label="${when}">${["days", "hours", "minutes", "seconds"].map(u => `<div><b>??</b><span>${u}</span></div>`).join("")}</div>` : `next Starship<br><b>${title}, <span class="nt">${p === 7 ? T.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }) : p <= 6 ? T.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: p <= 2 ? undefined : "UTC" }) : T.getUTCFullYear()}</span></b>`;
    });
    const B = spots.flatMap(e => [...e.querySelectorAll(".nclock b")]), S = spots.flatMap(e => [...e.querySelectorAll(".nt")]);
    const tick = () => {
      const s = (T - Date.now()) / 1000, a = Math.abs(s) | 0, v = [a / 86400 | 0, (a / 3600 | 0) % 24, (a / 60 | 0) % 60, a % 60].map(two);
      if (p <= 2) { B.forEach((b, i) => { b.textContent = v[i % 4]; }); S.forEach(e => e.textContent = `T${s > 0 ? "−" : "+"}${+v[0] ? +v[0] + "d " : ""}${v[1]}:${v[2]}${+v[0] ? "" : ":" + v[3]}`); }
      else if (p <= 5) B.forEach((b, i) => { if (i % 4 === 0) b.textContent = v[0]; });
    };
    tick(); if (p <= 5) setInterval(tick, 1000);
    // no firm time yet: the digits keep guessing
    if (p > 2 && motionOK() && B.length) setInterval(() => B.forEach((b, i) => { if (p <= 5 && i % 4 === 0) return; b.textContent = [0, 1].map(() => "?#%*+=:-"[Math.random() * 9 | 0]).join(""); }), 130);
  });
})();
