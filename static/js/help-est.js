// /help/find-est-number/: "Where to look, tap a number". Without JS the three markers are links to the three
// explanations, all shown as a list. Here each marker becomes a button (aria-expanded, aria-controls) that shows
// its explanation; the others are hidden (kept in the same grid cell, so the panel never changes height).
(function () {
  var tips = document.getElementById('he-tips');
  if (!tips) return;
  var links = Array.prototype.slice.call(document.querySelectorAll('a.he-mk'));
  var btns = links.map(function (a) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = a.className;
    b.setAttribute('data-n', a.getAttribute('data-n'));
    b.setAttribute('aria-controls', 'he-tip-' + a.getAttribute('data-n'));
    b.innerHTML = a.innerHTML;
    a.parentNode.replaceChild(b, a);
    return b;
  });
  function show(n) {
    btns.forEach(function (b) { b.setAttribute('aria-expanded', String(b.getAttribute('data-n') === n)); });
    Array.prototype.forEach.call(tips.children, function (li) {
      var on = li.id === 'he-tip-' + n;
      li.classList.toggle('on', on);
      if (on) li.removeAttribute('aria-hidden'); else li.setAttribute('aria-hidden', 'true');
    });
  }
  btns.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-n')); }); });
  show('1');
})();
