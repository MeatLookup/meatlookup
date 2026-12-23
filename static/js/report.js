// "Report a problem": sends one anonymous GA4 event (EST number + reason) if analytics is on.
// No names, emails, locations or free text are collected.
(function () {
  var box = document.querySelector('[data-report]');
  if (!box) return;
  var est = box.getAttribute('data-report');
  var thanks = box.querySelector('.report-thanks');
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-reason]');
    if (!b) return;
    var reason = b.getAttribute('data-reason');
    if (typeof window.gtag === 'function') window.gtag('event', 'report_problem', { est: est, reason: reason });
    box.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
    if (thanks) thanks.hidden = false;
  });
})();
