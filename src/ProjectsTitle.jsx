import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export function ProjectsTitle() {
  const [enabled, setEnabled] = useState(false);
  const reducedMotion = useReducedMotion();
  const marker = useRef(null);
  useEffect(() => {
    setEnabled(new URLSearchParams(window.location.search).get('motion') === '1');
  }, []);
  return <>Projects{enabled && !reducedMotion &&
    <motion.span
      ref={marker}
      aria-hidden="true"
      className="portfolio-motion-underline"
      initial={{scaleX: 0}}
      whileInView={{scaleX: 1}}
      viewport={{once: true, amount: 0.5}}
      transition={{duration: 0.45, ease: 'easeOut'}}
    />
  }</>;
}
