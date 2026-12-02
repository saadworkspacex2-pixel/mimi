import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { HeartSigil } from './Logo';

/**
 * Bubu. Drawn entirely in SVG and moved in code: the eyes follow the pointer,
 * it blinks on its own, waves when you click it, hums while you type and dozes
 * off when nobody is around. No sprite sheets, no images.
 */

interface Props {
  /** a line to say, shown once per id change */
  note?: { text: string; id: number } | null;
  /** go quiet in the dark */
  night?: boolean;
  className?: string;
}

const GREETINGS = ['hei', 'tumi eshecho', 'ami ekhanei achi', 'bhalobasha rakho ♡'];

export function Mascot({ note, night = false, className = '' }: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<SVGSVGElement | null>(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  const [happy, setHappy] = useState(false);
  const [idle, setIdle] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [hearts, setHearts] = useState<{ id: number; x: number }[]>([]);
  const lastTouch = useRef(Date.now());

  /* eyes follow the pointer */
  useEffect(() => {
    if (reduce) return;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      lastTouch.current = Date.now();
      if (idle) setIdle(false);
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height * 0.42);
        const len = Math.hypot(dx, dy) || 1;
        const reach = Math.min(2.6, len / 40);
        setGaze({ x: (dx / len) * reach, y: (dy / len) * reach });
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [idle, reduce]);

  /* blinking, and going to sleep when the house is quiet */
  useEffect(() => {
    if (reduce) return;
    const blinkLoop = window.setInterval(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 130);
    }, 4200 + Math.random() * 2600);

    const idleLoop = window.setInterval(() => {
      if (Date.now() - lastTouch.current > 32_000) setIdle(true);
    }, 4000);

    return () => {
      window.clearInterval(blinkLoop);
      window.clearInterval(idleLoop);
    };
  }, [reduce]);

  /* speak */
  const say = useCallback((text: string) => {
    setBubble(text);
    window.setTimeout(() => setBubble((cur) => (cur === text ? null : cur)), 3400);
  }, []);

  useEffect(() => {
    if (!note) return;
    say(note.text);
  }, [note?.id, say]);

  useEffect(() => {
    if (!bubble && Math.random() > 0.7) {
      const t = window.setTimeout(() => say(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]), 2400);
      return () => window.clearTimeout(t);
    }
  }, [bubble, say]);

  const poke = () => {
    lastTouch.current = Date.now();
    setIdle(false);
    setHappy(true);
    window.setTimeout(() => setHappy(false), 900);
    say(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
    const id = Date.now();
    setHearts((h) => [...h.slice(-4), { id, x: (Math.random() - 0.5) * 26 }]);
    window.setTimeout(() => setHearts((h) => h.filter((x) => x.id !== id)), 1500);
  };

  const asleep = night || idle;

  return (
    <div className={`mascot ${className}`}>
      <AnimatePresence>
        {bubble && (
          <motion.div
            className="mascot-bubble"
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
          >
            {bubble}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="mascot-float"
        animate={reduce ? undefined : { y: [0, -5, 0] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <motion.button
          className="mascot-btn"
          onClick={poke}
          aria-label="Bubu, our little mascot"
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          animate={happy ? { y: [-4, -16, 0], rotate: [0, -6, 4, 0] } : { y: 0, rotate: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <svg ref={ref} viewBox="0 0 120 120" className="mascot-svg">
            <defs>
              <radialGradient id="bubuBody" cx="34%" cy="26%" r="76%">
                <stop offset="0%" stopColor="#c05b6d" />
                <stop offset="52%" stopColor="#981f2d" />
                <stop offset="100%" stopColor="#5e091a" />
              </radialGradient>
              <linearGradient id="bubuShine" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" />
                <stop offset="60%" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <filter id="bubuSoft" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.4" />
              </filter>
            </defs>

            {/* ground shadow */}
            <ellipse cx="60" cy="110" rx="27" ry="5" fill="#5e091a" opacity="0.18" filter="url(#bubuSoft)" />

            {/* ears, behind the body */}
            <path d="M39 34C33 26 30 19 33 17c4-3 11 3 16 12z" fill="url(#bubuBody)" stroke="rgba(61,5,16,.35)" strokeWidth="1.6" />
            <path d="M81 34c6-8 9-15 6-17-4-3-11 3-16 12z" fill="url(#bubuBody)" stroke="rgba(61,5,16,.35)" strokeWidth="1.6" />
            <path d="M41 30c-3-4-5-8-3-9 2-1 6 2 9 7z" fill="#d98a97" opacity="0.55" />
            <path d="M79 30c3-4 5-8 3-9-2-1-6 2-9 7z" fill="#d98a97" opacity="0.55" />

            {/* arms, low and short, with little hands */}
            <path d="M27 66c-6 2-9 6-9 10" stroke="#7c1024" strokeWidth="5" strokeLinecap="round" fill="none" />
            <path d="M93 66c6 2 9 6 9 10" stroke="#7c1024" strokeWidth="5" strokeLinecap="round" fill="none" />
            <circle cx="18" cy="77" r="3.6" fill="#7c1024" />
            <circle cx="102" cy="77" r="3.6" fill="#7c1024" />

            {/* body */}
            <path
              d="M60 21c22.4 0 34 12.6 34 31.4C94 73.6 80 86 60 86S26 73.6 26 52.4C26 33.6 37.6 21 60 21z"
              fill="url(#bubuBody)"
              stroke="rgba(61,5,16,.38)"
              strokeWidth="1.8"
            />
            <path
              d="M60 21c22.4 0 34 12.6 34 31.4 0 8-2.2 15.2-6.4 21C81.4 48.6 68.6 40 60 40c-8.6 0-21.4 8.6-27.6 33.4C28.2 67.6 26 60.4 26 52.4 26 33.6 37.6 21 60 21z"
              fill="url(#bubuShine)"
            />

            {/* cheeks */}
            <ellipse cx="39" cy="63" rx="7.4" ry="4.8" fill="#e59aa6" opacity={asleep ? 0.3 : 0.62} />
            <ellipse cx="81" cy="63" rx="7.4" ry="4.8" fill="#e59aa6" opacity={asleep ? 0.3 : 0.62} />

            {/* eyes */}
            {asleep ? (
              <>
                <path d="M43 53c2.6 3.2 7 3.2 9.6 0" stroke="#fff6f0" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                <path d="M67.4 53c2.6 3.2 7 3.2 9.6 0" stroke="#fff6f0" strokeWidth="2.8" strokeLinecap="round" fill="none" />
              </>
            ) : (
              <g transform={`translate(${gaze.x} ${gaze.y})`}>
                <ellipse cx="47.5" cy="52.5" rx="7.2" ry={blink ? 1 : 8.6} fill="#fff6f0" />
                <ellipse cx="72.5" cy="52.5" rx="7.2" ry={blink ? 1 : 8.6} fill="#fff6f0" />
                {!blink && (
                  <>
                    <circle cx="48.8" cy="53.4" r="3.5" fill="#3d0510" />
                    <circle cx="73.8" cy="53.4" r="3.5" fill="#3d0510" />
                    <circle cx="49.9" cy="51.6" r="1.15" fill="#fff" opacity="0.95" />
                    <circle cx="74.9" cy="51.6" r="1.15" fill="#fff" opacity="0.95" />
                  </>
                )}
              </g>
            )}

            {/* mouth */}
            {happy ? (
              <path d="M52 67c2.6 5 13.4 5 16 0" stroke="#fff6f0" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            ) : asleep ? (
              <ellipse cx="60" cy="68.5" rx="3.6" ry="2.8" fill="#fff6f0" opacity="0.85" />
            ) : (
              <path d="M55 67c1.9 2.8 8.1 2.8 10 0" stroke="#fff6f0" strokeWidth="2.6" strokeLinecap="round" fill="none" />
            )}

            {/* a heart on the belly */}
            <path
              d="M60 79.4s-4.4-2.6-4.4-5.2a2.5 2.5 0 0 1 4.4-1.5 2.5 2.5 0 0 1 4.4 1.5c0 2.6-4.4 5.2-4.4 5.2z"
              fill="#fff6f0"
              opacity="0.28"
            />
          </svg>
        </motion.button>

        <AnimatePresence>
          {hearts.map((h) => (
            <motion.span
              key={h.id}
              className="mascot-heart"
              initial={{ opacity: 0, y: 0, scale: 0.5 }}
              animate={{ opacity: [0, 1, 0], y: -46, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.4, ease: 'easeOut' }}
              style={{ left: `calc(50% + ${h.x}px)` }}
            >
              <HeartSigil size={12} />
            </motion.span>
          ))}
        </AnimatePresence>

        {asleep && (
          <motion.span
            className="mascot-zzz"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.9, 0], y: [-4, -20] }}
            transition={{ duration: 2.6, repeat: Infinity }}
          >
            z z
          </motion.span>
        )}
      </motion.div>
    </div>
  );
}
