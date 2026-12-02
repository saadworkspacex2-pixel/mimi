import { PEOPLE, type Diary, type Media } from '../../shared/types';
import { dateParts, timeAgo } from '../lib/format';
import { IconClose, IconTrash } from './Icons';
import { MediaGrid } from './MediaGrid';
import { useEscape } from '../lib/hooks';

interface Props {
  diary: Diary | null;
  onClose: () => void;
  onDelete: (id: string) => void;
  onOpenMedia: (m: Media) => void;
}

export function DiaryReader({ diary, onClose, onDelete, onOpenMedia }: Props) {
  useEscape(Boolean(diary), onClose);
  if (!diary) return null;
  const { day, month, year } = dateParts(diary.date);
  const person = PEOPLE[diary.author];

  return (
    <div className="scrim" onClick={onClose} role="dialog" aria-modal="true" aria-label={diary.title}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <button className="sheet-close" onClick={onClose} aria-label="Close">
          <IconClose />
        </button>
        <p className="sheet-date">
          {day} {month} {year}
        </p>
        <h2>{diary.title}</h2>
        <p className="diary-meta" style={{ marginBottom: 14 }}>
          {diary.mood}
          <span className="dot">·</span>
          {person.name}
          <span className="dot">·</span>
          lekha {timeAgo(diary.createdAt)}
        </p>
        <div className="sheet-body">{diary.body}</div>
        {diary.media.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <MediaGrid media={diary.media} onOpen={onOpenMedia} />
          </div>
        )}
        <div className="sheet-actions">
          <button className="btn-ghost" onClick={onClose}>
            Bondho koro
          </button>
          <button
            className="btn-ghost"
            style={{ marginLeft: 'auto', color: 'var(--blush)' }}
            onClick={() => onDelete(diary.id)}
          >
            <IconTrash width={13} height={13} /> Mucho
          </button>
        </div>
      </div>
    </div>
  );
}
