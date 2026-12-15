import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

/**
 * Editorial mechanical preloader curtain (000 -> 100%) on initial mount.
 * Respects prefers-reduced-motion so users are never delayed.
 */
export function PreloaderCurtain() {
  const curtainRef = useRef<HTMLDivElement | null>(null);
  const [pct, setPct] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setDone(true);
      return;
    }

    const counter = { val: 0 };
    const tl = gsap.timeline({
      onComplete: () => setDone(true)
    });

    tl.to(counter, {
      val: 100,
      duration: 0.72,
      ease: 'power2.out',
      onUpdate: () => setPct(Math.round(counter.val))
    }).to(curtainRef.current, {
      yPercent: -100,
      duration: 0.62,
      ease: 'expo.inOut'
    });

    return () => {
      tl.kill();
    };
  }, []);

  if (done) return null;

  return (
    <div
      ref={curtainRef}
      aria-hidden="true"
      className="fixed inset-0 z-[80] flex flex-col justify-between bg-[#07090d] p-8 text-[#eef3f8]"
    >
      <div className="flex items-center justify-between font-mono text-xs text-slate-400">
        <span>VG // PORTFOLIO LAB</span>
        <span>PUNE · 18.5204° N</span>
      </div>
      <div className="flex items-end justify-between">
        <span className="font-mono text-xs uppercase tracking-widest text-cyan-400">
          Initializing WebGL + Motion Pipeline
        </span>
        <span className="tabular-nums font-display text-6xl font-extrabold sm:text-8xl">
          {String(pct).padStart(3, '0')}
        </span>
      </div>
    </div>
  );
}
