import { useEffect } from 'react';

export function useRevealObserver(depsKey) {
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const elements = document.querySelectorAll('.reveal-item, .discipline-card, .workshop-card');

    if (prefersReducedMotion) {
      elements.forEach((el) => el.classList.add('revealed'));
      return undefined;
    }

    const staggerContainers = document.querySelectorAll('.disciplines-grid, .workshops-grid, .stats-grid');
    staggerContainers.forEach((container) => {
      const items = container.querySelectorAll('.reveal-item, .discipline-card, .workshop-card');
      items.forEach((item, index) => {
        const delayStep = Math.min(index % 6, 5) * 0.1;
        item.style.transitionDelay = `${delayStep}s`;
      });
    });

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      {
        root: null,
        threshold: 0.12,
        rootMargin: '0px 0px -30px 0px',
      }
    );

    elements.forEach((el) => {
      if (!el.classList.contains('revealed')) {
        observer.observe(el);
      }
    });

    // Ensure items already in initial viewport reveal promptly
    const timer = setTimeout(() => {
      elements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          el.classList.add('revealed');
          observer.unobserve(el);
        }
      });
    }, 120);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [depsKey]);
}
