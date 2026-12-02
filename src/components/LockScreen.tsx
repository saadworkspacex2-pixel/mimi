import { useState } from 'react';
import { motion } from 'framer-motion';
import { api, LockedError } from '../lib/api';
import { LogoBadge } from './Logo';
import { IconLock } from './Icons';

/** the house is behind one shared word; this is the one door */
export function LockScreen({ onOpen }: { onOpen: () => void }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = key.trim();
    if (!value || busy) return;
    setBusy(true);
    setWrong(false);
    try {
      await api.unlock(value);
      onOpen();
    } catch (err) {
      setWrong(!(err instanceof LockedError));
      setBusy(false);
    }
  };

  return (
    <div className="lock-screen">
      <motion.form
        className="glass lock-card"
        onSubmit={submit}
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="lock-mark">
          <LogoBadge size={54} />
        </div>
        <p className="lock-kicker">ekta chabi lagbe</p>
        <h1 className="lock-title">ei ghor ta tala diye rakha</h1>
        <p className="lock-note">Amader kotha ta ekhane. Chabi ta jene rakho.</p>

        <label className="lock-field">
          <IconLock width={14} height={14} />
          <input
            type="password"
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setWrong(false);
            }}
            placeholder="chabi dao"
            autoComplete="current-password"
            autoFocus
            aria-label="Chabi"
          />
        </label>

        <motion.button className="lock-btn" type="submit" disabled={busy || !key.trim()} whileTap={{ scale: 0.97 }}>
          {busy ? 'kholchi…' : 'kholo'}
        </motion.button>

        {wrong && <p className="lock-wrong">oi chabi ta milche na, arekbar dekho.</p>}
      </motion.form>
    </div>
  );
}
