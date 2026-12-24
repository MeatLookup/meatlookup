// State page, state + animal and special lists (scripts/lib/page-list.mjs): segmented work filter, filter pills,
// "Use my location" then "Nearest first" with a Distance column, "Showing N of M", size band counts, Save buttons
// (localStorage "ml_saved", the same list as the facility page and /saved/), CSV export of the rows shown and print.
// Rows stay in the HTML; this only hides and reorders them. The location is asked only after a tap, is used on this
// device only and is never stored or sent.
(function () {
  var table = document.querySelector('table.plist');
  if (!table) return;
  var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr[data-i]'));
  var bands = Array.prototype.slice.call(table.querySelectorAll('tbody.bd'));
  var total = rows.length;
  var countEls = document.querySelectorAll('.count-line');
  var status = document.getElementById('nearme-status');
  var sec = document.querySelector('.lst');
  var root = document.querySelector('.pp-list');
  var baseOrder = (sec && sec.getAttribute('data-order')) || 'smallest first';
  var state = { seg: '', pills: {}, near: false, located: false };
  var fmt = function (n) { return n.toLocaleString('en-US'); };
  var say = function (t) { if (status) status.textContent = t; };
  var nearBody = null;

  // Size label per row: its band's chip, else its own size chip (lists not grouped by band).
  rows.forEach(function (r) {
    r._tb = r.parentNode;
    var c = (r._tb.classList.contains('bd') && r._tb.querySelector('tr.band .chip')) || r.querySelector('.chip.sz');
    r._sz = c ? c.textContent.trim() : '';
  });

  function km(a, b, c, d) {
    var R = 6371, t = Math.PI / 180;
    var dLat = (c - a) * t, dLon = (d - b) * t;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a * t) * Math.cos(c * t) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function show(r) {
    var w = r.getAttribute('data-work') || '';
    if (state.seg === 's' && w.indexOf('s') === -1) return false;
    if (state.seg === 'p' && (w.indexOf('s') !== -1 || w.indexOf('p') === -1)) return false;
    if (state.pills['very-small'] && r.getAttribute('data-size') !== 'v') return false;
    if (state.pills.custom && !r.hasAttribute('data-custom')) return false;
    if (state.pills.rel && !r.hasAttribute('data-rel')) return false;
    return true;
  }
  function apply() {
    var n = 0;
    rows.forEach(function (r) { var ok = show(r); r.hidden = !ok; if (ok) n++; });
    bands.forEach(function (b) {
      var k = 0;
      rows.forEach(function (r) { if (r._tb === b && !r.hidden) k++; });
      var el = b.querySelector('.bn');
      if (el) el.textContent = fmt(k) + (k === 1 ? ' plant' : ' plants');
      b.hidden = state.near || k === 0;
    });
    var txt = 'Showing ' + fmt(n) + ' of ' + fmt(total) + ' · ' + (state.near ? 'nearest first' : baseOrder);
    countEls.forEach(function (el) { el.textContent = txt; });
  }
  function order() {
    var list = rows.slice();
    if (state.near) {
      list.sort(function (a, b) { return a._mi - b._mi; });
      if (!nearBody) { nearBody = document.createElement('tbody'); table.appendChild(nearBody); }
      list.forEach(function (r) { nearBody.appendChild(r); });
      return;
    }
    list.sort(function (a, b) { return a.getAttribute('data-i') - b.getAttribute('data-i'); });
    list.forEach(function (r) { r._tb.appendChild(r); });
  }

  var segs = document.querySelectorAll('[data-seg]');
  segs.forEach(function (b) {
    b.addEventListener('click', function () {
      segs.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      state.seg = b.getAttribute('data-seg');
      apply();
    });
  });

  document.querySelectorAll('[data-pill]').forEach(function (b) {
    var key = b.getAttribute('data-pill');
    if (key === 'near' && !navigator.geolocation) { b.hidden = true; return; }
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      if (key !== 'near') { b.setAttribute('aria-pressed', String(on)); state.pills[key] = on; apply(); return; }
      if (state.located) { b.setAttribute('aria-pressed', String(on)); state.near = on; order(); apply(); return; }
      say('Finding your location...');
      navigator.geolocation.getCurrentPosition(function (pos) {
        var lat = pos.coords.latitude, lon = pos.coords.longitude;
        rows.forEach(function (r) {
          var la = parseFloat(r.getAttribute('data-lat')), lo = parseFloat(r.getAttribute('data-lon'));
          var mi = isFinite(la) && isFinite(lo) ? km(lat, lon, la, lo) * 0.621371 : Infinity;
          r._mi = mi;
          var c = r.querySelector('.c-dist');
          if (!c) { c = document.createElement('td'); c.className = 'c-dist'; r.appendChild(c); }
          c.textContent = isFinite(mi) ? (mi < 10 ? mi.toFixed(1) : fmt(Math.round(mi))) + ' mi' : 'Not known';
        });
        table.querySelectorAll('.c-dist').forEach(function (c) { c.hidden = false; });
        table.classList.add('has-dist');
        table.querySelectorAll('tr.band th').forEach(function (th) { th.colSpan = 6; });
        var lbl = b.querySelector('span');
        if (lbl) lbl.textContent = 'Nearest first';
        b.setAttribute('aria-pressed', 'true');
        state.located = true; state.near = true;
        order(); apply();
        say('Sorted by straight-line distance from you. Your location stays on this device.');
      }, function () {
        say('Location not available. The list keeps its order.');
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    });
  });

  // Save: one button per row, the same localStorage list ("ml_saved" = [{k, n, c, u}], newest first) the facility
  // page writes and /saved/ reads. Stays on this device; nothing is sent.
  var KEY = 'ml_saved';
  var readSaved = function () { try { var l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  var canSave = (function () { try { localStorage.setItem('ml_t', '1'); localStorage.removeItem('ml_t'); return true; } catch (e) { return false; } })();
  if (canSave) {
    var st = (root && root.getAttribute('data-st')) || '';
    var btns = [];
    rows.forEach(function (r) {
      var cell = r.querySelector('.c-save'), a = r.querySelector('a.fac');
      if (!cell || !a) return;
      var u = a.getAttribute('href'), m = /^\/est\/([a-z0-9]+)\/$/.exec(u);
      if (!m) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'sv';
      b._k = m[1]; b._u = u; b._n = a.textContent; b._c = [((r.querySelector('.ci') || {}).textContent || ''), r.getAttribute('data-st') || st].filter(Boolean).join(', ');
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
  var txt = function (r, sel) { var el = r.querySelector(sel); return el ? el.textContent.trim() : ''; };
  var exp = document.getElementById('export-csv');
  if (exp && window.Blob && window.URL && URL.createObjectURL) {
    exp.hidden = false;
    exp.addEventListener('click', function () {
      var q = function (v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      // National lists (rows with a state name, /imports/) add a State column after City.
      var hasSt = !!table.querySelector('.stn');
      var out = [['EST number', 'Facility', 'City'].concat(hasSt ? ['State'] : []).concat(['County', 'Size', 'Slaughter', 'Processing', 'Custom-exempt', 'Phone', 'Miles']).join(',')];
      Array.prototype.forEach.call(table.querySelectorAll('tbody tr[data-i]'), function (r) {
        if (r.hidden) return;
        var w = r.getAttribute('data-work') || '';
        var ph = r.querySelector('.c-phone a');
        out.push([txt(r, '.est'), txt(r, 'a.fac'), txt(r, '.ci')].concat(hasSt ? [txt(r, '.stn')] : []).concat([txt(r, '.co'), r._sz,
          w.indexOf('s') !== -1 ? 'yes' : '', w.indexOf('p') !== -1 ? 'yes' : '', r.hasAttribute('data-custom') ? 'yes' : '',
          ph ? ph.textContent : '', state.near && isFinite(r._mi) ? r._mi.toFixed(1) : '']).map(q).join(','));
      });
      var name = (root && root.getAttribute('data-csv')) || ((root && root.getAttribute('data-state')) || 'state') + '-' + ((root && root.getAttribute('data-animal')) || 'list') + '-processors.csv';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([out.join('\r\n') + '\r\n'], { type: 'text/csv' }));
      a.download = name.toLowerCase().replace(/\s+/g, '-');
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
  }
  var pr = document.getElementById('print-list');
  if (pr && window.print) { pr.hidden = false; pr.addEventListener('click', function () { window.print(); }); }
  apply();
})();
