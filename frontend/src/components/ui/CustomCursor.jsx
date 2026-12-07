import { useEffect, useRef } from 'react';

export const CustomCursor = () => {
  const dotRef = useRef(null);
  const ringRef = useRef(null);

  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return undefined;

    const setPointer = (event) => {
      dot.style.setProperty('--cursor-x', `${event.clientX}px`);
      dot.style.setProperty('--cursor-y', `${event.clientY}px`);
      ring.style.setProperty('--cursor-x', `${event.clientX}px`);
      ring.style.setProperty('--cursor-y', `${event.clientY}px`);
      dot.classList.add('is-visible');
      ring.classList.add('is-visible');
    };
    const onOver = (event) => {
      if (event.target.closest('a, button, [role="button"], input, select, textarea')) {
        ring.classList.add('is-hovered');
      }
    };
    const onOut = (event) => {
      if (event.target.closest('a, button, [role="button"], input, select, textarea')) {
        ring.classList.remove('is-hovered');
      }
    };

    window.addEventListener('pointermove', setPointer, { passive: true });
    document.addEventListener('pointerover', onOver, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    return () => {
      window.removeEventListener('pointermove', setPointer);
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
    };
  }, []);

  return (
    <>
      <span ref={dotRef} className="custom-cursor-dot" aria-hidden="true" />
      <span ref={ringRef} className="custom-cursor-ring" aria-hidden="true" />
    </>
  );
};
