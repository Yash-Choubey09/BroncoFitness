import { useEffect } from 'react';

export const useLenis = () => {
  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    let cancelled = false;
    let lenis;

    if (motionPreference.matches || coarsePointer.matches) return undefined;

    import('lenis').then(({ default: Lenis }) => {
      if (cancelled) return;
      lenis = new Lenis({
        autoRaf: true,
        duration: 0.8,
        smoothWheel: true,
        syncTouch: false,
        easing: (time) => 1 - Math.pow(1 - time, 4),
      });

      if (motionPreference.matches) lenis.stop();
    }).catch((error) => {
      if (import.meta.env.DEV) console.warn('Smooth scrolling could not start.', error);
    });

    const onMotionPreferenceChange = (event) => {
      if (event.matches) lenis?.stop();
      else lenis?.start();
    };
    motionPreference.addEventListener?.('change', onMotionPreferenceChange);

    return () => {
      cancelled = true;
      motionPreference.removeEventListener?.('change', onMotionPreferenceChange);
      lenis?.destroy();
    };
  }, []);
};
