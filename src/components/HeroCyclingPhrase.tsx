'use client';

import { useEffect, useState } from 'react';

const PHRASES = [
  'production-ready',
  'CSV-merged',
  'proof-approved',
  'bleed-checked',
];

export function HeroCyclingPhrase() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % PHRASES.length);
    }, 1800);

    return () => clearInterval(timer);
  }, []);

  return (
    <span className="inline-grid align-baseline text-[var(--color-accent)]">
      {/* Invisible widest phrase to reserve width and prevent layout shift */}
      <span className="col-start-1 row-start-1 invisible select-none" aria-hidden="true">
        production-ready
      </span>
      {PHRASES.map((phrase, i) => (
        <span
          key={phrase}
          className={`col-start-1 row-start-1 transition-all duration-300 ease-out ${
            i === index
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 -translate-y-2 pointer-events-none select-none'
          }`}
        >
          {phrase}
        </span>
      ))}
    </span>
  );
}
