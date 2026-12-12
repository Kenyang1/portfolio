import { renderToStaticMarkup } from 'react-dom/server';
import Portfolio from './Portfolio.jsx';
export function render() {
  return renderToStaticMarkup(<Portfolio />);
}
