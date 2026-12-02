import { useMemo, useState } from 'react';
import { PEOPLE, REACTIONS, type Media, type Member, type Post, type ReactionKind } from '../../shared/types';
import { IconClose, IconSend, IconTrash, REACTION_ICONS } from './Icons';
import { Avatar } from './Avatar';
import { MediaGrid } from './MediaGrid';
import { timeAgo } from '../lib/format';
import { burst } from '../lib/hooks';
import { AnimatePresence, motion } from 'framer-motion';

interface Props {
  post: Post;
  me: Member;
  query: string;
  index: number;
  onReact: (id: string, kind: ReactionKind, at: { x: number; y: number }) => void;
  onComment: (id: string, text: string) => Promise<void>;
  onDelete: (id: string) => void;
  onOpenMedia: (m: Media) => void;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'ig'));
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? <mark key={i}>{part}</mark> : <span key={i}>{part}</span>,
      )}
    </>
  );
}

export function PostCard({ post, me, query, index, onReact, onComment, onDelete, onOpenMedia }: Props) {
  const [openComments, setOpenComments] = useState(post.comments.length > 0 && index === 0);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const person = PEOPLE[post.author];
  const total = useMemo(
    () => Object.values(post.reactions).reduce((n, list) => n + list.length, 0),
    [post.reactions],
  );
  const mine = REACTIONS.filter((r) => post.reactions[r.id]?.includes(me)).map((r) => r.id);

  const send = async () => {
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await onComment(post.id, text);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <article className="glass post reveal" style={{ transitionDelay: `${Math.min(index, 6) * 55}ms` }}>
      <div className="post-head">
        <Avatar member={post.author} size="md" />
        <div className="post-who">
          <span className="post-name">{person.name}</span>
          <span className="post-time">{timeAgo(post.createdAt)}</span>
        </div>
        <button
          className="icon-btn post-menu"
          onClick={() => setConfirming((v) => !v)}
          aria-label="Delete post"
          title="Mucho"
        >
          {confirming ? <IconClose /> : <IconTrash />}
        </button>
        {confirming && (
          <button
            className="btn-ghost"
            onClick={() => {
              setConfirming(false);
              onDelete(post.id);
            }}
          >
            sure? mucho
          </button>
        )}
      </div>

      {post.text && (
        <p className="post-text">
          <Highlight text={post.text} query={query} />
        </p>
      )}

      {post.media.length > 0 && <MediaGrid media={post.media} onOpen={onOpenMedia} />}

      <div className="post-actions">
        {REACTIONS.map((r) => {
          const list = post.reactions[r.id] ?? [];
          const active = mine.includes(r.id);
          return (
            <button
              key={r.id}
              className={`reaction${active ? ' is-on' : ''}`}
              onClick={(e) => {
                const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                const at = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
                if (!active) burst(at.x, at.y, r.id, 8);
                onReact(post.id, r.id, at);
              }}
              aria-pressed={active}
              title={active ? `You ${r.label} this` : r.label}
            >
              <span className="glyph">
                <Glyph kind={r.id} on={active} />
              </span>
              {list.length > 0 && <b key={`${r.id}-${list.length}`} className="bump">{list.length}</b>}
            </button>
          );
        })}
        <span className="action-spacer" />
        <button className="action-link" onClick={() => setOpenComments((v) => !v)}>
          {post.comments.length > 0 ? `${post.comments.length} comment${post.comments.length > 1 ? 's' : ''}` : 'comment'}
        </button>
      </div>

      {total > 0 && !openComments && (
        <p className="post-foot" style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--ink-faint)' }}>
          {total} ta reaction
          {post.comments.length > 0 ? ` · ${post.comments.length} ta kotha` : ''}
        </p>
      )}

      <AnimatePresence initial={false}>
      {openComments && (
        <motion.div
          className="comments"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
          {post.comments.map((c, i) => (
            <div className="comment" key={c.id} style={{ animationDelay: `${i * 35}ms` }}>
              <Avatar member={c.author} size="sm" />
              <div className="comment-body">
                <b>{PEOPLE[c.author].name}</b>
                <Highlight text={c.text} query={query} />
              </div>
            </div>
          ))}
          <div className="comment-form">
            <Avatar member={me} size="sm" ring />
            <input
              className="comment-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void send();
                }
              }}
              placeholder={`${PEOPLE[me].name} hisebe likho…`}
              aria-label="Write a comment"
            />
            <button className="comment-send" onClick={() => void send()} disabled={!draft.trim() || sending}>
              <IconSend width={13} height={13} />
            </button>
          </div>
        </motion.div>
      )}
      </AnimatePresence>
    </article>
  );
}

function Glyph({ kind, on }: { kind: ReactionKind; on: boolean }) {
  const Icon = REACTION_ICONS[kind];
  return <Icon width={16} height={16} strokeWidth={on ? 2 : 1.5} />;
}
