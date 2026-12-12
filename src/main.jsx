const title = document.getElementById('projects-title');
if (title && new URLSearchParams(location.search).get('motion') === '1') {
  import('./mount-projects-motion.jsx').then(({ mount }) => mount(title));
}
