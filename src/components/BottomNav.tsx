import { motion } from 'framer-motion';
import { IconBook, IconHome, IconReplay, IconSpark, IconUser } from './Icons';

export type Tab = 'home' | 'diary' | 'dares' | 'me';
/** the bar also carries a way back to the story, which is not a room of the app */
export type NavItem = Tab | 'previous';

interface Props {
  active: Tab;
  onTab: (tab: NavItem) => void;
}

const ITEMS: { id: NavItem; label: string; Icon: (p: { width?: number; height?: number }) => JSX.Element }[] = [
  { id: 'previous', label: 'Previous', Icon: IconReplay },
  { id: 'home', label: 'Ghor', Icon: IconHome },
  { id: 'diary', label: 'Diary', Icon: IconBook },
  { id: 'dares', label: 'Dares', Icon: IconSpark },
  { id: 'me', label: 'Ami', Icon: IconUser },
];

export function BottomNav({ active, onTab }: Props) {
  return (
    <nav className="bottom-nav" aria-label="Sections">
      {ITEMS.map(({ id, label, Icon }) => {
        const on = active === id;
        return (
          <button key={id} className={`bn-item${on ? ' is-on' : ''}`} onClick={() => onTab(id)} aria-current={on}>
            {on && <motion.span className="bn-pill" layoutId="bn-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="bn-icon">
              <Icon width={19} height={19} />
            </span>
            <span className="bn-label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
