// Footer theme song button: play/pause, progress line, pauses when the page is hidden. Never autoplays.
(() => {
  const b = document.querySelector('.song-btn');
  if (!b) return;
  const w = b.parentNode, a = w.querySelector('audio'), f = w.querySelector('.song-bar span'), n = "The Farmer's Call";
  const set = (on) => {
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', on ? 'Pause ' + n : 'Play ' + n + ', the MeatLookup theme song');
  };
  b.addEventListener('click', () => (a.paused ? a.play().catch(() => set(false)) : a.pause()));
  a.addEventListener('play', () => set(true));
  a.addEventListener('pause', () => set(false));
  a.addEventListener('timeupdate', () => { f.style.transform = 'scaleX(' + (a.currentTime / a.duration || 0) + ')'; });
  const stop = () => a.pause();
  addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
