'use strict';
const menu = document.getElementById('mobile-menu');
const menuButton = document.getElementById('menu-icon');
const topButton = document.getElementById('back-to-top');
const heroTitle = document.getElementById('hero-title');
const tabs = [...document.querySelectorAll('.nav-links a,.mobile-menu li a')];
const sections = [...new Set(tabs.map(link => link.hash))].map(hash => document.querySelector(hash));
const cut = matchMedia('(max-width: 735px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const header = document.querySelector('.header');
let returning = false;
let raf = 0;
let destination = null;
let destinationTimer = 0;
let activeHash = null;

function menuOpen(open, restore = false) {
  menu.classList.toggle('active', open);
  menu.inert = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  if(restore) menuButton.focus({preventScroll:true});
}
menuButton.addEventListener('click', () => menuOpen(menu.inert));
document.addEventListener('pointerdown', event => {
  if(!menu.inert && !menu.contains(event.target) && !menuButton.contains(event.target)) {
    menuOpen(false, menu.contains(document.activeElement));
  }
});
document.addEventListener('focusin', event => {
  if(!menu.inert && !menu.contains(event.target) && event.target !== menuButton) menuOpen(false);
});
document.addEventListener('keydown', event => {
  if(event.key === 'Escape' && !menu.inert) menuOpen(false, true);
});
cut.addEventListener('change', () => menuOpen(false));

function setTab(hash) {
  if(hash === activeHash) return;
  activeHash = hash;
  tabs.forEach(link => link.hash === hash ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current'));
}
function sectionY(section) {
  const gutter = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const max = Math.max(0, document.documentElement.scrollHeight - document.documentElement.clientHeight);
  return Math.min(max, Math.max(0, section.getBoundingClientRect().top + scrollY - gutter));
}
function clearDestination() {
  destination = null;
  clearTimeout(destinationTimer);
}
function syncScroll() {
  const currentTarget = destination;
  if(currentTarget) {
    setTab('#' + currentTarget.id);
    if(Math.abs(scrollY - sectionY(currentTarget)) < 3) clearDestination();
  } else {
    const viewport = document.documentElement.clientHeight;
    const ceiling = Math.round(header.getBoundingClientRect().bottom) + 10;
    const readingLine = ceiling + Math.min(240, (viewport - ceiling) * .32);
    let current = '';
    let preceding = '';
    let bestVisible = 0;
    for (const section of sections) {
      if (!section) continue;
      const rect = section.getBoundingClientRect();
      if (rect.top <= readingLine) preceding = '#' + section.id;
      if (rect.top <= readingLine && rect.bottom > readingLine) {
        current = '#' + section.id;
        bestVisible = Infinity;
        continue;
      }
      const visible = Math.max(0, Math.min(rect.bottom, viewport) - Math.max(rect.top, ceiling));
      if ((preceding || visible >= (viewport - ceiling) * .45) && visible > bestVisible) {
        current = '#' + section.id;
        bestVisible = visible;
      }
    }
    if (!current) current = preceding;
    const maxScroll = document.documentElement.scrollHeight - viewport;
    if (maxScroll > 300 && scrollY >= maxScroll - 4) current = '#contact';
    setTab(current);
  }
  topButton.classList.toggle('visible', scrollY > 300 && !returning);
  if(scrollY <= 12) returning = false;
}
function queueScroll() {
  if(!raf) raf = requestAnimationFrame(() => { raf = 0; syncScroll(); });
}
function interruptScroll() {
  if(returning || destination) {
    returning = false;
    clearDestination();
    queueScroll();
  }
}
window.addEventListener('scroll', queueScroll, {passive:true});
window.addEventListener('resize', queueScroll);
window.addEventListener('wheel', interruptScroll, {passive:true});
window.addEventListener('touchstart', interruptScroll, {passive:true});
window.addEventListener('keydown', event => {
  if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key)) interruptScroll();
});
for(const event of ['hashchange','popstate']) window.addEventListener(event, () => { clearDestination(); queueScroll(); });
for (const link of [...tabs, ...document.querySelectorAll('.hero-actions a[href^="#"]')]) link.addEventListener('click', event => {
  if(event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  const section = document.getElementById(link.hash.slice(1));
  if(!section) return;
  event.preventDefault();
  const fromMenu = menu.contains(link);
  if(fromMenu) menuOpen(false);
  if(location.hash !== link.hash) history.pushState(null, '', link.hash);
  clearDestination();
  returning = false;
  destination = section;
  setTab(link.hash);
  const target = section.querySelector('h2, h1');
  if(target && (fromMenu || event.detail === 0)) {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  }
  window.scrollTo({top:sectionY(section),behavior:reduced.matches ? 'instant' : 'smooth'});
  destinationTimer = setTimeout(() => { clearDestination(); queueScroll(); }, 1250);
  queueScroll();
});

topButton.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>';
topButton.addEventListener('click', () => {
  clearDestination();
  returning = true;
  setTab('');
  topButton.classList.remove('visible');
  heroTitle.tabIndex = -1;
  heroTitle.focus({preventScroll:true});
  if(location.hash) history.replaceState(null,'', location.pathname + location.search);
  window.scrollTo({top:0,behavior:reduced.matches ? 'instant' : 'smooth'});
});

// Preserve bookmarks made before the Connect section got its own anchor.
function restoreConnectBookmark() {
  const section = document.getElementById('connect');
  if (!section || location.hash !== '#around-the-web') return;
  history.replaceState(history.state, '', location.pathname + location.search + '#connect');
  window.scrollTo({top:sectionY(section), behavior:'instant'});
  queueScroll();
}
restoreConnectBookmark();
window.addEventListener('hashchange', restoreConnectBookmark);

const projectTrack = document.getElementById('project-carousel');
if (projectTrack) {
  const items = [...projectTrack.querySelectorAll('.project-card')];
  const previous = document.getElementById('project-prev');
  const next = document.getElementById('project-next');
  const position = document.getElementById('project-carousel-position');

  // Extra cards on both sides let native swipes and arrow scrolling cross
  // the seam. After scrolling stops, jump to the identical real card.
  const pad = Math.min(4, items.length);
  function copyCard(card) {
    const copy = card.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    for (const link of copy.querySelectorAll('a, button')) {
      link.tabIndex = -1;
      link.addEventListener('focus', () => {
        if (document.activeElement === link) projectTrack.focus({preventScroll:true});
      });
    }
    return copy;
  }
  projectTrack.prepend(...items.slice(-pad).map(copyCard));
  projectTrack.append(...items.slice(0, pad).map(copyCard));
  const row = [...projectTrack.children];
  projectTrack.classList.add('is-looping');

  let settleTimer;
  let pending = null;
  let logical = 0;
  let measuredWidth = projectTrack.clientWidth;
  const wrap = i => (i % items.length + items.length) % items.length;
  const offset = i => row[i].offsetLeft - row[0].offsetLeft;
  function nearest() {
    const left = projectTrack.scrollLeft;
    return row.reduce((best, _card, i) => Math.abs(offset(i) - left) < Math.abs(offset(best) - left) ? i : best, 0);
  }
  function showPosition(index) {
    logical = wrap(index - pad);
    const label = 'Project ' + (logical + 1) + ' of ' + items.length;
    if (position.textContent !== label) position.textContent = label;
  }
  function go(index, smooth) {
    projectTrack.scrollTo({left:offset(index),behavior:smooth && !reduced.matches ? 'smooth' : 'instant'});
  }
  function settle() {
    clearTimeout(settleTimer);
    pending = null;
    const index = nearest();
    showPosition(index);
    if (index < pad || index >= pad + items.length) go(pad + logical, false);
  }
  function move(direction) {
    if (pending === null) {
      settle();
      pending = nearest();
    }
    pending = Math.max(0, Math.min(row.length - 3, pending + direction));
    go(pending, true);
  }

  const preferred = new URLSearchParams(location.search).get('project');
  const preferredIndex = preferred ? items.findIndex(card => card.dataset.projectSlug === preferred) : -1;
  const startingIndex = pad + Math.max(0, preferredIndex);
  go(startingIndex, false);
  showPosition(startingIndex);
  for (const button of [previous, next]) button.removeAttribute('aria-disabled');
  previous.parentElement.hidden = false;
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  projectTrack.addEventListener('pointerdown', () => { pending = null; }, {passive:true});
  projectTrack.addEventListener('keydown', event => {
    if (event.target !== projectTrack || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      move(event.key === 'ArrowLeft' ? -1 : 1);
    } else {
      pending = pad + (event.key === 'End' ? items.length - 1 : 0);
      go(pending, true);
    }
  });
  projectTrack.addEventListener('scroll', () => {
    showPosition(nearest());
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, 170);
  }, {passive:true});
  projectTrack.addEventListener('scrollend', settle);
  new ResizeObserver(() => {
    if (measuredWidth === projectTrack.clientWidth) return;
    measuredWidth = projectTrack.clientWidth;
    pending = null;
    go(pad + logical, false);
  }).observe(projectTrack);
}

