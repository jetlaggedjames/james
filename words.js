// James's own words. Text put in here replaces the placeholder text on the page (or adds to it, where there is none).
// Easiest way to fill these in: open write.html, answer what you like, tap "copy my answers" and send them to Claude.
// Blank lines separate paragraphs.
window.WORDS = {
};
document.querySelectorAll("[data-words]").forEach(el => {
  const t = WORDS[el.dataset.words]; if (t && el.matches("p")) el.textContent = t.trim(); else if (t) { el.replaceChildren(...t.trim().split(/\n\s*\n/).map(s => Object.assign(document.createElement("p"), { textContent: s.trim() }))); }
  el.hidden = !el.textContent.trim();
});
