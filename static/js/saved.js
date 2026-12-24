// Saved plants (the /saved/ page, aboutv3 2026-12-23). Reads localStorage "ml_saved" = [{k, n, c, u}], newest first,
// written by the bookmark on facility pages and the Save buttons on processor lists. Draws the rows in the list pages
// v3 table look (Facility + EST, City, Phone pill, Save toggle). The phone is not stored, so it is read from the
// plant's own page on this site (same origin, the contact row's tel: link). Stays on this device; nothing is sent.
(function () {
  // Runs inline (page-about.mjs), so the table or the empty card is drawn before the first paint.
  var wrap = document.getElementById('saved-list');
  var empty = document.getElementById('saved-empty');
  var count = document.getElementById('saved-count');
  if (!wrap) return;
  var KEY = 'ml_saved';
  var tbody = wrap.querySelector('tbody');
  function read() {
    var l = [];
    try { l = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { l = []; }
    if (!Array.isArray(l)) l = [];
    return l.filter(function (x) { return x && typeof x.u === 'string' && /^\/est\/[a-z0-9]+\/$/.test(x.u); });
  }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var items = read();
  if (!items.length) { if (empty) empty.hidden = false; return; }
  var say = function (t) { if (count) count.textContent = t; };
  var total = function () {
    var n = read().length;
    say(n === 0 ? 'Nothing saved now. Tap a bookmark to save a plant again.' : n + (n === 1 ? ' saved plant' : ' saved plants') + ' on this device');
  };
  tbody.innerHTML = items.map(function (x) {
    return '<tr data-k="' + esc(x.k) + '"><td class="c-fac"><a class="fac" href="' + x.u + '">' + esc(x.n) + '</a><span class="mono est">' + esc(String(x.k || '').toUpperCase()) + '</span></td>' +
      '<td class="c-city">' + esc(x.c) + '</td><td class="c-phone"><a class="tel ab-wait" aria-hidden="true">Loading phone</a></td><td class="c-save"><button type="button" class="sv" aria-pressed="true"></button></td></tr>';
  }).join('');
  wrap.hidden = false;
  if (count) count.hidden = false;
  if (empty) empty.hidden = true;
  total();

  var byK = {};
  items.forEach(function (x) { byK[x.k] = x; });
  var sync = function () {
    var on = {};
    read().forEach(function (x) { on[x.k] = 1; });
    tbody.querySelectorAll('tr').forEach(function (r) {
      var k = r.getAttribute('data-k'), b = r.querySelector('button.sv'), n = byK[k].n;
      b.setAttribute('aria-pressed', String(!!on[k]));
      b.setAttribute('aria-label', on[k] ? n + ' is saved on this device. Tap to remove.' : 'Save ' + n + ' on this device again');
    });
  };
  sync();
  tbody.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button.sv');
    if (!b) return;
    var k = b.closest('tr').getAttribute('data-k'), x = byK[k];
    var adding = b.getAttribute('aria-pressed') !== 'true';
    var list = read().filter(function (y) { return y.k !== k; });
    if (adding) list.unshift({ k: x.k, n: x.n, c: x.c, u: x.u });
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (err) { say('This browser does not allow saving.'); return; }
    sync();
    say(adding ? x.n + ' saved again.' : x.n + ' removed from saved. Tap the bookmark to undo.');
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { sync(); total(); } });

  // Phone pills: from each plant's page (the contact row), a few at a time.
  var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
  var next = 0;
  function phone(r) {
    var cell = r.querySelector('.c-phone'), u = byK[r.getAttribute('data-k')].u;
    return fetch(u).then(function (res) { if (!res.ok) throw new Error(res.status); return res.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var a = doc.querySelector('a.fx-acc[href^="tel:"], a.fx-btn-main[href^="tel:"]');
      cell.innerHTML = a ? '<a class="tel" href="' + esc(a.getAttribute('href')) + '">' + esc(a.textContent.trim()) + '</a>' : '<span class="muted">No phone listed</span>';
    }).catch(function () { cell.innerHTML = '<span class="muted">Phone on the plant page</span>'; });
  }
  function worker() { if (next >= rows.length) return null; return phone(rows[next++]).then(worker); }
  for (var i = 0; i < 4; i++) worker();
})();
