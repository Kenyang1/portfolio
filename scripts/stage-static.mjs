import { cp, readdir, rm, mkdir } from 'node:fs/promises';
const directories = ['assets', 'audio', 'baseline-images', 'case-studies', 'custom.fonts', 'documents', 'images', 'bookshelf', 'watchlist'];
const files = (await readdir('.')).filter(name =>
  /^(?:portfolio[-\w]*\.(?:css|js)|project-refresh[-\w]+\.(?:mp4|webp|zip)|webfitness[-\w]+\.webp)$/.test(name));
await rm('.static', {recursive:true,force:true});
await mkdir('.static');
await Promise.all([...directories,...files,'styles.css','index.js','robot-playground.html'].map(name =>
  cp(name, '.static/' + name, {recursive:true})));
