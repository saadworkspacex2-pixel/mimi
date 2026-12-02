import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { PEOPLE, type Diary, type Media } from '../../shared/types';
import { dateParts, timeAgo } from '../lib/format';
import { Avatar } from './Avatar';
import { IconArrowLeft, IconArrow, IconFeather, IconTrash, IconClose } from './Icons';
import { MediaGrid } from './MediaGrid';

interface Props {
  diary: Diary | null;
  prev: Diary | null;
  next: Diary | null;
  onBack: () => void;
  onDelete: (id: string) => void;
  onOpen: (d: Diary) => void;
  onOpenMedia: (m: Media) => void;
}

function toParagraphs(text: string): string {
  return text
    .split(/\n{1,}/)
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/[<>]/g, '')}</p>`)
    .join('');
}

export function DiaryPage({ diary, prev, next, onBack, onDelete, onOpen, onOpenMedia }: Props) {
  const reduce = useReducedMotion();
  const [typed, setTyped] = useState('');
  const [confirm, setConfirm] = useState(false);

  const stamp = useMemo(() => {
    if (!diary) return '';
    const { day, month, year } = dateParts(diary.date);
    return `${day} ${month} ${year}`;
  }, [diary]);

  /* the date writes itself in, letter by letter */
  useEffect(() => {
    setConfirm(false);
    if (!stamp) return;
    if (reduce) {
      setTyped(stamp);
      return;
    }
    setTyped('');
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setTyped(stamp.slice(0, i));
      if (i >= stamp.length) window.clearInterval(id);
    }, 62);
    return () => window.clearInterval(id);
  }, [stamp, reduce]);

  if (!diary) {
    return (
      <div className="diary-page">
        <div className="diary-page-inner paper">
          <button className="icon-btn diary-back" onClick={onBack} aria-label="Back">
            <IconArrowLeft />
          </button>
          <p className="empty">
            <b>ei page ta nei</b>
            hoyto mucha hoye geche
          </p>
        </div>
      </div>
    );
  }

  const person = PEOPLE[diary.author];

  const onProseClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'IMG') {
      const src = (target as HTMLImageElement).getAttribute('src') ?? '';
      if (src) onOpenMedia({ id: src, kind: 'image', url: src, name: 'page photo' });
    }
  };

  return (
    <motion.div
      className="diary-page"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <article className="diary-page-inner paper">
        <div className="diary-page-top">
          <button className="icon-btn" onClick={onBack} aria-label="Back">
            <IconArrowLeft />
          </button>
          <span className="diary-page-who">
            <IconFeather width={12} height={12} />
            <Avatar member={diary.author} size="xs" />
            {person.name} er page
          </span>
          {confirm ? (
            <span className="diary-page-confirm">
              <button className="btn-ghost" onClick={() => onDelete(diary.id)}>
                <IconTrash width={12} height={12} /> mucho
              </button>
              <button className="icon-btn" onClick={() => setConfirm(false)} aria-label="Cancel">
                <IconClose />
              </button>
            </span>
          ) : (
            <button className="icon-btn" onClick={() => setConfirm(true)} aria-label="Delete page">
              <IconTrash />
            </button>
          )}
        </div>

        <h1 className="diary-page-date" aria-label={stamp}>
          {typed}
          <span className="type-caret" aria-hidden="true" />
        </h1>

        <p className="diary-page-mood">
          {diary.mood}
          <span className="dot">·</span>
          {timeAgo(diary.createdAt)}
        </p>

        <h2 className="diary-page-title">{diary.title}</h2>

        <div
          className="prose diary-page-prose"
          onClick={onProseClick}
          dangerouslySetInnerHTML={{ __html: diary.bodyHtml || toParagraphs(diary.body) }}
        />

        {diary.media.length > 0 && (
          <div className="diary-page-media">
            <MediaGrid media={diary.media} onOpen={onOpenMedia} />
          </div>
        )}

        <div className="diary-page-end" aria-hidden="true">
          <span />
          <IconFeather width={13} height={13} />
          <span />
        </div>

        <nav className="diary-page-nav">
          <button
            className="page-nav-btn"
            disabled={!prev}
            onClick={() => prev && onOpen(prev)}
          >
            <IconArrowLeft width={14} height={14} />
            <span>{prev ? dateParts(prev.date).day + ' ' + dateParts(prev.date).month : 'prothom page'}</span>
          </button>
          <span className="page-nav-mid">ei kotha gulo ekhane thakbe</span>
          <button className="page-nav-btn" disabled={!next} onClick={() => next && onOpen(next)}>
            <span>{next ? dateParts(next.date).day + ' ' + dateParts(next.date).month : 'shesh page'}</span>
            <IconArrow width={14} height={14} />
          </button>
        </nav>
      </article>
    </motion.div>
  );
}
