import { useEffect, useRef } from 'react';

export default function BackgroundGraphics() {
  const circlesRef = useRef(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return undefined;

    const handleMouseMove = (e) => {
      if (!circlesRef.current) return;
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      const mouseX = e.clientX - centerX;
      const mouseY = e.clientY - centerY;
      circlesRef.current.style.transform = `translate(${mouseX * -0.015}px, ${mouseY * -0.015}px) rotate(${window.scrollY * 0.08}deg)`;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="hero-background-graphics" aria-hidden="true">
      <svg
        ref={circlesRef}
        className="graphic-circles"
        width="600"
        height="600"
        viewBox="0 0 600 600"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="300" cy="300" r="120" stroke="rgba(15, 29, 92, 0.08)" strokeWidth="1" />
        <circle cx="300" cy="300" r="180" stroke="rgba(15, 29, 92, 0.06)" strokeWidth="1" />
        <circle cx="300" cy="300" r="240" stroke="rgba(15, 29, 92, 0.04)" strokeWidth="1" strokeDasharray="4 4" />
        <circle cx="340" cy="260" r="100" stroke="rgba(15, 29, 92, 0.05)" strokeWidth="1" />
      </svg>

      <svg
        className="graphic-waves"
        width="1440"
        height="400"
        viewBox="0 0 1440 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M-100 200 C300 120, 600 280, 1000 180 C1200 140, 1400 220, 1600 200"
          stroke="rgba(15, 29, 92, 0.04)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M-100 240 C280 180, 580 340, 980 220 C1180 180, 1380 260, 1580 240"
          stroke="rgba(15, 29, 92, 0.03)"
          strokeWidth="1"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
