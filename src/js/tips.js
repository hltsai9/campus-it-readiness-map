// ---- names for icons: what an icon does shows when the pointer or the keyboard is on it, and on a touch screen while it is held
// or just after a tap. The name itself is data-tip="…". The question marks (data-read) show their text on a press too. ----
(function () {
  if (typeof document === 'undefined' || !document.addEventListener) return;
  var tip = null, at = null, wait = 0, held = false, SEL = '[data-tip]';
  var box = function () { if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); } if (!tip.isConnected) document.body.appendChild(tip); return tip; };
  var hide = function () { clearTimeout(wait); at = null; if (tip) tip.hidden = true; };
  var show = function (e) {
    var t = e.getAttribute('data-tip'); if (!t || !e.isConnected) return hide();
    clearTimeout(wait); var b = box(); at = e; b.textContent = t; b.hidden = false;
    var r = e.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, W = window.innerWidth, x = r.left + r.width / 2 - w / 2, y = r.bottom + 7;
    if (e.closest('.rail')) { x = r.right + 8; y = r.top + r.height / 2 - h / 2; }
    else if (e.closest('.brctl .strip') && W > 900) { x = r.left - w - 8; y = r.top + r.height / 2 - h / 2; }
    else if (e.classList.contains('brow')) { x = r.left - w - 6; y = r.top + 10; }
    else if (y + h > window.innerHeight - 4) y = r.top - h - 7;
    b.style.left = Math.round(Math.max(6, Math.min(x, W - w - 6))) + 'px'; b.style.top = Math.round(Math.max(4, y)) + 'px';
  };
  var of = function (e) { return e.target && e.target.closest ? e.target.closest(SEL) : null; };
  document.addEventListener('pointerover', function (e) { if (e.pointerType === 'touch') return; var b = of(e); if (b === at) return; hide(); if (b) { at = b; wait = setTimeout(show, 160, b); } });
  document.addEventListener('focusin', function (e) { var b = of(e), k = true; try { k = e.target.matches(':focus-visible'); } catch (x) {} if (b && k) show(b); });
  document.addEventListener('focusout', hide);
  document.addEventListener('pointerdown', function (e) { held = false; if (e.pointerType !== 'touch') { hide(); return; } var b = of(e); hide(); if (b) wait = setTimeout(function () { held = true; show(b); }, 450); }, true);
  ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function (e) { if (e.pointerType !== 'touch') return; clearTimeout(wait); if (held) wait = setTimeout(hide, 1800); }, true); });
  document.addEventListener('click', function (e) {
    var b = of(e);
    if (held) { held = false; if (b) { e.preventDefault(); e.stopPropagation(); } return; } // a held icon only says its name
    if (b && b.hasAttribute('data-read')) { show(b); return; }
    if (b && e.pointerType === 'touch') setTimeout(function () { if (b.isConnected && !document.querySelector('.fly')) { show(b); wait = setTimeout(hide, 1500); } }, 60); // after a tap, the name shows for a moment
  }, true);
  document.addEventListener('contextmenu', function (e) { if (held && of(e)) e.preventDefault(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, true);
})();
