import { PEOPLE, type Diary } from '../../shared/types';
import { Avatar } from './Avatar';
import { dateParts } from '../lib/format';
import { IconFeather } from './Icons';

interface Props {
  diaries: Diary[];
  query: string;
  onOpen: (d: Diary) => void;
  onNew: () => void;
}

export function DiaryRail({ diaries, query, onOpen, onNew }: Props) {
  const q = query.trim().toLowerCase();
  const newestFirst = [...diaries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const list = q
    ? newestFirst.filter((d) =>
        `${d.title} ${d.body} ${d.mood} ${PEOPLE[d.author].name} ${d.date}`.toLowerCase().includes(q),
      )
    : newestFirst;

  return (
    <aside className="glass panel reveal rail-right" style={{ transitionDelay: '90ms' }}>
      <div className="panel-head">
        <h2 className="panel-title">Diary</h2>
        <span className="panel-count">
          {list.length}
          {q ? `/${diaries.length}` : ''} page{diaries.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="diary-list">
        {list.map((d) => {
          const { day, month, year } = dateParts(d.date);
          return (
            <button
              key={d.id}
              className="diary-item reveal"
              onClick={() => onOpen(d)}
              aria-label={`Open diary page ${d.date}`}
            >
              <span className="diary-date">
                {day} {month}
                <span className="year">{year}</span>
              </span>
              <span className="diary-title">{d.title}</span>
              <span className="diary-meta">
                {d.mood}
                <span className="dot">·</span>
                <Avatar member={d.author} size="xs" />
                {PEOPLE[d.author].name}
                {d.media.length > 0 && (
                  <>
                    <span className="dot">·</span>
                    {d.media.length} media
                  </>
                )}
              </span>
            </button>
          );
        })}
      </div>

      {list.length === 0 && (
        <div className="empty">
          <b>{q ? 'kichu pai ni' : 'ekhono khali'}</b>
          {q ? 'onno kotha diye khojo' : 'prothom page ta lekho'}
        </div>
      )}

      <button className="btn-primary diary-new" onClick={onNew}>
        <IconFeather width={14} height={14} />
        Notun diary page
      </button>
    </aside>
  );
}
