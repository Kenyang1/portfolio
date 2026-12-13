export function mountHeroTilt(stage) {
  if (!stage) return;
  const eligible = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let bounds;
  let frame = 0;
  let x, y;

  const reset = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    bounds = undefined;
    stage.removeAttribute('data-tilting');
    stage.style.removeProperty('--hero-rx');
    stage.style.removeProperty('--hero-ry');
  };
  const move = (event) => {
    if (!eligible.matches || event.pointerType !== 'mouse' || event.buttons) return;
    bounds ??= stage.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    x = event.clientX;
    y = event.clientY;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const normalize = (pos, start, size) => Math.max(-1, Math.min(1, 2 * (pos - start) / size - 1));
      stage.style.setProperty('--hero-rx', `${(-normalize(y, bounds.top, bounds.height) * 4).toFixed(2)}deg`);
      stage.style.setProperty('--hero-ry', `${(normalize(x, bounds.left, bounds.width) * 5).toFixed(2)}deg`);
      stage.setAttribute('data-tilting', '');
    });
  };
  // A light tilt on a tap of the artwork, never on the window's links or while scrolling.
  const artwork = stage.querySelector('.hero-art-panel');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let touchStart, touchTilt;
  if (artwork) {
    artwork.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch' || !event.isPrimary) return;
      touchStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }, { passive: true });
    artwork.addEventListener('pointercancel', () => { touchStart = undefined; });
    artwork.addEventListener('pointerup', (event) => {
      if (touchStart?.id !== event.pointerId) return;
      const delta = Math.hypot(event.clientX - touchStart.x, event.clientY - touchStart.y);
      touchStart = undefined;
      if (delta > 8 || reduced.matches || typeof artwork.animate !== 'function') return;
      touchTilt?.cancel();
      touchTilt = artwork.animate([
        { transform: 'perspective(800px) rotateX(0deg) rotateY(0deg)' },
        { transform: 'perspective(800px) rotateX(-4deg) rotateY(5deg)', offset: .36 },
        { transform: 'perspective(800px) rotateX(0deg) rotateY(0deg)' },
      ], { duration: 460, easing: 'ease-out' });
    }, { passive: true });
    reduced.addEventListener('change', () => { if (reduced.matches) touchTilt?.cancel(); });
  }
  stage.addEventListener('pointermove', move, { passive: true });
  stage.addEventListener('pointerleave', reset);
  stage.addEventListener('pointercancel', reset);
  window.addEventListener('scroll', reset, { passive: true });
  window.addEventListener('resize', reset);
  window.addEventListener('blur', reset);
  eligible.addEventListener('change', reset);
}
