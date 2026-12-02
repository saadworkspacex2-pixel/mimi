import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export interface DeckSlide {
  id: string;
  label: string;
  node: ReactNode;
}

interface Props {
  index: number;
  slides: DeckSlide[];
}

/**
 * The phone is a little house with four rooms, side by side.
 * Tapping the bar below does not swap one page for another: the whole row of
 * rooms slides, so GHOR gives way to DIARY from the right, DIARY gives way to
 * DARES, and DARES gives way to AMI, always the same direction.
 */
export function MobileDeck({ index, slides }: Props) {
  return (
    <div className="deck">
      <motion.div
        className="deck-track"
        animate={{ x: `-${index * 100}%` }}
        initial={false}
        transition={{ type: 'spring', stiffness: 250, damping: 30, mass: 0.9 }}
      >
        {slides.map((slide, i) => (
          <section
            key={slide.id}
            className={`deck-slide${i === index ? ' is-on' : ''}`}
            aria-label={slide.label}
            aria-hidden={i !== index}
          >
            {slide.node}
          </section>
        ))}
      </motion.div>
    </div>
  );
}
