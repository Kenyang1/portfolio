import './hero-card.css';
import { mountHeroTilt } from './hero-tilt.js';

document.querySelectorAll('[data-hero-tilt]').forEach(mountHeroTilt);

const title = document.getElementById('projects-title');
if (title && new URLSearchParams(location.search).get('motion') === '1') {
  import('./mount-projects-motion.jsx').then(({ mount }) => mount(title));
}
