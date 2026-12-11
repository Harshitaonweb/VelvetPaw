import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { soundEngine } from '../lib/soundEffects';

export function useDeckScroll(
  containerRef: RefObject<HTMLDivElement | null>,
  totalPages: number,
  enabled: boolean
) {
  const [activePage, setActivePage] = useState(0);
  const lastPageRef = useRef(0);
  const jumpingRef = useRef<{ target: number; expiresAt: number } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !enabled) return;

    const handleScroll = () => {
      const h = el.clientHeight || window.innerHeight;
      if (h <= 0) return;

      if (jumpingRef.current) {
        const { target, expiresAt } = jumpingRef.current;
        const targetTop = target * h;
        if (Math.abs(el.scrollTop - targetTop) <= 6 || Date.now() > expiresAt) {
          jumpingRef.current = null;
        } else {
          return;
        }
      }

      const idx = Math.round(el.scrollTop / h);
      const clamped = Math.max(0, Math.min(totalPages - 1, idx));
      if (clamped !== lastPageRef.current) {
        lastPageRef.current = clamped;
        soundEngine.playCardSwipeSound();
      }
      setActivePage(clamped);
    };

    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [containerRef, totalPages, enabled]);

  const scrollToPage = useCallback(
    (index: number) => {
      const el = containerRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(totalPages - 1, index));
      const h = el.clientHeight || window.innerHeight;
      if (clamped !== lastPageRef.current) {
        lastPageRef.current = clamped;
        soundEngine.playCardSwipeSound();
      }
      jumpingRef.current = { target: clamped, expiresAt: Date.now() + 750 };
      setActivePage(clamped);
      el.scrollTo({
        top: clamped * h,
        behavior: 'smooth',
      });
    },
    [containerRef, totalPages]
  );

  return { activePage, scrollToPage };
}
