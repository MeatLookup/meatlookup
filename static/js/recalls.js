// /recalls/ and /recalls/<year>/: filter chips (All / Active / Class I / Alerts) and the search box filter the rows
// already on the page. Without JS the full list shows and the search form goes to /search/ (plant lookup).
(function () {
  var rows = document.getElementById('rc-rows');
  if (!rows) return;
  var items = Array.prototype.slice.call(rows.children);
  var q = document.getElementById('rc-q');
  var count = document.getElementById('rc-count');
  var none = document.getElementById('rc-none');
  var btns = Array.prototype.slice.call(document.querySelectorAll('.rc-f'));
  var scope = count ? count.getAttribute('data-scope') : '';
  var filter = '';
  var fmt = function (n) { return n.toLocaleString('en-US'); };
  function apply() {
    var words = (q ? q.value : '').toLowerCase().replace(/[^a-z0-9&.\- ]+/g, ' ').split(/\s+/).filter(function (w) { return w && !/^(est\.?|no\.?|number|#)$/.test(w); });
    var shown = 0;
    items.forEach(function (li) {
      var ok = !filter || (filter === 'active' ? li.hasAttribute('data-a') : li.getAttribute('data-k') === filter);
      if (ok && words.length) {
        var s = li.getAttribute('data-s') || '';
        for (var i = 0; i < words.length; i++) {
          var w = words[i].replace(/^0+(?=\d)/, '');
          if (s.indexOf(w) < 0) { ok = false; break; }
        }
      }
      li.hidden = !ok;
      if (ok) shown++;
    });
    if (count) count.textContent = 'Showing ' + fmt(shown) + ' of ' + fmt(items.length) + ' ' + scope + ' · newest first';
    if (none) none.hidden = shown > 0;
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      filter = b.getAttribute('data-f') || '';
      btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      apply();
    });
  });
  if (q) {
    q.addEventListener('input', apply);
    q.form.addEventListener('submit', function (e) { e.preventDefault(); apply(); rows.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  }
})();
