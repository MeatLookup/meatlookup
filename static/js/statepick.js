/* Home finder state picker: our own panel instead of the browser's <select> list (owner, 2026-12-23).
   Phones: a bottom sheet; from 900px: a popover under the field. The native selects stay in the page (hidden) and
   stay the source of truth: a pick sets them and fires "change", so search-main.js updates the Find buttons. */
(function () {
  var form = document.getElementById('processor-finder') || document.querySelector('form[data-statepick]'); // home finder, or the booking help page
  if (!form || !window.HTMLDialogElement) return;
  var sels = form.querySelectorAll('[data-finder-state]'), src = sels[0];
  if (!src) return;
  var fold = function (s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  var items = [].map.call(src.options, function (o) { return { v: o.value, t: o.text, n: o.dataset.n || '', st: fold(o.dataset.st || ''), k: fold(o.text) }; });
  var wide = matchMedia('(min-width: 900px)');
  var chev = '<svg class="row-chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m1 1 6 6-6 6"/></svg>';
  var name = function () { return src.selectedIndex >= 0 ? src.options[src.selectedIndex].text : 'Choose'; };
  var mk = function (cls, html) { var b = document.createElement('button'); b.type = 'button'; b.className = cls; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false'); b.innerHTML = html; b.addEventListener('click', function () { open(b); }); return b; };
  // Phone row ("State  Alabama >") and desktop field; both say "State" to screen readers.
  var row = form.querySelector('.finder-state');
  var bm = mk('row row-sep sp-row', '<span class="row-main"><span class="row-title">State</span></span><span class="row-val" data-sp-v></span>' + chev);
  var bd = mk('sp-field', '<span class="sr-only">State: </span><span data-sp-v></span>' + chev);
  var ds = form.querySelector('.finder-desk select');
  if (row) row.after(bm);
  if (ds) ds.after(bd);
  form.classList.add('sp-on');
  var sync = function () { form.querySelectorAll('[data-sp-v]').forEach(function (e) { e.textContent = name(); }); };
  sels.forEach(function (s) { s.addEventListener('change', sync); });
  sync();

  var dlg = document.createElement('dialog');
  dlg.className = 'sp';
  dlg.setAttribute('aria-labelledby', 'sp-h');
  dlg.innerHTML = '<div class="sp-in"><div class="sp-top"><h2 id="sp-h">Choose a state</h2><button type="button" class="sp-x" aria-label="Close"><svg viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="m2 2 10 10M12 2 2 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>'
    + '<input class="sp-q" type="text" role="combobox" aria-label="Search states" placeholder="Search states" aria-expanded="true" aria-controls="sp-list" aria-autocomplete="list" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done">'
    + '<ul class="sp-list" id="sp-list" role="listbox" aria-label="States and territories"></ul><p class="sp-none" hidden>No state or territory matches.</p></div>';
  document.body.appendChild(dlg);
  var q = dlg.querySelector('.sp-q'), list = dlg.querySelector('.sp-list'), none = dlg.querySelector('.sp-none'), x = dlg.querySelector('.sp-x');
  list.innerHTML = items.map(function (it, i) {
    return '<li role="option" id="sp-o' + i + '" data-v="' + it.v + '"><span class="sp-t">' + it.t.replace(/</g, '&lt;') + '</span><span class="sp-n" aria-label="' + it.n + ' facilities">' + it.n + '</span><svg class="sp-ck" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m3 8.5 3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></li>';
  }).join('');
  var opts = [].slice.call(list.children), act = -1, opener = null;
  var shown = function () { return opts.filter(function (o) { return !o.hidden; }); };
  var setAct = function (o) {
    opts.forEach(function (e) { e.classList.remove('sp-act'); });
    act = o ? opts.indexOf(o) : -1;
    if (o) { o.classList.add('sp-act'); q.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({ block: 'nearest' }); } else q.removeAttribute('aria-activedescendant');
  };
  var filter = function () {
    var f = fold(q.value.trim());
    opts.forEach(function (o, i) { var it = items[i]; o.hidden = !!f && it.k.indexOf(f) < 0 && it.st !== f; });
    var s = shown(); none.hidden = s.length > 0;
    setAct(f ? s[0] : null);
  };
  var place = function () {
    if (!opener) return;
    var st = dlg.style;
    if (!wide.matches) { st.top = st.left = st.width = st.maxHeight = st.height = ''; return; }
    var r = opener.getBoundingClientRect(), below = innerHeight - r.bottom - 16, above = r.top - 16, h = Math.min(380, Math.max(below, above));
    st.width = Math.max(r.width, 340) + 'px';
    st.left = Math.max(8, Math.min(r.left, innerWidth - Math.max(r.width, 340) - 8)) + 'px';
    st.maxHeight = st.height = h + 'px';
    st.top = (below >= 280 || below >= above ? r.bottom + 6 : r.top - 6 - h) + 'px';
  };
  function open(b) {
    opener = b; b.setAttribute('aria-expanded', 'true');
    dlg.classList.toggle('sp-pop', wide.matches);
    q.value = ''; filter();
    opts.forEach(function (o) { o.setAttribute('aria-selected', String(o.dataset.v === src.value)); });
    dlg.showModal(); place();
    var cur = list.querySelector('[aria-selected=true]');
    if (cur) setAct(cur);
    q.focus();
  }
  var shut = function () { if (dlg.open) dlg.close(); };
  dlg.addEventListener('close', function () { if (opener) { opener.setAttribute('aria-expanded', 'false'); opener.focus(); opener = null; } });
  var pick = function (o) {
    if (!o) return;
    sels.forEach(function (s) { s.value = o.dataset.v; });
    src.dispatchEvent(new Event('change', { bubbles: true }));
    shut();
  };
  q.addEventListener('input', filter);
  q.addEventListener('keydown', function (e) {
    var s = shown(), i = s.indexOf(opts[act]);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (s.length) setAct(s[e.key === 'ArrowDown' ? Math.min(i + 1, s.length - 1) : Math.max(i - 1, 0)]); }
    else if (e.key === 'Home' && !q.value) { e.preventDefault(); setAct(s[0]); }
    else if (e.key === 'End' && !q.value) { e.preventDefault(); setAct(s[s.length - 1]); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(opts[act] || (s.length === 1 ? s[0] : null)); }
  });
  // Tab stays inside the panel: the close button and the search box.
  dlg.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') return;
    e.preventDefault(); (document.activeElement === q ? x : q).focus();
  });
  list.addEventListener('click', function (e) { var o = e.target.closest('[role=option]'); if (o) pick(o); });
  x.addEventListener('click', shut);
  // A tap outside the panel lands on the dialog itself (its backdrop).
  dlg.addEventListener('click', function (e) { if (e.target === dlg) shut(); });
  addEventListener('resize', function () { if (dlg.open) { dlg.classList.toggle('sp-pop', wide.matches); place(); } });
  addEventListener('scroll', function () { if (dlg.open) place(); }, { passive: true });
})();
