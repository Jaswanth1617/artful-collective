import { useEffect, useRef, useState } from 'react';

function formatValue(value, target, decimals, suffix) {
  let formatted = value.toFixed(decimals);
  if (decimals === 0 && target >= 100) {
    formatted = Math.floor(value).toLocaleString('en-US');
  }
  return `${formatted}${suffix}`;
}

export default function StatCounter({ target, decimals = 0, suffix = '', className = 'stat-number', immediate = false }) {
  const elRef = useRef(null);
  const hasAnimatedRef = useRef(false);
  const [display, setDisplay] = useState(() =>
    immediate ? formatValue(target, target, decimals, suffix) : `0${suffix}`
  );

  useEffect(() => {
    const el = elRef.current;
    if (!el || hasAnimatedRef.current) return undefined;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || immediate) {
      hasAnimatedRef.current = true;
      setDisplay(formatValue(target, target, decimals, suffix));
      return undefined;
    }

    let rafId = 0;

    const startAnimation = () => {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;

      const duration = 2000;
      const startTime = performance.now();

      const step = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = progress * (2 - progress);
        const currentValue = eased * target;

        if (progress < 1) {
          setDisplay(formatValue(currentValue, target, decimals, suffix));
          rafId = requestAnimationFrame(step);
        } else {
          setDisplay(formatValue(target, target, decimals, suffix));
        }
      };

      rafId = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            startAnimation();
            observer.disconnect();
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [target, decimals, suffix, immediate]);

  return (
    <span ref={elRef} className={className}>
      {display}
    </span>
  );
}
