/* Home "Where your meat comes from": hover, focus or tap a state tile to show it in the side panel.
   Mouse: hover shows, click opens the state page. Touch: a tap shows the panel (scrolled into view when it is below
   the screen), its button opens the page. Keyboard: focus shows, Enter or Space moves to the panel's button.
   Data: the JSON in #mm-data (scripts/lib/home/meatmap-parts.mjs panelData). Without JS the tiles are plain links. */
(function () {
  var grid = document.querySelector('.mm-grid'), el = document.getElementById('mm-data'), pan = document.getElementById('mm-panel');
  if (!grid || !el || !pan) return;
  var data = JSON.parse(el.textContent), def = pan.querySelector('.mm-def'), st = pan.querySelector('.mm-st');
  var q = function (k) { return st.querySelector('[data-mm="' + k + '"]'); };
  var img = st.querySelector('.mm-art'), on = null, touch = false;
  var fmt = function (n) { return n.toLocaleString('en-US'); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function show(t) {
    var c = t.getAttribute('data-c'), s = data.s[c];
    if (!s || on === t) return;
    if (on) on.classList.remove('mm-on');
    on = t; t.classList.add('mm-on');
    var slug = s[1];
    img.src = s[3] ? '/img/states/' + slug + '-800.webp' : '/img/hero-field-800.webp';
    q('name').textContent = s[0];
    q('tot').textContent = fmt(s[2]) + (s[2] === 1 ? ' USDA plant' : ' USDA plants');
    var bars = '';
    for (var i = 4; i < s.length; i += 2) {
      var a = data.a[s[i]] || [s[i], ''], n = s[i + 1], w = Math.max(2, Math.round(n / s[2] * 100));
      bars += '<li>' + (a[1] ? '<img src="' + a[1] + '" width="28" height="28" alt="">' : '<span></span>')
        + '<span class="mm-bl">' + esc(a[0]) + '</span><span class="mm-bn">' + fmt(n) + '</span>'
        + '<i aria-hidden="true"><span style="width:' + w + '%;--c:' + (a[2] || '') + '"></span></i></li>';
    }
    q('bars').innerHTML = bars;
    var go = q('go');
    go.href = '/state/' + slug + '/';
    go.textContent = 'See all ' + s[0] + ' plants';
    def.hidden = true; st.hidden = false;
  }
  var tile = function (e) { return e.target.closest && e.target.closest('a.mm-t'); };
  grid.addEventListener('pointerover', function (e) { var t = tile(e); if (t && e.pointerType === 'mouse') show(t); });
  grid.addEventListener('pointerdown', function (e) { touch = e.pointerType !== 'mouse'; });
  grid.addEventListener('focusin', function (e) { var t = tile(e); if (t) show(t); });
  grid.addEventListener('click', function (e) {
    var t = tile(e);
    if (!t || !touch) return;
    e.preventDefault(); show(t);
    var r = pan.getBoundingClientRect();
    if (r.top > innerHeight - 80 || r.bottom > innerHeight + r.height / 2) pan.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  grid.addEventListener('keydown', function (e) {
    var t = tile(e);
    if (!t || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault(); show(t); q('go').focus();
  });
})();
