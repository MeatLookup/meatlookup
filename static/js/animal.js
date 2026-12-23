// /animal/<slug>/: "A to Z" / "Most plants" sort of the state rows already on the page. Without JS: A to Z.
(function () {
  var body = document.getElementById('an-rows');
  if (!body) return;
  var rows = Array.prototype.slice.call(body.children);
  var btns = Array.prototype.slice.call(document.querySelectorAll('.an-sb'));
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var by = b.getAttribute('data-sort');
      btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      rows.slice().sort(function (x, y) {
        var a = x.getAttribute('data-name'), c = y.getAttribute('data-name');
        if (by === 'n') { var d = +y.getAttribute('data-n') - +x.getAttribute('data-n'); if (d) return d; }
        return a.localeCompare(c);
      }).forEach(function (r) { body.appendChild(r); });
    });
  });
})();
