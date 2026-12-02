(() => {
  const modal = document.getElementById('robot-replay-dialog');
  if (!modal || typeof modal.showModal !== 'function') return;
  const close = modal.querySelector('button');
  const frame = modal.querySelector('iframe');
  let opener = null;
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest('[data-open-robot-replay]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || modal.open) return;
    event.preventDefault();
    opener = link;
    const embedded = new URL(link.href);
    embedded.searchParams.set('embed', '1');
    frame.src = embedded.href;
    modal.showModal();
    close.focus({preventScroll:true});
  });
  close.addEventListener('click', () => modal.close());
  modal.addEventListener('click', (event) => {
    if (event.target !== modal) return;
    const r = modal.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) modal.close();
  });
  frame.addEventListener('load', () => {
    if (!modal.open || !frame.hasAttribute('src')) return;
    frame.contentDocument?.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      modal.close();
    });
  });
  modal.addEventListener('close', () => {
    frame.removeAttribute('src'); // Stop playback and rendering immediately.
    if (opener?.isConnected) opener.focus({preventScroll:true});
    opener = null;
  });
})();
