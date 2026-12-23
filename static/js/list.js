// State page, state + animal and special lists (scripts/lib/page-list.mjs): segmented work filter, filter pills,
// "Use my location" then "Nearest first" with a Distance column, "Showing N of M", CSV export of the rows shown and
// print. Rows stay in the HTML; this only hides and reorders them. The location is asked only after a tap, is used
// on this device only and is never stored or sent.
(function () {
  var table = document.querySelector('table.plist');
  if (!table) return;
  var tbody = table.tBodies[0];
  var rows = Array.prototype.slice.call(tbody.rows);
  var total = rows.length;
  var countEls = document.querySelectorAll('.count-line');
  var status = document.getElementById('nearme-status');
  var sec = document.querySelector('.lst');
  var baseOrder = (sec && sec.getAttribute('data-order')) || 'smallest first';
  var state = { seg: '', pills: {}, near: false, located: false };
  var fmt = function (n) { return n.toLocaleString('en-US'); };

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
    var txt = 'Showing ' + fmt(n) + ' of ' + fmt(total) + ' · ' + (state.near ? 'nearest first' : baseOrder);
    countEls.forEach(function (el) { el.textContent = txt; });
  }
  function order() {
    var list = rows.slice();
    if (state.near) list.sort(function (a, b) { return a._mi - b._mi; });
    else list.sort(function (a, b) { return a.getAttribute('data-i') - b.getAttribute('data-i'); });
    list.forEach(function (r) { tbody.appendChild(r); });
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
      if (status) status.textContent = 'Finding your location...';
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
        var lbl = b.querySelector('span');
        if (lbl) lbl.textContent = 'Nearest first';
        b.setAttribute('aria-pressed', 'true');
        state.located = true; state.near = true;
        order(); apply();
        if (status) status.textContent = 'Sorted by straight-line distance from you. Your location stays on this device.';
      }, function () {
        if (status) status.textContent = 'Location not available. The list keeps its order.';
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    });
  });

  // CSV of the rows shown, made on the device from the table's own cells.
  var txt = function (r, sel) { var el = r.querySelector(sel); return el ? el.textContent.trim() : ''; };
  var exp = document.getElementById('export-csv');
  if (exp && window.Blob && window.URL && URL.createObjectURL) {
    exp.hidden = false;
    exp.addEventListener('click', function () {
      var q = function (v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var out = [['EST number', 'Facility', 'City', 'County', 'Size', 'Slaughter', 'Processing', 'Custom-exempt', 'Phone', 'Miles'].join(',')];
      Array.prototype.forEach.call(tbody.rows, function (r) {
        if (r.hidden) return;
        var w = r.getAttribute('data-work') || '';
        var ph = r.querySelector('.c-phone a');
        out.push([txt(r, '.est'), txt(r, 'a.fac'), txt(r, '.ci'), txt(r, '.co'), txt(r, '.c-tags .chip'),
          w.indexOf('s') !== -1 ? 'yes' : '', w.indexOf('p') !== -1 ? 'yes' : '', r.hasAttribute('data-custom') ? 'yes' : '',
          ph ? ph.textContent : '', state.near && isFinite(r._mi) ? r._mi.toFixed(1) : ''].map(q).join(','));
      });
      var root = document.querySelector('.pp-list');
      var name = ((root && root.getAttribute('data-state')) || 'state') + '-' + ((root && root.getAttribute('data-animal')) || 'list') + '-processors.csv';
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
