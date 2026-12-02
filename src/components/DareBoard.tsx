import { useState } from 'react';
import { PEOPLE, type Dare, type Member } from '../../shared/types';
import { Avatar } from './Avatar';
import { IconCheck, IconTrash } from './Icons';

interface Props {
  dares: Dare[];
  me: Member;
  onAdd: (text: string) => Promise<void>;
  onToggle: (id: string, done: boolean) => void;
  onDelete: (id: string) => void;
}

export function DareBoard({ dares, me, onAdd, onToggle, onDelete }: Props) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const open = dares.filter((d) => !d.done).length;
  const done = dares.filter((d) => d.done).length;
  const other: Member = me === 'saad' ? 'mimi' : 'saad';

  const submit = async () => {
    const body = text.trim();
    if (!body || busy) return;
    setBusy(true);
    try {
      await onAdd(body);
      setText('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="glass panel reveal rail-left" style={{ transitionDelay: '40ms' }}>
      <div className="panel-head">
        <h2 className="panel-title">Dares</h2>
        <span className="panel-count">
          {open} open · {done} done
        </span>
      </div>

      <div className="dare-list">
        {dares.map((d, i) => (
          <div
            key={d.id}
            className={`dare${d.done ? ' is-done' : ''}`}
            style={{ animationDelay: `${Math.min(i, 5) * 45}ms` }}
          >
            <p className="dare-who">
              <Avatar member={d.from} size="xs" />
              <b>{PEOPLE[d.from].name}</b> → <Avatar member={d.to} size="xs" /> <b>{PEOPLE[d.to].name}</b>
            </p>
            <p className="dare-text">{d.text}</p>
            <div className="dare-foot">
              <button
                className={`dare-btn${d.done ? ' is-on' : ''}`}
                onClick={() => onToggle(d.id, !d.done)}
              >
                {d.done ? (
                  <>
                    <IconCheck width={11} height={11} style={{ verticalAlign: '-1px', marginRight: 4 }} />
                    kora hoyeche
                  </>
                ) : (
                  'korechi'
                )}
              </button>
              <button className="dare-del" onClick={() => onDelete(d.id)} aria-label="Delete dare">
                <IconTrash />
              </button>
            </div>
          </div>
        ))}
      </div>

      {dares.length === 0 && (
        <div className="empty">
          <b>ekta dare lekho</b>
          chotto ekta kaj, dujone mile
        </div>
      )}

      <div className="dare-compose">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder={`${PEOPLE[me].name} → ${PEOPLE[other].name}… ekta dare lekho`}
          aria-label="Write a dare"
        />
        <div className="dare-compose-foot">
          <span className="dare-hint">
            {PEOPLE[me].name} → {PEOPLE[other].name}
          </span>
          <button className="btn-ghost" style={{ marginLeft: 'auto' }} onClick={() => void submit()} disabled={!text.trim() || busy}>
            dare dao
          </button>
        </div>
      </div>
    </aside>
  );
}
