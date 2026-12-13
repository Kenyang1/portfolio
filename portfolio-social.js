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
    const compactDeck = matchMedia('(max-width: 710px), (pointer: coarse)');
    let first = 0, busy = false, gesture;
    const front = () => cards[first];
    const changingPack = () => gallery.classList.contains('is-opening') || gallery.classList.contains('is-closing');
    const preloadNextFaces = (ordered = cards, start = first) => {
      for (let n = 0; n < Math.min(4, ordered.length); n++) {
        const image = ordered[(start + n) % ordered.length]?.querySelector('img');
        if (!image) continue;
        image.loading = 'eager';
        if (typeof image.decode === 'function') void image.decode().catch(() => {});
      }
    };
    const paint = (outgoing) => {
      cards.forEach((card, index) => {
        const depth = (index - first + cards.length) % cards.length;
        card.hidden = depth > 2 && card !== outgoing;
        card.dataset.depth = depth;
        if (depth === 0) card.removeAttribute('aria-hidden');
        else card.setAttribute('aria-hidden', 'true');
      });
      if (gallery.classList.contains('has-open-pack')) preloadNextFaces();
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
      if (busy || cards.length < 2 || changingPack()) return;
      busy = true;
      const card = front();
      const current = getComputedStyle(card).transform;
      resetDrag();
      if (!reducedMotion.matches && typeof card.animate === 'function') {
        const compact = compactDeck.matches;
        const distance = compact ? Math.min(112, deck.clientWidth * .38) : Math.min(200, deck.clientWidth * .67);
        const turn = compact ? 10 : 19;
        card.classList.add('is-outgoing');
        const fly = card.animate([
          { transform: current === 'none' ? 'translateX(0)' : current, opacity: 1 },
          { transform: 'translate(' + (direction * distance * .73) + 'px, 8px) rotate(' + (direction * turn * .69) + 'deg) scale(.97)', opacity: .95, offset: .55 },
          { transform: 'translate(' + (direction * distance) + 'px, 18px) rotate(' + (direction * turn) + 'deg) scale(.92)', opacity: 0 }
        ], { duration: compact ? 350 : 440, easing: 'cubic-bezier(.22,.7,.22,1)', fill: 'forwards' });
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
      if (busy || changingPack() || gesture || !e.isPrimary || e.button !== 0 || !front().contains(e.target)) return;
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
      const dragLimit = compactDeck.matches ? Math.min(92, deck.clientWidth * .3) : 175;
      const x = Math.sign(dx) * Math.min(dragLimit, Math.abs(dx) * .78);
      if (!reducedMotion.matches) g.card.style.transform = 'translate(' + x + 'px, 0) rotate(' + (x * .065) + 'deg)';
    });
    deck.addEventListener('pointerup', (e) => {
      const g = gesture;
      if (!g || e.pointerId !== g.id) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (Math.abs(dx) >= Math.min(60, deck.clientWidth * .2) && Math.abs(dx) > Math.abs(dy)) {
        void sendToBack(Math.sign(dx));
      } else if (!g.dragging && Math.hypot(dx, dy) < 8 && front().contains(document.elementFromPoint(e.clientX, e.clientY))) {
        void sendToBack();
      } else resetDrag(true);
    });
    for (const type of ['pointercancel', 'lostpointercapture']) {
      deck.addEventListener(type, (e) => {
        if (e.pointerId === gesture?.id) resetDrag(true);
      });
    }
    deck.addEventListener('keydown', (e) => {
      if (!['ArrowLeft','ArrowRight','Enter',' '].includes(e.key)) return;
      e.preventDefault();
      void sendToBack(e.key === 'ArrowLeft' ? -1 : 1);
    });
    const pack = gallery.querySelector('.photo-pack-trigger');
    const drawer = gallery.querySelector('.photo-pack-cards');
    const shuffle = gallery.querySelector('.photo-pack-shuffle');
    const close = gallery.querySelector('.photo-pack-close');
    if (pack && drawer && shuffle && close) {
      let removeFoil, resealTimer;
      const seal = pack.querySelector('.photo-pack-seal');
      const controls = drawer.querySelector('.photo-pack-controls');
      const finishOpen = () => {
        clearTimeout(removeFoil);
        if (!gallery.classList.contains('is-opening')) return;
        pack.hidden = true;
        gallery.classList.remove('is-opening');
      };
      controls?.addEventListener('animationend', (event) => {
        if (event.animationName === 'photo-controls-in') finishOpen();
      });
      const finishClose = () => {
        clearTimeout(resealTimer);
        if (!gallery.classList.contains('is-closing')) return;
        drawer.hidden = true;
        gallery.classList.remove('is-closing', 'has-open-pack');
        pack.inert = false;
        pack.focus({ preventScroll: true });
      };
      seal?.addEventListener('animationend', (event) => {
        if (event.animationName === 'photo-seal-close') finishClose();
      });
      reducedMotion.addEventListener('change', (event) => {
        if (event.matches) { finishOpen(); finishClose(); }
      });
      pack.hidden = false;
      drawer.hidden = true;
      shuffle.hidden = false;
      close.hidden = false;
      const clearPointerOpen = () => deck.removeAttribute('data-opened-by-pointer');
      deck.addEventListener('keydown', clearPointerOpen);
      deck.addEventListener('blur', clearPointerOpen);
      pack.addEventListener('click', (event) => {
        if (!drawer.hidden) return;
        drawer.hidden = false;
        gallery.classList.add('has-open-pack');
        preloadNextFaces();
        deck.toggleAttribute('data-opened-by-pointer', event.detail > 0);
        deck.focus({ preventScroll: true });
        if (reducedMotion.matches) pack.hidden = true;
        else {
          gallery.classList.add('is-opening');
          removeFoil = setTimeout(finishOpen, 1100);
        }
      });
      close.addEventListener('click', () => {
        if (busy || changingPack() || drawer.hidden) return;
        resetDrag();
        if (reducedMotion.matches) {
          drawer.hidden = true;
          gallery.classList.remove('has-open-pack');
          pack.hidden = false;
          pack.focus({ preventScroll: true });
          return;
        }
        gallery.classList.add('is-closing');
        pack.inert = true;
        pack.hidden = false;
        resealTimer = setTimeout(finishClose, 950);
      });
      shuffle.addEventListener('click', async () => {
        if (busy || changingPack() || cards.length < 2) return;
        busy = true;
        const old = front();
        resetDrag();
        const shuffled = cards.slice();
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        if (shuffled[0] === old) [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
        // Start loading the next faces while the current deck is moving.
        preloadNextFaces(shuffled, 0);
        const reorder = () => {
          cards.splice(0, cards.length, ...shuffled);
          first = 0;
          paint();
          status.textContent = 'Shuffled. Photo 1 of ' + cards.length;
        };
        const visuallyShuffle = !reducedMotion.matches && typeof deck.animate === 'function';
        if (!visuallyShuffle) {
          reorder();
          busy = false;
          return;
        }
        const visible = () => [0, 1, 2].slice(0, cards.length).map(i => cards[(first + i) % cards.length]);
        const compact = compactDeck.matches;
        const fan = compact ? Math.min(deck.clientWidth * .11, 31) : Math.min(deck.clientWidth * .185, 70);
        const gathered = { transform: 'translateY(11px) scale(.92)', opacity: 0 };
        const fanOut = (i) => {
          const [x, y, turn] = [[.1, -20, 3], [.9, 7, 13], [-1, 8, -13]][i];
          return { transform: 'translate(' + (fan * x) + 'px,' + y + 'px) rotate(' + (compact ? turn * .7 : turn) + 'deg) scale(.96)', opacity: 1 };
        };
        const current = card => {
          const transform = getComputedStyle(card).transform;
          return { transform, opacity: 1 };
        };
        const finishAnimations = a => Promise.allSettled(a.map(anim => anim.finished));
        let out = [], incoming = [];
        gallery.classList.add('is-shuffling');
        try {
          out = visible().map((card, i) => card.animate(
            [{ ...current(card), easing: 'cubic-bezier(.24,.62,.3,1)' },
              { ...fanOut(i), offset: .52, easing: 'cubic-bezier(.44,0,.78,.57)' }, gathered],
            { duration: compact ? 240 : 300, fill: 'both' }
          ));
          await finishAnimations(out);
          out.forEach(anim => anim.cancel());
          reorder();
          if (!reducedMotion.matches) {
            incoming = visible().map((card, i) => card.animate(
              [{ ...gathered, easing: 'cubic-bezier(.18,.48,.32,1)' },
                { ...fanOut(i), offset: .46, opacity: .95, easing: 'cubic-bezier(.2,.72,.24,1)' },
                current(card)],
              { duration: (compact ? 315 : 390) + i * 12, fill: 'both' }
            ));
            await finishAnimations(incoming);
          }
        } finally {
          [...out, ...incoming].forEach(anim => anim.cancel());
          gallery.classList.remove('is-shuffling');
          busy = false;
        }
      });
    }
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

(() => {
  'use strict';
  const graph = document.querySelector('[data-live-contributions]');
  if (!graph) return;
  const total = graph.querySelector('.github-total strong');
  const months = graph.querySelector('.github-months');
  const svg = graph.querySelector('svg');
  const status = graph.querySelector('.github-snapshot');
  const ns = 'http://www.w3.org/2000/svg';
  const monthShort = new Intl.DateTimeFormat('en-US',{month:'short',timeZone:'UTC'});
  const monthLong = new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
  const dateFull = new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'});
  const DAY = 86_400_000;
  const REFRESH = 60 * 60 * 1000;
  const source = 'https://github-contributions-api.jogruber.de/v4/Kenyang1?y=last';
  let pending = false;
  let lastAttempt = 0;

  function render(payload) {
    const rows = payload?.contributions;
    const count = payload?.total?.lastYear;
    if (!Array.isArray(rows) || rows.length < 360 || rows.length > 380 || !Number.isSafeInteger(count) || count < 0) throw new Error('Invalid calendar');
    const data = rows.map(({date,count:daily,level}) => {
      if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isSafeInteger(daily) || daily < 0 || !Number.isInteger(level) || level < 0 || level > 4) throw new Error('Invalid day');
      const day = new Date(date + 'T00:00:00Z');
      if (!Number.isFinite(+day) || day.toISOString().slice(0,10) !== date) throw new Error('Invalid date');
      return { day, daily, level };
    }).sort((a,b) => a.day - b.day);
    if (data.some((item,i) => i > 0 && item.day - data[i-1].day !== DAY)) throw new Error('Noncontiguous days');
    const start = data[0].day;
    const end = data.at(-1).day;
    if (Math.abs(Date.now() - end.getTime()) > 4 * DAY) throw new Error('Outdated calendar');
    const startOffset = start.getUTCDay();
    const width = Math.ceil((data.length + startOffset)/7) * 12 - 2;
    const dots = document.createDocumentFragment();
    const labels = document.createDocumentFragment();
    const group = new Map();
    for (const [i,{day,daily,level}] of data.entries()) {
      const dayIndex = i + startOffset;
      const x = 12 * Math.floor(dayIndex / 7);
      const cell = document.createElementNS(ns,'rect');
      for (const [k,v] of Object.entries({x,y:12*(dayIndex%7),width:9,height:9,rx:2,class:'heat-'+level})) cell.setAttribute(k,v);
      const description = document.createElementNS(ns,'title');
      description.textContent = dateFull.format(day) + ': ' + daily + (daily === 1 ? ' contribution' : ' contributions');
      cell.append(description);
      dots.append(cell);
      const key = day.toISOString().slice(0,7);
      if (!group.has(key)) group.set(key,{day,x,i,total:0});
      group.get(key).total += daily;
    }
    for (const {day,x,i,total:monthCount} of group.values()) {
      if (i === 0 && day.getUTCDate() > 7 || x > width - 22) continue;
      const label = document.createElement('span');
      label.textContent = monthShort.format(day);
      label.title = monthLong.format(day) + ': ' + monthCount + (monthCount === 1 ? ' contribution' : ' contributions');
      label.style.setProperty('--month-x',((x/width)*100).toFixed(3)+'%');
      labels.append(label);
    }
    svg.replaceChildren(dots);
    svg.setAttribute('viewBox','0 0 '+width+' 82');
    svg.setAttribute('aria-label','GitHub activity from '+dateFull.format(start)+' through '+dateFull.format(end));
    months.replaceChildren(labels);
    total.textContent = new Intl.NumberFormat('en-US').format(count) + (count === 1 ? ' contribution' : ' contributions');
    status.textContent = 'Saved through ' + dateFull.format(end);
    status.hidden = true;
    graph.dataset.calendarState = 'live';
  }

  async function refresh() {
    if (pending || (lastAttempt && Date.now() - lastAttempt < REFRESH)) return;
    pending = true;
    lastAttempt = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(),8000);
    try {
      const response = await fetch(source,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});
      if (!response.ok) throw new Error('Calendar unavailable');
      render(await response.json());
    } catch {
      graph.dataset.calendarState = 'snapshot';
      status.hidden = false;
    } finally {
      clearTimeout(timeout);
      pending = false;
    }
  }
  void refresh();
  setInterval(() => { if (!document.hidden) void refresh(); }, REFRESH);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
})();
