// Saved facilities (the /saved/ page). Reads localStorage "ml_saved" = [{k, n, c, u}], newest first.
// Written by the bookmark button on facility pages. Stays on this device; nothing is sent.
(function () {
  var list = document.getElementById('saved-list');
  var empty = document.getElementById('saved-empty');
  if (!list) return;
  var items = [];
  try { items = JSON.parse(localStorage.getItem('ml_saved') || '[]'); } catch (e) { items = []; }
  if (!Array.isArray(items)) items = [];
  items = items.filter(function (x) { return x && typeof x.u === 'string' && /^\/est\/[a-z0-9]+\/$/.test(x.u); });
  if (!items.length) return;
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var chev = '<svg class="row-chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m1 1 6 6-6 6"/></svg>';
  list.innerHTML = items.map(function (x) {
    return '<a class="row" href="' + x.u + '"><span class="row-main"><span class="row-title">' + esc(x.n) + '</span><span class="row-sub">' + esc(x.c) + '</span></span><span class="row-val mono">' + esc(String(x.k || '').toUpperCase()) + '</span>' + chev + '</a>';
  }).join('');
  list.hidden = false;
  if (empty) empty.hidden = true;
})();
