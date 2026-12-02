import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { MOODS, PEOPLE, type Member, type Media } from '../../shared/types';
import { IconArrowLeft, IconCheck, IconFeather } from './Icons';
import { RichEditor } from './RichEditor';
import { todayISO } from '../lib/format';
import { plainText } from '../lib/plain';
import { useEscape } from '../lib/hooks';

interface Props {
  open: boolean;
  member: Member;
  onClose: () => void;
  onUpload: (files: File[]) => Promise<Media[]>;
  onSubmit: (input: { title: string; body: string; bodyHtml: string; date: string; mood: string }) => Promise<void>;
}

export function DiaryComposer({ open, member, onClose, onUpload, onSubmit }: Props) {
  useEscape(open, onClose);
  const [title, setTitle] = useState('');
  const [html, setHtml] = useState('');
  const [date, setDate] = useState(todayISO());
  const [mood, setMood] = useState<string>(MOODS[1]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setHtml('');
    setDate(todayISO());
    setMood(MOODS[1]);
  }, [open]);

  const hasSomething = Boolean(title.trim() || plainText(html));

  const publish = async () => {
    if (!hasSomething || busy) return;
    setBusy(true);
    try {
      await onSubmit({ title: title.trim(), body: plainText(html), bodyHtml: html, date, mood });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="write"
          initial={{ opacity: 0, y: 26 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ type: 'spring', stiffness: 220, damping: 26 }}
        >
          <div className="write-bar">
            <button className="icon-btn" onClick={onClose} aria-label="Back">
              <IconArrowLeft />
            </button>
            <span className="write-who">
              <IconFeather width={13} height={13} />
              {PEOPLE[member].name} likhche
            </span>
            <button className="btn-primary write-publish" onClick={() => void publish()} disabled={!hasSomething || busy}>
              <IconCheck width={14} height={14} />
              {busy ? 'rakhchi…' : 'Page rakho'}
            </button>
          </div>

          <div className="write-body">
            <div className="write-meta">
              <label className="write-date">
                <span>tarikh</span>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
              <div className="mood-row">
                {MOODS.map((m) => (
                  <button key={m} type="button" className={`mood${mood === m ? ' is-on' : ''}`} onClick={() => setMood(m)}>
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <input
              className="write-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Shironam…"
              maxLength={90}
              aria-label="Diary title"
            />

            <RichEditor
              value={html}
              onChange={setHtml}
              onUpload={async (files) => {
                const media = await onUpload(files);
                return media.map((m) => m.url);
              }}
              placeholder="Ajker kotha likho… chhobi drag koro jekhane chao."
              minHeight={300}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
