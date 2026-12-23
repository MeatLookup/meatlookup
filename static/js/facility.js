// Facility page: Share (system share sheet, else copy the link) and Save (this device only).
// Saved facilities: localStorage "ml_saved" = [{k, n, c, u}] newest first (read by /saved/). Nothing is sent anywhere.
(function () {
  var status = document.querySelector('[data-share-status]');
  function say(t) { if (status) status.textContent = t; }

  document.querySelectorAll('[data-share]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (navigator.share) { navigator.share({ title: document.title, url: location.href }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { say('Link copied.'); }, function () { say('Copy this link: ' + location.href); });
      else say('Copy this link: ' + location.href);
    });
  });

  var KEY = 'ml_saved';
  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function write(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
  var btns = document.querySelectorAll('[data-save]');
  if (!btns.length) return;
  var k = btns[0].getAttribute('data-save');
  function sync() {
    var on = read().some(function (x) { return x.k === k; });
    btns.forEach(function (b) {
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? 'Saved on this device. Tap to remove.' : 'Save this facility on this device');
      var l = b.querySelector('[data-save-label]');
      if (l) l.textContent = on ? 'Saved' : 'Save';
    });
  }
  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      var adding = b.getAttribute('aria-pressed') !== 'true';
      var list = read().filter(function (x) { return x.k !== k; });
      if (adding) list.unshift({ k: k, n: b.getAttribute('data-name'), c: b.getAttribute('data-city'), u: location.pathname });
      if (!write(list)) { say('This browser does not allow saving.'); return; }
      sync();
      say(adding ? 'Saved on this device.' : 'Removed from saved.');
    });
  });
  sync();
})();
