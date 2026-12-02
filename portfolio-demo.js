// Keep focus in the dialog and return it on close. Safari can style this
// programmatic focus as keyboard focus even after a touch tap.
const demoFocusRoot = document.documentElement;
const markDemoPointer = () => demoFocusRoot.setAttribute('data-demo-pointer', '');
document.addEventListener('pointerdown', markDemoPointer, true);
document.addEventListener('click', event => {
  if (event.detail > 0) markDemoPointer();
}, true);
document.addEventListener('keydown', event => {
  if (!event.altKey && !event.ctrlKey && !event.metaKey &&
      !['Shift', 'Alt', 'Control', 'Meta'].includes(event.key)) {
    demoFocusRoot.removeAttribute('data-demo-pointer');
  }
}, true);

for (const dialog of document.querySelectorAll('.demo-dialog')) {
  const video = dialog.querySelector('video');
  const fallback = dialog.querySelector('.demo-fallback');
  let trigger = null;
  document.addEventListener('click', event => {
    const target = event.target.closest('.demo-trigger[aria-controls]');
    if (target?.getAttribute('aria-controls') !== dialog.id || dialog.open) return;
    trigger = target;
    if (!video.hasAttribute('src')) video.src = video.dataset.videoSrc;
    dialog.showModal();
    // Native controls let visitors choose when to play with sound.
  });
  dialog.querySelector('.demo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    video.pause();
    if (trigger && document.contains(trigger) && !trigger.closest('[aria-hidden="true"]')) trigger.focus({preventScroll:true});
    else document.querySelector('#project-carousel')?.focus({preventScroll:true});
    trigger = null;
  });
  video.addEventListener('error', () => { fallback.hidden = false; });
  video.addEventListener('loadedmetadata', () => { fallback.hidden = true; });
}
