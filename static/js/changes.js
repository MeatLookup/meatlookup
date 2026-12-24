// /changes/ (scripts/lib/page-changes.mjs): All / New / No longer active, search, state, "Showing N of M", band
// counts, Save buttons (localStorage "ml_saved", the same list as the facility page and /saved/), CSV of the rows
// shown and print. Rows stay in the HTML; this only hides them. A #new-grants or #inactive link keeps working:
// the filter never hides the band a visitor jumped to.
(function () {
  var table = document.querySelector('table.ch-list');
  if (!table) return;
  var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr[data-i]'));
  var bands = Array.prototype.slice.call(table.querySelectorAll('tbody.bd'));
  var total = rows.length;
  var count = document.getElementById('row-count');
  var none = document.getElementById('ch-none');
  var status = document.getElementById('nearme-status');
  var q = document.getElementById('ch-q');
  var sel = document.getElementById('ch-st');
  var state = { k: '', q: '', st: '' };
  var fmt = function (n) { return n.toLocaleString('en-US'); };
  var say = function (t) { if (status) status.textContent = t; };
  var norm = function (s) { return String(s || '').toLowerCase().replace(/\b(est|no)\.?\s*/g, '').replace(/\b0+(\d)/g, '$1').replace(/\s+/g, ' ').trim(); };
  rows.forEach(function (r) { r._s = norm(r.getAttribute('data-s')); r._tb = r.parentNode; });

  function apply() {
    var n = 0, words = norm(state.q).split(' ').filter(Boolean);
    rows.forEach(function (r) {
      var ok = (!state.k || r.getAttribute('data-k') === state.k) && (!state.st || r.getAttribute('data-st') === state.st) &&
        words.every(function (w) { return r._s.indexOf(w) !== -1; });
      r.hidden = !ok; if (ok) n++;
    });
    bands.forEach(function (b) {
      var k = 0;
      rows.forEach(function (r) { if (r._tb === b && !r.hidden) k++; });
      var el = b.querySelector('.bn');
      if (el) el.textContent = fmt(k) + (k === 1 ? ' plant' : ' plants');
      b.hidden = k === 0;
    });
    if (count) count.textContent = 'Showing ' + fmt(n) + ' of ' + fmt(total) + ' · newest first';
    if (none) none.hidden = n > 0;
  }

  var segs = document.querySelectorAll('[data-ck]');
  var setSeg = function (k) {
    segs.forEach(function (x) { x.setAttribute('aria-pressed', String(x.getAttribute('data-ck') === k)); });
    state.k = k; apply();
  };
  segs.forEach(function (b) { b.addEventListener('click', function () { setSeg(b.getAttribute('data-ck')); }); });
  if (q) q.addEventListener('input', function () { state.q = q.value; apply(); });
  if (sel) sel.addEventListener('change', function () { state.st = sel.value; apply(); });
  // Jumping to a band from another page or an in-page link: show everything so the band is there.
  window.addEventListener('hashchange', function () {
    if (/^#(new|new-grants|inactive|inactive-h)$/.test(location.hash) && (state.k || state.q || state.st)) {
      state.q = ''; state.st = ''; if (q) q.value = ''; if (sel) sel.value = ''; setSeg('');
      var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView();
    }
  });

  // Save: the same localStorage list ("ml_saved" = [{k, n, c, u}], newest first) the facility page writes.
  var KEY = 'ml_saved';
  var readSaved = function () { try { var l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  var canSave = (function () { try { localStorage.setItem('ml_t', '1'); localStorage.removeItem('ml_t'); return true; } catch (e) { return false; } })();
  if (canSave) {
    var btns = [];
    rows.forEach(function (r) {
      var cell = r.querySelector('.c-save'), a = r.querySelector('a.fac');
      if (!cell || !a) return;
      var u = a.getAttribute('href'), m = /^\/est\/([a-z0-9]+)\/$/.exec(u);
      if (!m) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sv';
      b._k = m[1]; b._u = u; b._n = a.textContent;
      b._c = [((r.querySelector('.ci') || {}).textContent || ''), r.getAttribute('data-st') || ''].filter(Boolean).join(', ');
      cell.appendChild(b);
      btns.push(b);
    });
    var sync = function () {
      var keys = {};
      readSaved().forEach(function (x) { if (x) keys[x.k] = 1; });
      btns.forEach(function (b) {
        var on = !!keys[b._k];
        b.setAttribute('aria-pressed', String(on));
        b.setAttribute('aria-label', on ? b._n + ' is saved on this device. Tap to remove.' : 'Save ' + b._n + ' on this device');
      });
    };
    table.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button.sv');
      if (!b) return;
      var adding = b.getAttribute('aria-pressed') !== 'true';
      var list = readSaved().filter(function (x) { return x && x.k !== b._k; });
      if (adding) list.unshift({ k: b._k, n: b._n, c: b._c, u: b._u });
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (err) { say('This browser does not allow saving.'); return; }
      sync();
      say(adding ? b._n + ' saved on this device.' : b._n + ' removed from saved.');
    });
    window.addEventListener('storage', function (e) { if (e.key === KEY) sync(); });
    sync();
  }

  // CSV of the rows shown, made on the device from the table's own cells.
  var txt = function (r, s) { var el = r.querySelector(s); return el ? el.textContent.trim() : ''; };
  var exp = document.getElementById('export-csv');
  if (exp && window.Blob && window.URL && URL.createObjectURL) {
    exp.hidden = false;
    exp.addEventListener('click', function () {
      var c = function (v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var out = [['Change', 'Date', 'EST number', 'Facility', 'City', 'State', 'Slaughter', 'Processing', 'Phone'].join(',')];
      rows.forEach(function (r) {
        if (r.hidden) return;
        var t = r.querySelector('.c-date time'), ph = r.querySelector('.c-phone a');
        out.push([r.getAttribute('data-k') === 'n' ? 'New grant' : 'No longer active', t ? t.getAttribute('datetime') : '', txt(r, '.est'), txt(r, 'a.fac'),
          txt(r, '.ci'), r.getAttribute('data-st') || '', r.querySelector('.chip-slaughter') ? 'yes' : '', r.querySelector('.chip-processing') ? 'yes' : '',
          ph ? ph.textContent : ''].map(c).join(','));
      });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([out.join('\r\n') + '\r\n'], { type: 'text/csv' }));
      a.download = 'usda-new-and-inactive-plants.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
  }
  var pr = document.getElementById('print-list');
  if (pr && window.print) { pr.hidden = false; pr.addEventListener('click', function () { window.print(); }); }
  apply();
})();
