import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PEOPLE, type Member, type Profile } from '../../shared/types';
import { IconArrow, IconHeart, IconLock } from './Icons';
import { LogoBadge } from './Logo';

interface Props {
  profiles: Record<Member, Profile> | null;
  onPick: (member: Member) => void;
}

const PHOTOS: Record<Member, string> = { saad: '/media/saad.jpg', mimi: '/media/mimi.jpg' };

const LINES: Record<Member, string> = {
  saad: 'likhe, code kore, tomake niye bhabe',
  mimi: 'boi pore, hashe, chup chap sob bujhe ney',
};

export function Onboarding({ profiles, onPick }: Props) {
  const [chosen, setChosen] = useState<Member | null>(null);

  return (
    <div className="onboard">
      <div className="onboard-inner">
        <motion.div
          className="onboard-mark"
          initial={{ opacity: 0, y: -12, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 170, damping: 17 }}
        >
          <LogoBadge size={56} />
        </motion.div>

        <motion.p
          className="onboard-kicker"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          ek device, ek porichoy
        </motion.p>

        <motion.h1
          className="onboard-title"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.08 }}
        >
          tumi ke?
        </motion.h1>

        <motion.p
          className="onboard-note"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.16 }}
        >
          Ekbar bachho, tarpor ei ghor ta tomar. Eta ar bodlano jabe na.
        </motion.p>

        <div className="onboard-cards">
          {(['mimi', 'saad'] as Member[]).map((id, i) => {
            const profile = profiles?.[id];
            const photo = profile?.photo || PHOTOS[id];
            const dim = chosen !== null && chosen !== id;
            const active = chosen === id;
            return (
              <motion.button
                key={id}
                className={`who-card${active ? ' is-chosen' : ''}${dim ? ' is-dim' : ''}`}
                onClick={() => setChosen(id)}
                initial={{ opacity: 0, y: 26, scale: 0.96 }}
                animate={{ opacity: dim ? 0.45 : 1, y: 0, scale: active ? 1.02 : 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 24, delay: 0.1 + i * 0.09 }}
                whileHover={{ y: -4 }}
                aria-pressed={active}
              >
                <span className="who-photo">
                  {photo ? <img src={photo} alt={profile?.displayName ?? PEOPLE[id].name} /> : <span className="who-initial">{PEOPLE[id].initial}</span>}
                  <span className="who-ring" />
                </span>
                <span className="who-name">{profile?.displayName ?? PEOPLE[id].name}</span>
                <span className="who-tag">{profile?.tagline || LINES[id]}</span>
                <span className="who-pick">
                  {active ? 'ei ami' : 'ami ei'}
                  <IconArrow width={13} height={13} />
                </span>
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence>
          {chosen && (
            <motion.div
              className="onboard-confirm"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 260, damping: 26 }}
            >
              <IconLock width={14} height={14} />
              <span>
                Tumi <b>{profiles?.[chosen]?.displayName ?? PEOPLE[chosen].name}</b>. Ei choice ta pichone fera jabe na.
              </span>
              <button className="btn-primary" onClick={() => onPick(chosen)}>
                <IconHeart width={14} height={14} />
                Haan, ami {PEOPLE[chosen].name}
              </button>
              <button className="btn-ghost" onClick={() => setChosen(null)}>
                na, abar dekhi
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
