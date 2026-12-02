import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PEOPLE, other, type Member, type Profile } from '../../shared/types';
import {
  IconClose,
  IconDownload,
  IconFeather,
  IconMoon,
  IconReplay,
  IconSearch,
  IconSun,
  IconUser,
} from './Icons';
import { useClickOutside, useEscape } from '../lib/hooks';
import { HeartSigil, LogoMark } from './Logo';

interface Props {
  me: Member;
  profiles: Record<Member, Profile> | null;
  query: string;
  onQuery: (q: string) => void;
  night: boolean;
  onNight: () => void;
  onBackup: () => void;
  onProfile: (m: Member) => void;
  tight: boolean;
}

export function TopBar({ me, profiles, query, onQuery, night, onNight, onBackup, onProfile, tight }: Props) {
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const input = useRef<HTMLInputElement | null>(null);

  useClickOutside<HTMLDivElement>(open, () => setOpen(false));
  useEscape(open, () => setOpen(false));
  useEscape(searching, () => {
    setSearching(false);
    onQuery('');
  });

  const mate = other(me);
  const mine = profiles?.[me];
  const theirs = profiles?.[mate];
  const wide = searching || query.length > 0;

  const startSearch = () => {
    setSearching(true);
    window.setTimeout(() => input.current?.focus(), 90);
  };

  const stopSearch = () => {
    setSearching(false);
    onQuery('');
  };

  return (
    <header className={`topbar${tight ? ' is-tight' : ''}`}>
      <a
        className="brand"
        href="/"
        onClick={(e) => {
          e.preventDefault();
          onProfile(me);
        }}
        aria-label="ami tumi"
      >
        <span className="brand-mark">
          <LogoMark size={24} />
        </span>
        <span className="brand-text">
          <span className="brand-title">
            ami
            <HeartSigil size={11} className="brand-heart" />
            tumi
          </span>
          <span className="brand-sub">our little house</span>
        </span>
      </a>

      <div className="pop-wrap">
        <button className="btn-ghost pop-trigger" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          <IconFeather width={13} height={13} />
          <span className="m-hide">amader golpo</span>
        </button>
        <AnimatePresence>
          {open && (
            <motion.div
              className="pop"
              role="menu"
              initial={{ opacity: 0, y: -8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="pop-label">amader golpo</p>
              <a className="pop-item" href="/story" onClick={() => setOpen(false)} role="menuitem">
                <IconFeather width={15} height={15} />
                <span className="pop-title">Golpo poro</span>
              </a>
              <a className="pop-item" href="/story?restart=1" onClick={() => setOpen(false)} role="menuitem">
                <IconReplay width={15} height={15} />
                <span className="pop-title">Abar shuru theke dekho</span>
              </a>
              <div className="pop-sep" />
              <button
                className="pop-item"
                onClick={() => {
                  setOpen(false);
                  onBackup();
                }}
                role="menuitem"
              >
                <IconDownload width={15} height={15} />
                <span className="pop-title">Sob kichu save koro</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <span className="topbar-spacer" />

      <div className={`search${wide ? ' is-open' : ''}`}>
        <button
          className="search-icon"
          onClick={() => (wide ? input.current?.focus() : startSearch())}
          aria-label="Khoj koro"
          aria-expanded={wide}
          tabIndex={wide ? -1 : 0}
        >
          <IconSearch width={14} height={14} />
        </button>
        <input
          ref={input}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onFocus={() => setSearching(true)}
          onBlur={() => {
            if (!query) setSearching(false);
          }}
          placeholder="khoj koro…"
          aria-label="Search posts and pages"
          tabIndex={wide ? 0 : -1}
        />
        {wide && (
          <button className="search-clear" onClick={stopSearch} aria-label="Search bondho koro">
            <IconClose width={10} height={10} />
          </button>
        )}
      </div>

      <button
        className="icon-btn"
        onClick={onNight}
        aria-label={night ? 'Switch to day' : 'Switch to night'}
        title={night ? 'Din' : 'Raat'}
      >
        {night ? <IconSun /> : <IconMoon />}
      </button>

      <div className="faces">
        <button
          className="face face-mate"
          onClick={() => onProfile(mate)}
          aria-label={`${PEOPLE[mate].name} er porichoy`}
          title={`${PEOPLE[mate].name} er porichoy`}
        >
          {theirs?.photo ? <img src={theirs.photo} alt={PEOPLE[mate].name} /> : <span>{PEOPLE[mate].initial}</span>}
        </button>
        <motion.button
          className="face face-me"
          onClick={() => onProfile(me)}
          whileTap={{ scale: 0.94 }}
          aria-label="Tomar porichoy"
          title="Tomar porichoy"
        >
          {mine?.photo ? <img src={mine.photo} alt={PEOPLE[me].name} /> : <IconUser width={15} height={15} />}
          <span className="face-dot" />
        </motion.button>
      </div>
    </header>
  );
}
