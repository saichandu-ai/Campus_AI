import { useEffect, useRef, useState } from 'react';

export function AnimatedNumber({ value, duration = 550, suffix = '' }) {
  const numericTarget = Number(value) || 0;
  const [display, setDisplay] = useState(numericTarget);
  const prevRef = useRef(numericTarget);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDisplay(numericTarget);
      prevRef.current = numericTarget;
      return undefined;
    }

    const startVal = prevRef.current;
    const diff = numericTarget - startVal;
    if (diff === 0) return undefined;

    let rafId;
    const startTime = performance.now();

    const step = (now) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + diff * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = numericTarget;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget, duration]);

  return (
    <span className="tabular-nums">
      {display}
      {suffix}
    </span>
  );
}
