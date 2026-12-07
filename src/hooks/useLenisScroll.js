import { useEffect, useRef } from 'react';
import Lenis from 'lenis';

export function useLenisScroll({ onScroll } = {}) {
  const lenisRef = useRef(null);
  const onScrollRef = useRef(onScroll);
  onScrollRef.current = onScroll;

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      smoothTouch: false,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
    });

    lenisRef.current = lenis;
    window.lenisInstance = lenis;

    let rafId = 0;
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    const handleLenisScroll = () => {
      if (onScrollRef.current) onScrollRef.current(lenis.scroll);
    };
    lenis.on('scroll', handleLenisScroll);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.off('scroll', handleLenisScroll);
      lenis.destroy();
      if (window.lenisInstance === lenis) {
        delete window.lenisInstance;
      }
      lenisRef.current = null;
    };
  }, []);

  return lenisRef;
}
