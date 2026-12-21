import { useEffect, useRef, useState, type ReactNode } from 'react';

type RevealTag = 'div' | 'section' | 'article';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  offsetY?: number;
  durationMs?: number;
  as?: RevealTag;
  immediate?: boolean;
}

type RevealListener = (isVisible: boolean) => void;

let sharedObserver: IntersectionObserver | null = null;
const listenerMap = new WeakMap<Element, RevealListener>();

function getSharedObserver(): IntersectionObserver | null {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    return null;
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            const cb = listenerMap.get(entry.target);
            if (cb) {
              cb(true);
              listenerMap.delete(entry.target);
            }
            sharedObserver?.unobserve(entry.target);
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -44px 0px',
      },
    );
  }
  return sharedObserver;
}

/**
 * Lightweight, GPU-composited scroll reveal using a single shared IntersectionObserver.
 * Animates only transform and opacity, honors prefers-reduced-motion, and unobserves after reveal.
 */
export function Reveal({
  children,
  className = '',
  delayMs = 0,
  offsetY = 12,
  durationMs = 420,
  as = 'div',
  immediate = false,
}: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node) return;

    if (immediate) {
      const raf = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }

    // If element is already within or above the viewport on mount, reveal immediately on next frame.
    const rect = node.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      const raf = window.requestAnimationFrame(() => setVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const observer = getSharedObserver();
    if (!observer) {
      setVisible(true);
      return;
    }

    listenerMap.set(node, (isVis) => {
      if (isVis) setVisible(true);
    });
    observer.observe(node);

    return () => {
      listenerMap.delete(node);
      observer.unobserve(node);
    };
  }, [immediate, visible]);

  const style = {
    '--reveal-y': `${offsetY}px`,
    '--reveal-delay': `${delayMs}ms`,
    '--reveal-duration': `${durationMs}ms`,
  } as React.CSSProperties;

  const classes = `reveal-item ${visible ? 'reveal-visible' : ''} ${className}`.trim();

  if (as === 'section') {
    return (
      <section ref={ref} style={style} className={classes}>
        {children}
      </section>
    );
  }
  if (as === 'article') {
    return (
      <article ref={ref} style={style} className={classes}>
        {children}
      </article>
    );
  }
  return (
    <div ref={ref} style={style} className={classes}>
      {children}
    </div>
  );
}
