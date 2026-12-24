// EST search. build-site.mjs prepends normalizeEst() from scripts/lib/est.mjs and writes /js/search.js.
// The index (/data/est-index.json) is loaded only when someone uses a search box.
// Nothing typed here is sent anywhere or logged.
(function () {
  var indexPromise = null;
  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch('/data/est-index.json').then(function (r) {
        if (!r.ok) throw new Error('index ' + r.status);
        return r.json();
      });
    }
    return indexPromise;
  }

  function info(idx, key) {
    var parts = (idx.f[key] || '').split('|');
    return { key: key, url: '/est/' + key + '/', company: parts[0], city: parts[1], state: parts[2], inactive: parts[3] === 'inactive' };
  }

  // Returns {go: url} or {list: [...]} or {none: message}
  function lookup(idx, q) {
    var raw = String(q || '').trim();
    if (!raw) return { none: 'Type the number printed near "EST." on the package.' };
    var n = normalizeEst(raw);
    if (n) {
      var cands = [];
      var order = n.prefix ? [n.prefix] : ['M', 'P', 'G', 'I', 'V'];
      for (var i = 0; i < order.length; i++) {
        var k = order[i] + n.number + n.suffix;
        if (idx.n[k]) cands.push({ est: k, fac: info(idx, idx.n[k]) });
      }
      var distinct = [];
      cands.forEach(function (c) { if (!distinct.some(function (d) { return d.fac.key === c.fac.key; })) distinct.push(c); });
      if (distinct.length === 1) return { go: distinct[0].fac.url };
      if (distinct.length > 1) return { list: distinct, title: 'Several facilities use ' + n.number + n.suffix + '. Check the letter on your package (M = meat, P = poultry, G = egg products, I = imports, V = voluntary):' };
      // Suffix typed but not found: offer the plain number; plain number not found: offer suffixed ones.
      var near = [];
      Object.keys(idx.n).forEach(function (k) {
        var m = k.match(/^([MPGIV])(\d+)([A-Z]*)$/);
        if (m && m[2] === n.number && (!n.prefix || m[1] === n.prefix) && near.length < 12) near.push({ est: k, fac: info(idx, idx.n[k]) });
      });
      if (near.length) return { list: near, title: 'No exact match for ' + raw + '. Did you mean:' };
      return { none: 'No active USDA-inspected facility uses ' + raw + '. Check the number, or the plant may have closed or changed numbers. Some packages show a state inspection number instead, which isn\'t in this USDA list.' };
    }
    // Not a number: search company names (3+ letters).
    var words = raw.toLowerCase().split(/\s+/).filter(function (w) { return w.length > 1; });
    if (raw.replace(/[^a-z]/gi, '').length >= 3) {
      var hits = [];
      Object.keys(idx.f).forEach(function (key) {
        var name = idx.f[key].toLowerCase();
        if (words.every(function (w) { return name.indexOf(w) !== -1; }) && hits.length < 25) hits.push({ est: key.toUpperCase(), fac: info(idx, key) });
      });
      if (hits.length) return { list: hits, title: 'Facilities matching "' + raw + '":' };
    }
    return { none: 'That doesn\'t look like an EST number. Try something like "EST. 1234", "P-1234" or "G1632".' };
  }

  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // v3 rows (/search/ and /404.html: results box with data-rows): the list pages' table look, a tip card when none.
  function renderRows(out, res) {
    if (res.none) {
      out.innerHTML = '<div class="mt-box ab-msg"><p class="msg">' + esc(res.none) + '</p><p class="ab-tip">Try the number exactly as printed, with its letter if there is one (M, P, G, I or V), or a few letters of the company name. <a href="/help/find-est-number/">Where is the EST number?</a></p></div>';
      return;
    }
    var rows = res.list.map(function (c) {
      return '<tr><td class="c-fac"><a class="fac" href="' + c.fac.url + '">' + esc(c.fac.company) + '</a><span class="mono est">' + esc(c.est) + '</span></td><td class="c-city">' + esc([c.fac.city, c.fac.state].filter(Boolean).join(', ')) + '</td><td class="c-work">' + (c.fac.inactive ? '<span class="chip chip-processing">No longer active</span>' : '<span class="chip chip-exempt">Active</span>') + '</td></tr>';
    }).join('');
    out.innerHTML = '<p class="ab-count">' + esc(res.title) + '</p><div class="group list-wrap"><table class="plist ab-plist ab-sres"><caption class="sr-only">Search results</caption><thead><tr><th scope="col">Facility</th><th scope="col">City</th><th scope="col">Status</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
  }

  function render(out, res) {
    if (!out) return;
    if (out.hasAttribute('data-rows')) { renderRows(out, res); return; }
    if (res.none) { out.innerHTML = '<p class="msg">' + esc(res.none) + '</p>'; return; }
    var html = '<p>' + esc(res.title) + '</p><ul>';
    res.list.forEach(function (c) {
      html += '<li><a href="' + c.fac.url + '"><strong>' + esc(c.est) + '</strong>: ' + esc(c.fac.company) + '</a> <span class="muted">' + esc(c.fac.city) + ', ' + esc(c.fac.state) + (c.fac.inactive ? ' · no longer active' : '') + '</span></li>';
    });
    out.innerHTML = html + '</ul>';
  }

  function resultsFor(form) {
    var id = form.getAttribute('data-results');
    var out = id && document.getElementById(id);
    if (!out) {
      out = document.getElementById('search-results');
    }
    return out;
  }

  function run(form, q) {
    var out = resultsFor(form);
    return loadIndex().then(function (idx) {
      var res = lookup(idx, q);
      if (res.go) { location.href = res.go; return; }
      if (!out) { location.href = '/search/?q=' + encodeURIComponent(q); return; }
      render(out, res);
    }).catch(function () {
      if (out) out.innerHTML = '<p class="msg">Search is unavailable right now. Browse <a href="/state/">by state</a> instead.</p>';
    });
  }

  document.querySelectorAll('form[data-est-search]').forEach(function (form) {
    var input = form.querySelector('input[name=q]');
    if (input) input.addEventListener('focus', loadIndex, { once: true });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      run(form, input ? input.value : '');
    });
  });

  // /search/?q=... page
  var page = document.getElementById('search-page');
  if (page) {
    var q = new URLSearchParams(location.search).get('q') || '';
    var box = document.getElementById('q');
    if (box) box.value = q;
    if (q) run(page, q);
  }

  // Farmer door on the home page: animal (segmented) + state -> /state/<slug>/<animal>/
  var finder = document.getElementById('processor-finder');
  if (finder) {
    var selects = finder.querySelectorAll('[data-finder-state]');
    var label = finder.querySelector('[data-finder-label]');
    var longBtn = finder.querySelector('[data-finder-long]');
    var shortBtn = finder.querySelector('[data-finder-short]');
    var picked = function () { var a = finder.querySelector('input[name=animal]:checked'); return a ? a.value : ''; };
    var animalName = function () { var a = finder.querySelector('input[name=animal]:checked'); return a ? a.parentNode.textContent.trim().toLowerCase() : ''; };
    var stateVal = function () { return selects.length ? selects[0].value : ''; };
    var update = function () {
      var sel = selects[0], name = sel && sel.value ? sel.options[sel.selectedIndex].text : '';
      if (label) label.textContent = name || 'Choose';
      if (longBtn) longBtn.textContent = name ? 'Find ' + animalName() + ' processors in ' + name : 'Choose a state';
      if (shortBtn) shortBtn.textContent = 'Find ' + animalName();
    };
    selects.forEach(function (s) {
      s.addEventListener('change', function () { selects.forEach(function (o) { o.value = s.value; }); update(); });
    });
    finder.addEventListener('change', function (e) { if (e.target.name === 'animal') update(); });
    // /?animal=<slug>#finder (from the home animal list) preselects that animal and the state picker.
    var want = new URLSearchParams(location.search).get('animal');
    var wantInput = want && finder.querySelector('input[name=animal][value="' + want.replace(/[^a-z-]/g, '') + '"]');
    if (wantInput) wantInput.checked = true;
    update();
    // The animal row slides sideways when narrow: fade the edge with more, keep the picked animal in view
    // (scrollLeft on the row only, so the page never moves).
    var seg = finder.querySelector('.seg');
    if (seg) {
      var edges = function () {
        var max = seg.scrollWidth - seg.clientWidth;
        seg.classList.toggle('seg-more-l', seg.scrollLeft > 1);
        seg.classList.toggle('seg-more-r', max - seg.scrollLeft > 1);
      };
      var reveal = function () {
        var a = finder.querySelector('input[name=animal]:checked');
        if (!a) return;
        var r = seg.getBoundingClientRect(), b = a.parentNode.getBoundingClientRect(), pad = 28;
        if (b.left < r.left + pad) seg.scrollLeft -= r.left + pad - b.left;
        else if (b.right > r.right - pad) seg.scrollLeft += b.right - (r.right - pad);
        edges();
      };
      seg.addEventListener('scroll', edges, { passive: true });
      seg.addEventListener('change', reveal);
      window.addEventListener('resize', reveal);
      reveal();
    }
    finder.addEventListener('submit', function (e) {
      e.preventDefault();
      var st = stateVal(), an = picked();
      if (!st) { (selects[0].offsetParent ? selects[0] : selects[selects.length - 1]).focus(); return; }
      location.href = '/state/' + st + '/' + (an ? an + '/' : '');
    });
  }
})();
