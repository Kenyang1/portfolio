(() => {
  const copy = document.querySelector('#copy-ai');
  const prompt = document.querySelector('#ai-question');
  const status = document.querySelector('#ai-status');
  if (copy && navigator.clipboard && window.isSecureContext) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(prompt.textContent);
        status.textContent = 'Prompt copied.';
      } catch {
        status.textContent = 'Select the prompt above to copy it.';
      }
    });
  }
  const deck = document.querySelector('.photo-deck');
  if (deck) {
    const gallery = deck.closest('.photo-gallery');
    const status = gallery.querySelector('[role="status"]');
    const cards = [...deck.querySelectorAll('.photo-card')];
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let first = 0, busy = false, gesture;
    const front = () => cards[first];
    const paint = (outgoing) => {
      cards.forEach((card, index) => {
        const depth = (index - first + cards.length) % cards.length;
        card.hidden = depth > 2 && card !== outgoing;
        card.dataset.depth = depth;
        if (depth === 0) card.removeAttribute('aria-hidden');
        else card.setAttribute('aria-hidden', 'true');
      });
      status.textContent = 'Photo ' + (first + 1) + ' of ' + cards.length;
    };
    function resetDrag(snap = false) {
      const g = gesture;
      if (!g) return;
      gesture = undefined;
      g.card.classList.remove('is-dragging');
      if (snap) void g.card.offsetWidth;
      g.card.style.transform = '';
      if (deck.hasPointerCapture(g.id)) deck.releasePointerCapture(g.id);
      return g;
    }
    async function sendToBack(direction = 1) {
      if (busy || cards.length < 2) return;
      busy = true;
      const card = front();
      const current = getComputedStyle(card).transform;
      resetDrag();
      if (!reducedMotion.matches && typeof card.animate === 'function') {
        const distance = Math.min(200, deck.clientWidth * .67);
        card.classList.add('is-outgoing');
        const fly = card.animate([
          { transform: current === 'none' ? 'translateX(0)' : current, opacity: 1 },
          { transform: 'translate(' + (direction * distance * .73) + 'px, 8px) rotate(' + (direction * 13) + 'deg) scale(.97)', opacity: .95, offset: .55 },
          { transform: 'translate(' + (direction * distance) + 'px, 18px) rotate(' + (direction * 19) + 'deg) scale(.92)', opacity: 0 }
        ], { duration: 440, easing: 'cubic-bezier(.22,.7,.22,1)', fill: 'forwards' });
        // Bring the next card forward as the top card leaves, not afterward.
        first = (first + 1) % cards.length;
        paint(card);
        try { await fly.finished; } catch {}
        card.hidden = true;
        card.classList.remove('is-outgoing');
        fly.cancel();
      } else {
        first = (first + 1) % cards.length;
        paint();
      }
      busy = false;
    }
    deck.addEventListener('pointerdown', (e) => {
      if (busy || gesture || !e.isPrimary || e.button !== 0 || !front().contains(e.target)) return;
      gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, card: front() };
      deck.setPointerCapture(e.pointerId);
    });
    deck.addEventListener('pointermove', (e) => {
      const g = gesture;
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.dragging) {
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { resetDrag(); return; }
        if (Math.abs(dx) < 8) return;
        g.dragging = true;
        g.card.classList.add('is-dragging');
      }
      const x = Math.sign(dx) * Math.min(175, Math.abs(dx) * .78);
      if (!reducedMotion.matches) g.card.style.transform = 'translate(' + x + 'px, 0) rotate(' + (x * .065) + 'deg)';
    });
    deck.addEventListener('pointerup', (e) => {
      const g = gesture;
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (Math.abs(dx) >= Math.min(60, deck.clientWidth * .2) && Math.abs(dx) > Math.abs(dy)) {
        void sendToBack(Math.sign(dx));
      } else resetDrag(true);
    });
    for (const type of ['pointercancel', 'lostpointercapture']) {
      deck.addEventListener(type, (e) => {
        if (e.pointerId === gesture?.id) resetDrag(true);
      });
    }
    deck.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      void sendToBack(e.key === 'ArrowLeft' ? -1 : 1);
    });
    paint();
    deck.classList.add('is-ready');
  }
  if (!('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Keep the infinite project slides together so the loop cannot blink.
  const targets = [...document.querySelectorAll('[data-reveal], .about-panel, .skills-grid > *, .career-entry, #project-carousel')];
  for (const el of targets) el.setAttribute('data-reveal', '');
  let observer;
  function syncMotion() {
    observer?.disconnect();
    document.documentElement.classList.toggle('can-reveal', !reduced.matches);
    for (const el of targets) el.classList.remove('is-out');
    if (reduced.matches) return;
    observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        target.classList.toggle('is-out', !isIntersecting);
      }
    }, { rootMargin: '0px 0px -4% 0px' });
    for (const el of targets) observer.observe(el);
  }
  syncMotion();
  reduced.addEventListener('change', syncMotion);
})();
