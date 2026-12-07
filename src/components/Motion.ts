import { useEffect, useState } from 'react';
export function useMotion() {
  const [reduce, setReduce] = useState(true),
    [off, setOff] = useState(false);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduce(media.matches);
    sync();
    media.addEventListener('change', sync);
    try {
      setOff(localStorage.getItem('minibar-motion') === 'off');
    } catch {
      /* Storage is optional. */
    }
    return () => media.removeEventListener('change', sync);
  }, []);
  const moving = !reduce && !off;
  useEffect(() => {
    document.documentElement.dataset.motion = moving ? 'on' : 'off';
    if (!moving) return;
    let disposed = false,
      cleanup: undefined | (() => void);
    Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (disposed) return;
        gsap.registerPlugin(ScrollTrigger);
        const ctx = gsap.context(() => {
          gsap.from('.hero-copy > *', {
            y: 12,
            opacity: 0.87,
            stagger: 0.055,
            duration: 0.56,
            clearProps: 'all',
          });
          gsap.from('.studio-light', { opacity: 0.72, duration: 0.9, clearProps: 'all' });
          gsap.from('.package-card', {
            y: 14,
            stagger: 0.07,
            duration: 0.5,
            clearProps: 'transform',
            scrollTrigger: { trigger: '#packages', start: 'top 80%', once: true },
          });
          for (const photo of document.querySelectorAll('.photo-grid figure')) {
            gsap.from(photo.querySelector('img'), {
              scale: 1.07,
              duration: 0.9,
              ease: 'power2.out',
              clearProps: 'transform',
              scrollTrigger: { trigger: photo, start: 'top 88%', once: true },
            });
          }
        });
        const visibility = () => {
          for (const animation of ctx.getTweens()) {
            if (!animation.progress() || animation.progress() === 1) continue;
            animation.paused(document.hidden);
          }
        };
        document.addEventListener('visibilitychange', visibility);
        cleanup = () => {
          document.removeEventListener('visibilitychange', visibility);
          ctx.revert();
        };
      })
      .catch(() => {});
    return () => {
      disposed = true;
      cleanup?.();
    };
  }, [moving]);
  function toggle() {
    const value = !off;
    setOff(value);
    try {
      localStorage.setItem('minibar-motion', value ? 'off' : 'on');
    } catch {
      /* Keep preference in memory. */
    }
  }
  return { moving, reduce, toggle };
}
