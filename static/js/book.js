/* Booking help page (/help/book-a-usda-processor/): the finder button follows the animal and state and only links
   to list pages that exist; checklist ticks saved on this device; "Print the call sheet" prints only that sheet.
   Without JS the form submits to /state/, the checklist is a plain list and the print button stays hidden. */
(function () {
  var form = document.getElementById('bk-find');
  if (!form) return;
  var sel = form.querySelector('select'), go = form.querySelector('[data-bk-go]'), miss = form.querySelector('[data-bk-miss]');
  var cust = document.querySelector('[data-bk-custom]');
  var animal = function () { return form.querySelector('input[name=animal]:checked'); };
  var target = function () {
    var o = sel.options[sel.selectedIndex], a = animal(), slug = a ? a.value : '';
    var has = (o.dataset.a || '').split(' ').indexOf(slug) >= 0;
    return { o: o, has: has, name: a ? a.parentNode.textContent.trim().toLowerCase() : '', url: '/state/' + o.value + '/' + (has ? slug + '/' : '') };
  };
  var update = function () {
    var t = target();
    go.textContent = t.has ? 'Find ' + t.name + ' plants' : 'See all ' + t.o.text + ' plants';
    miss.textContent = t.has ? '' : 'No USDA-inspected ' + t.name + ' plants are listed in ' + t.o.text + '.';
    if (cust) {
      cust.href = t.o.dataset.c ? '/state/' + t.o.value + '/custom/' : '/state/';
      cust.textContent = t.o.dataset.c ? 'Custom-exempt plants in ' + t.o.text : 'Custom-exempt plants by state';
    }
  };
  form.addEventListener('change', update);
  // On narrow screens the animal row slides sideways: keep the picked animal in view (row only, never the page).
  var seg = form.querySelector('.bk-seg');
  form.addEventListener('change', function (e) {
    if (e.target.name !== 'animal' || !seg) return;
    var r = seg.getBoundingClientRect(), l = e.target.parentNode.getBoundingClientRect();
    if (l.left < r.left) seg.scrollLeft -= r.left - l.left;
    else if (l.right > r.right) seg.scrollLeft += l.right - r.right;
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); location.href = target().url; });
  update();

  // Checklist
  var KEY = 'ml_book_checks', boxes = [].slice.call(document.querySelectorAll('.bk-cb')), n = document.querySelector('[data-bk-n]');
  var saved = [];
  try { saved = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { saved = []; }
  var count = function () { n.textContent = boxes.filter(function (b) { return b.checked; }).length; };
  boxes.forEach(function (b) {
    b.checked = saved.indexOf(b.dataset.bkId) >= 0;
    b.addEventListener('change', function () {
      var on = boxes.filter(function (x) { return x.checked; }).map(function (x) { return x.dataset.bkId; });
      try { localStorage.setItem(KEY, JSON.stringify(on)); } catch (e) { /* private mode: ticks last for this visit */ }
      count();
    });
  });
  count();
  document.documentElement.classList.add('bk-on');

  // Print the call sheet: a copy at the end of <body>; print CSS shows only that copy while body has .bk-print.
  var btn = document.querySelector('[data-bk-print]'), sheet = document.getElementById('call-sheet');
  if (btn && sheet && window.print) {
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var old = document.querySelector('.bk-printout');
      if (old) old.remove();
      var c = document.createElement('div');
      c.className = 'bk-printout';
      c.innerHTML = '<p class="bk-printout-h">MeatLookup · meatlookup.com/help/book-a-usda-processor/</p>' + sheet.innerHTML;
      c.querySelectorAll('[id]').forEach(function (e) { e.removeAttribute('id'); });
      var p = c.querySelector('.bk-print-p');
      if (p) p.remove();
      document.body.appendChild(c);
      document.body.classList.add('bk-print');
      window.print();
    });
    addEventListener('afterprint', function () { document.body.classList.remove('bk-print'); });
  }
})();
