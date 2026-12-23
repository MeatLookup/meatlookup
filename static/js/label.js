/* Home "How to read a meat label": numbered markers and list titles open one explanation at a time.
   Without JS the markers are links to the explanations, which are all shown. */
(function () {
  var sec = document.getElementById('label');
  if (!sec) return;
  var pins = sec.querySelectorAll('.lbl-pin');
  var items = sec.querySelectorAll('.lbl-item');
  var heads = [];

  function setOpen(idx, focusPin) {
    for (var i = 0; i < items.length; i++) {
      var on = i === idx;
      items[i].classList.toggle('open', on);
      pins[i].setAttribute('aria-expanded', on ? 'true' : 'false');
      pins[i].classList.toggle('on', on);
      heads[i].setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    if (focusPin != null && pins[focusPin]) pins[focusPin].focus();
  }

  function toggle(i) {
    var isOpen = items[i].classList.contains('open');
    setOpen(isOpen ? -1 : i);
    if (!isOpen && items[i].getBoundingClientRect().bottom > window.innerHeight) {
      items[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  for (var i = 0; i < items.length; i++) {
    (function (i) {
      var h = items[i].querySelector('.lbl-t');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lbl-q';
      b.setAttribute('aria-controls', 'lbl-' + (i + 1) + '-a');
      while (h.firstChild) b.appendChild(h.firstChild);
      h.appendChild(b);
      b.addEventListener('click', function () { toggle(i); });
      heads.push(b);
      var pin = pins[i];
      pin.setAttribute('role', 'button');
      pin.addEventListener('click', function (e) { e.preventDefault(); toggle(i); });
      pin.addEventListener('keydown', function (e) {
        if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); toggle(i); }
      });
    })(i);
  }
  sec.classList.add('lbl-js');
  setOpen(0);

  var go = sec.querySelector('[data-est-focus]');
  if (go) go.addEventListener('click', function (e) {
    var ids = ['home-qd', 'home-q'];
    for (var k = 0; k < ids.length; k++) {
      var el = document.getElementById(ids[k]);
      if (el && el.offsetParent !== null) {
        e.preventDefault();
        el.scrollIntoView({ block: 'center' });
        el.focus({ preventScroll: true });
        return;
      }
    }
  });
})();
