// "Sort by distance": asks for location only after a tap, sorts the table on the phone.
// The location never leaves the device: nothing is sent or stored.
(function () {
  var btn = document.getElementById('nearme');
  var table = document.querySelector('table[data-sortable-distance]');
  if (!btn || !table || !navigator.geolocation) { if (btn) btn.hidden = true; return; }
  var status = document.getElementById('nearme-status');
  function km(a, b, c, d) {
    var R = 6371, toR = Math.PI / 180;
    var dLat = (c - a) * toR, dLon = (d - b) * toR;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a * toR) * Math.cos(c * toR) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  btn.addEventListener('click', function () {
    if (status) status.textContent = 'Finding your location…';
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude, lon = pos.coords.longitude;
      var tbody = table.tBodies[0];
      var rows = Array.prototype.slice.call(tbody.rows);
      var head = table.tHead.rows[0];
      if (!head.querySelector('.dist-h')) {
        var th = document.createElement('th'); th.className = 'dist-h num'; th.textContent = 'Miles';
        head.insertBefore(th, head.firstChild);
      }
      rows.forEach(function (r) {
        var la = parseFloat(r.getAttribute('data-lat')), lo = parseFloat(r.getAttribute('data-lon'));
        var miles = isFinite(la) && isFinite(lo) ? km(lat, lon, la, lo) * 0.621371 : Infinity;
        r._d = miles;
        var cell = r.querySelector('.dist');
        if (!cell) { cell = document.createElement('td'); cell.className = 'dist num'; r.insertBefore(cell, r.firstChild); }
        cell.textContent = isFinite(miles) ? (miles < 10 ? miles.toFixed(1) : Math.round(miles)) : 'n/a';
      });
      rows.sort(function (a, b) { return a._d - b._d; }).forEach(function (r) { tbody.appendChild(r); });
      if (status) status.textContent = 'Sorted by straight-line distance from you. Your location stays on this device.';
    }, function () {
      if (status) status.textContent = 'Location not available. The list stays sorted by size.';
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
  });
})();
