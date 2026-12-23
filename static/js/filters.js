// Chip filters: hide table rows that don't match. Every row stays in the HTML (for search engines and print).
(function () {
  var table = document.querySelector('table[data-filterable]');
  if (!table) return;
  var groups = document.querySelectorAll('[data-filter-group]');
  var countEl = document.getElementById('row-count');
  var state = {};
  function apply() {
    var shown = 0;
    Array.prototype.forEach.call(table.tBodies[0].rows, function (r) {
      var ok = Object.keys(state).every(function (attr) {
        var want = state[attr];
        if (!want) return true;
        return (' ' + (r.getAttribute('data-' + attr) || '') + ' ').indexOf(' ' + want + ' ') !== -1;
      });
      r.hidden = !ok;
      if (ok) shown++;
    });
    if (countEl) countEl.textContent = shown + ' shown';
  }
  groups.forEach(function (g) {
    var attr = g.getAttribute('data-filter-group');
    g.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-value]');
      if (!b) return;
      g.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      state[attr] = b.getAttribute('data-value');
      apply();
    });
  });
})();
