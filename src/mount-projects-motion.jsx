import { hydrateRoot } from 'react-dom/client';
import { ProjectsTitle } from './ProjectsTitle.jsx';
import './motion.css';

export function mount(title) {
  hydrateRoot(title, <ProjectsTitle />);
}
