// Theme song: every .song-btn toggles the one .song-audio. Never autoplays; pauses when hidden.
(() => {
  const a = document.querySelector('.song-audio');
  if (!a) return;
  const bs = document.querySelectorAll('.song-btn'), fs = document.querySelectorAll('.song-bar span'), n = "The Farmer's Call";
  const set = (on) => bs.forEach((b) => {
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', on ? 'Pause ' + n : 'Play ' + n + ', the MeatLookup theme song');
  });
  bs.forEach((b) => b.addEventListener('click', () => (a.paused ? a.play().catch(() => set(false)) : a.pause())));
  a.addEventListener('play', () => set(true));
  a.addEventListener('pause', () => set(false));
  a.addEventListener('timeupdate', () => fs.forEach((f) => { f.style.transform = 'scaleX(' + (a.currentTime / a.duration || 0) + ')'; }));
  const stop = () => a.pause();
  addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
})();
