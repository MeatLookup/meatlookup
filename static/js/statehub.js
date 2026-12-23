// /state/ hub: the "Type a state" box (filters the 56 states and territories, Enter or a pick opens the state page)
// and "Use my location" (asks only after a tap, then opens the state of the nearest active plant). The location
// never leaves the device: the script downloads the same static point list for everyone and compares on the phone.
(function () {
  var input = document.getElementById('shq');
  var list = document.getElementById('shq-list');
  var form = input && input.form;
  var status = document.getElementById('shb-status');
  if (!input || !list || !form) return;
  var opts = Array.prototype.slice.call(list.querySelectorAll('[role=option]'));
  var none = document.createElement('li');
  none.className = 'shq-none'; none.setAttribute('role', 'presentation'); none.hidden = true;
  none.textContent = 'No state matches. The A to Z list is below.';
  list.appendChild(none);
  var active = null;
  function fold(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').trim(); }
  opts.forEach(function (o) { o._n = fold(o.firstChild.textContent); o._c = o.getAttribute('data-st').toLowerCase(); });
  function visible() { return opts.filter(function (o) { return !o.hidden; }); }
  function setActive(o) {
    if (active) active.setAttribute('aria-selected', 'false');
    active = o || null;
    if (active) { active.setAttribute('aria-selected', 'true'); input.setAttribute('aria-activedescendant', active.id); active.scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  }
  function open() { list.hidden = false; input.setAttribute('aria-expanded', 'true'); }
  function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); setActive(null); }
  function filter() {
    var q = fold(input.value);
    opts.forEach(function (o) {
      o.hidden = !!q && !(o._n.indexOf(q) === 0 || o._n.indexOf(' ' + q) > -1 || o._c === q);
    });
    var v = visible();
    none.hidden = v.length > 0;
    setActive(q ? v[0] : null);
    open();
  }
  function go(o) {
    if (!o) return;
    input.value = o.firstChild.textContent;
    close();
    location.href = '/state/' + o.getAttribute('data-slug') + '/';
  }
  input.addEventListener('input', filter);
  input.addEventListener('focus', filter);
  input.addEventListener('blur', function () { setTimeout(function () { if (document.activeElement !== input) close(); }, 120); });
  input.addEventListener('keydown', function (e) {
    var v = visible(), i = active ? v.indexOf(active) : -1;
    if (e.key === 'ArrowDown') { e.preventDefault(); if (list.hidden) filter(); setActive(v[Math.min(i + 1, v.length - 1)]); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(v[Math.max(i - 1, 0)]); }
    else if (e.key === 'Home' && !list.hidden && active) { e.preventDefault(); setActive(v[0]); }
    else if (e.key === 'End' && !list.hidden && active) { e.preventDefault(); setActive(v[v.length - 1]); }
    else if (e.key === 'Escape') { if (!list.hidden) { e.preventDefault(); close(); } }
  });
  list.addEventListener('mousedown', function (e) { e.preventDefault(); });
  list.addEventListener('click', function (e) { var o = e.target.closest('[role=option]'); if (o) go(o); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var v = fold(input.value) ? visible() : [];
    if (active || v.length) go(active || v[0]);
    else if (status) status.textContent = fold(input.value) ? 'No state matches "' + input.value + '". The A to Z list is below.' : 'Type a state name, for example Alabama.';
  });
  document.addEventListener('click', function (e) { if (!form.contains(e.target)) close(); });

  var btn = document.getElementById('shb-loc');
  if (!btn) return;
  if (!navigator.geolocation || !window.fetch) { btn.hidden = true; return; }
  function miles(a, b, c, d) {
    var r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2);
    return 2 * 3958.8 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y));
  }
  function done(msg) { btn.removeAttribute('aria-busy'); if (status) status.textContent = msg; }
  btn.addEventListener('click', function () {
    if (btn.getAttribute('aria-busy')) return;
    btn.setAttribute('aria-busy', 'true');
    if (status) status.textContent = 'Finding your location. It stays on this device.';
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude, lon = pos.coords.longitude;
      fetch('/data/state-points.json').then(function (r) { return r.json(); }).then(function (pts) {
        var best = null, bestD = Infinity;
        Object.keys(pts).forEach(function (slug) {
          var a = pts[slug];
          for (var i = 0; i < a.length; i += 2) { var d = miles(lat, lon, a[i], a[i + 1]); if (d < bestD) { bestD = d; best = slug; } }
        });
        if (!best || bestD > 300) { done('No inspected plant within 300 miles of you. Pick a state below.'); return; }
        var o = document.getElementById('shq-' + best);
        done('Opening ' + (o ? o.firstChild.textContent : 'your state') + ', where the nearest plant is.');
        location.href = '/state/' + best + '/';
      }).catch(function () { done('Could not load the plant list. Pick a state below.'); });
    }, function () {
      done('Location not available. Type a state or pick one below.');
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  });
})();
