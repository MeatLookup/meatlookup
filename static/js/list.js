// State + animal list: segmented work filter, filter pills, "Nearest first", CSV export.
// Rows stay in the HTML; this only hides and reorders them. Location is asked only after a tap on
// "Nearest first" and never leaves the device (same rule as nearme.js).
(function () {
  var table = document.querySelector('table.plist');
  if (!table) return;
  var tbody = table.tBodies[0];
  var rows = Array.prototype.slice.call(tbody.rows);
  var total = rows.length;
  var countEls = document.querySelectorAll('.count-line');
  var status = document.getElementById('nearme-status');
  var state = { seg: '', pills: {}, near: false };

  function km(a, b, c, d) {
    var R = 6371, t = Math.PI / 180;
    var dLat = (c - a) * t, dLon = (d - b) * t;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a * t) * Math.cos(c * t) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  function show(r) {
    var w = ' ' + (r.getAttribute('data-work') || '') + ' ';
    if (state.seg === 'slaughter' && w.indexOf(' slaughter ') === -1) return false;
    if (state.seg === 'processing' && w.indexOf(' slaughter ') !== -1) return false;
    if (state.pills['very-small'] && r.getAttribute('data-size') !== 'very-small') return false;
    if (state.pills.custom && !r.hasAttribute('data-custom')) return false;
    if (state.pills.rel && !r.hasAttribute('data-rel')) return false;
    return true;
  }
  function apply() {
    var n = 0;
    rows.forEach(function (r) { var ok = show(r); r.hidden = !ok; if (ok) n++; });
    var txt = 'Showing ' + n + ' of ' + total + ' · ' + (state.near ? 'nearest first' : 'smallest first');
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
      if (!on) { b.setAttribute('aria-pressed', 'false'); state.near = false; order(); apply(); if (status) status.textContent = ''; return; }
      if (status) status.textContent = 'Finding your location...';
      navigator.geolocation.getCurrentPosition(function (pos) {
        var lat = pos.coords.latitude, lon = pos.coords.longitude;
        rows.forEach(function (r) {
          var la = parseFloat(r.getAttribute('data-lat')), lo = parseFloat(r.getAttribute('data-lon'));
          var mi = isFinite(la) && isFinite(lo) ? km(lat, lon, la, lo) * 0.621371 : Infinity;
          r._mi = mi;
          r.querySelector('.c-dist').textContent = isFinite(mi) ? (mi < 10 ? mi.toFixed(1) : Math.round(mi)) + ' mi' : 'Not known';
        });
        table.querySelectorAll('.c-dist').forEach(function (c) { c.hidden = false; });
        table.classList.add('has-dist');
        b.setAttribute('aria-pressed', 'true');
        state.near = true;
        order(); apply();
        if (status) status.textContent = 'Sorted by straight-line distance from you. Your location stays on this device.';
      }, function () {
        if (status) status.textContent = 'Location not available. The list stays sorted by size.';
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    });
  });

  // CSV of the rows shown, made on the device from the table's own data.
  var exp = document.getElementById('export-csv');
  if (exp && window.Blob && window.URL && URL.createObjectURL) {
    exp.hidden = false;
    exp.addEventListener('click', function () {
      var q = function (v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var out = [['EST number', 'Facility', 'City', 'County', 'Size', 'Work', 'Custom-exempt', 'Phone', 'Miles'].join(',')];
      Array.prototype.forEach.call(tbody.rows, function (r) {
        if (r.hidden) return;
        out.push([r.getAttribute('data-est'), r.querySelector('a.fac').textContent, r.getAttribute('data-city'), r.getAttribute('data-county'), r.getAttribute('data-sizelabel'),
          (r.getAttribute('data-work') || '').split(' ').filter(Boolean).join(' and '), r.hasAttribute('data-custom') ? 'yes' : '', r.getAttribute('data-phone'),
          state.near && isFinite(r._mi) ? r._mi.toFixed(1) : ''].map(q).join(','));
      });
      var root = document.querySelector('.pp-list');
      var name = ((root && root.getAttribute('data-state')) || 'state') + '-' + ((root && root.getAttribute('data-animal')) || 'animal') + '-processors.csv';
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([out.join('\r\n') + '\r\n'], { type: 'text/csv' }));
      a.download = name.toLowerCase().replace(/\s+/g, '-');
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
  }
  apply();
})();
