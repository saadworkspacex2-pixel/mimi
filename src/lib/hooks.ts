import { useCallback, useEffect, useRef, useState } from 'react';

/** Persisted state: localStorage with a graceful in-memory fallback. */
export function useStored<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });

  const set = useCallback(
    (v: T) => {
      setValue(v);
      try {
        localStorage.setItem(key, JSON.stringify(v));
      } catch {
        /* private mode */
      }
    },
    [key],
  );

  return [value, set];
}

/** The wet highlight: every glass surface tracks the pointer that hovers it. */
export function usePointerGlass(): void {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.matchMedia('(hover: none)').matches) return;

    let frame = 0;
    let last: PointerEvent | null = null;

    const paint = () => {
      frame = 0;
      const e = last;
      if (!e) return;
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('.glass');
      document.querySelectorAll<HTMLElement>('.glass.is-lit').forEach((el) => {
        if (el !== target) {
          el.classList.remove('is-lit');
          el.style.setProperty('--spec', '0');
        }
      });
      if (!target) return;
      const r = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      target.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
      target.style.setProperty('--spec', '1');
      target.classList.add('is-lit');
    };

    const onMove = (e: PointerEvent) => {
      last = e;
      if (!frame) frame = requestAnimationFrame(paint);
    };

    const onLeave = () => {
      document.querySelectorAll<HTMLElement>('.glass.is-lit').forEach((el) => {
        el.classList.remove('is-lit');
        el.style.setProperty('--spec', '0');
      });
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.removeEventListener('pointerleave', onLeave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
}

/** Adds `.in` to `.reveal` nodes as they come into view, once each. */
export function useReveal(deps: unknown[] = []): void {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.reveal:not(.in)'));
    if (!nodes.length) return;
    if (!('IntersectionObserver' in window)) {
      nodes.forEach((n) => n.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.04 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/** True once the page has scrolled past `at` pixels. */
export function useScrolled(at = 40): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const onScroll = () => setPast(window.scrollY > at);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [at]);
  return past;
}

/** Close on Escape: sheets, menus, lightboxes. */
export function useEscape(active: boolean, close: () => void): void {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, close]);
}

/** Click-outside for popovers. */
export function useClickOutside<T extends HTMLElement>(active: boolean, close: () => void) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    if (!active) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [active, close]);
  return ref;
}

const SPARK_GLYPH: Record<string, string> = { love: '\u2665', hug: '\u2767', wow: '\u2727', haha: '\u263a' };

/** Little glyphs that fly out of a clicked reaction. */
export function burst(x: number, y: number, kind: string, count = 7): void {
  const glyph = SPARK_GLYPH[kind] ?? '\u2665';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (let i = 0; i < count; i += 1) {
    const s = document.createElement('span');
    s.className = 'spark';
    s.textContent = glyph;
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = 46 + Math.random() * 44;
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    s.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
    s.style.setProperty('--dy', `${Math.sin(angle) * dist - 16}px`);
    s.style.setProperty('--rot', `${(Math.random() - 0.5) * 90}deg`);
    if (i % 3 === 0) s.style.color = '#b14a62';
    else if (i % 3 === 1) s.style.color = '#981f2d';
    else s.style.color = '#c2aea3';
    document.body.appendChild(s);
    window.setTimeout(() => s.remove(), 950);
  }
}

/** Auto-growing textarea height. */
export function useAutoGrow(value: string, max = 260) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, max)}px`;
  }, [value, max]);
  return ref;
}

/** True while the viewport matches, kept in sync on rotate and resize. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(query);
    const sync = () => setMatches(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, [query]);

  return matches;
}