const fYear = document.getElementById('footer-year');
if (fYear) {
  const year = String(new Date().getFullYear());
  fYear.dateTime = year;
  fYear.querySelector('.year-readable').textContent = year;
  fYear.querySelector('.year-display').textContent = Number(year) >= 2023 ? year.replace(/^20/, '2X') : year;
}
const pika = document.getElementById('pikachu-play');
const pikaImage = document.getElementById('pikachu-img');
const pikaSound = document.getElementById('pikachu-sound');
let pikaHop;
pika?.addEventListener('click', () => {
  if (!reduced.matches && pikaImage?.animate) {
    pikaHop?.cancel();
    pikaHop = pikaImage.animate([
      { translate: '0 0', easing: 'ease-out' },
      { translate: '0 -14px', offset: .46, easing: 'ease-in' },
      { translate: '0 0' }
    ], { duration: 290 });
  }
  if (pikaSound) {
    pikaSound.currentTime = 0;
    pikaSound.play().catch(() => {});
  }
});
const loader = document.getElementById('loader');
if (loader && !loader.hidden) {
  const closeLoader = () => { loader.hidden = true; };
  loader.addEventListener('animationend',(event) => {
    if (event.target === loader) closeLoader();
  });
  document.addEventListener('keydown', closeLoader, {once:true});
  // A missed animation-end event must never prevent entry.
  setTimeout(closeLoader, 1850);
}
syncScroll();
