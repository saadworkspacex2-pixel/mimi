import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  PEOPLE,
  other,
  type Dare,
  type Diary,
  type Media,
  type Member,
  type Post,
  type Profile,
  type ReactionKind,
  type State,
} from '../shared/types';
import { api, LockedError } from './lib/api';
import { useMediaQuery, usePointerGlass, useReveal, useScrolled, useStored } from './lib/hooks';
import { useRouter } from './lib/router';
import { TopBar } from './components/TopBar';
import { Composer } from './components/Composer';
import { PostCard } from './components/PostCard';
import { DiaryRail } from './components/DiaryRail';
import { DiaryPage } from './components/DiaryPage';
import { DiaryComposer } from './components/DiaryComposer';
import { DareBoard } from './components/DareBoard';
import { Lightbox } from './components/Lightbox';
import { ProfilePage } from './components/ProfilePage';
import { Onboarding } from './components/Onboarding';
import { LockScreen } from './components/LockScreen';
import { Mascot } from './components/Mascot';
import { PageBoundary } from './components/PageBoundary';
import { MobileDeck } from './components/MobileDeck';
import { FacesProvider } from './components/Avatar';
import { BottomNav, type NavItem, type Tab } from './components/BottomNav';
import { IconHeart, IconSpark } from './components/Icons';

/** the day the story says it all started */
const TOGETHER_SINCE = new Date(2026, 8, 10);

interface Toast {
  id: number;
  text: string;
}

export default function App() {
  const { route, go } = useRouter();
  const [state, setState] = useState<State | null>(null);
  const [member, setMember] = useStored<Member | null>('heartspace.who', null);
  const [night, setNight] = useStored<boolean>('heartspace.night', false);
  const [query, setQuery] = useState('');
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [writing, setWriting] = useState(false);
  const [lightbox, setLightbox] = useState<Media | null>(null);
  const [tab, setTab] = useState<Tab>('home');
  const [note, setNote] = useState<{ text: string; id: number } | null>(null);
  const [locked, setLocked] = useState(false);
  /* bumped when a page ever renders nothing, so we can remount it instead of showing a hole */
  const [epoch, setEpoch] = useState(0);
  const pageRef = useRef<HTMLDivElement | null>(null);

  const tight = useScrolled(50);
  const isMobile = useMediaQuery('(max-width: 860px)');
  usePointerGlass();

  const toast = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    window.setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  const say = useCallback((text: string) => setNote({ text, id: Date.now() }), []);

  /* ------------------------------------------------------------- boot */

  useEffect(() => {
    document.documentElement.dataset.theme = night ? 'night' : 'day';
  }, [night]);

  const loadState = useCallback(
    (quiet = false) =>
      api
        .state()
        .then((s) => {
          setState(s);
          setLocked(false);
          return s;
        })
        .catch((err: unknown) => {
          if (err instanceof LockedError) {
            setLocked(true);
            return null;
          }
          if (!quiet) toast('server er sathe jog hoye parlam na');
          return null;
        }),
    [toast],
  );

  useEffect(() => {
    let alive = true;
    api
      .state()
      .then((s) => {
        if (!alive) return;
        setState(s);
        setLocked(false);
        const from = new URLSearchParams(location.search).get('from');
        if (from === 'story') window.setTimeout(() => toast('Golpo sesh, ekhon amader ghor ♡'), 700);
      })
      .catch((err: unknown) => {
        if (!alive) return;
        if (err instanceof LockedError) {
          setLocked(true);
          return;
        }
        toast('server er sathe jog hoye parlam na');
      });
    return () => {
      alive = false;
    };
  }, [toast]);

  useReveal([state?.posts.length, state?.diaries.length, state?.dares.length, query, route.name, member]);

  /* one key per page, so switching pages always remounts instead of waiting on an exit */
  const pageKey =
    route.name === 'diary' ? `diary-${route.id}` : route.name === 'profile' ? `u-${route.member}` : route.name;

  /* a page must never render nothing: if the slot comes up empty, remount it once */
  /* which room of the phone deck is showing: Ghor, Diary, Dares, Ami */
  const tabIndex = tab === 'diary' ? 1 : tab === 'dares' ? 2 : tab === 'me' ? 3 : 0;
  const deckIndex = route.name === 'profile' ? 3 : tabIndex;
  const deckOn = isMobile && !!member && !locked && (route.name === 'home' || route.name === 'profile');

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('deck-mode', deckOn);
    return () => root.classList.remove('deck-mode');
  }, [deckOn]);

  /* a link from the story can name the room it wants: /app/?room=diary */
  useEffect(() => {
    if (!member) return;
    const url = new URL(location.href);
    const room = url.searchParams.get('room');
    if (!room) return;
    if (room === 'diary' || room === 'dares') setTab(room);
    else if (room === 'me') go(`/u/${member}`);
    url.searchParams.delete('room');
    history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
  }, [member, go]);

  /* arriving on a diary page or a profile keeps the bar under the right room */
  useEffect(() => {
    if (route.name === 'profile') setTab('me');
    else if (route.name === 'diary') setTab('diary');
  }, [route]);

  const reviveIfEmpty = useCallback(() => {
    window.setTimeout(() => {
      const el = pageRef.current;
      if (el && el.querySelector('.page-slot-body, .page-slot-fallback') === null) setEpoch((n) => n + 1);
    }, 60);
  }, []);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const el = pageRef.current;
      if (el && el.querySelector('.page-slot-body, .page-slot-fallback') === null) setEpoch((n) => n + 1);
    }, 400);
    return () => window.clearTimeout(id);
  }, [pageKey, epoch]);

  /* last line of defence: a stray error anywhere must not eat the screen */
  useEffect(() => {
    const onErr = () => reviveIfEmpty();
    window.addEventListener('error', onErr);
    window.addEventListener('unhandledrejection', onErr);
    return () => {
      window.removeEventListener('error', onErr);
      window.removeEventListener('unhandledrejection', onErr);
    };
  }, [reviveIfEmpty]);

  const days = useMemo(() => Math.max(1, Math.floor((Date.now() - TOGETHER_SINCE.getTime()) / 86_400_000) + 1), []);

  const replacePost = useCallback((post: Post) => {
    setState((prev) => (prev ? { ...prev, posts: prev.posts.map((p) => (p.id === post.id ? post : p)) } : prev));
  }, []);

  /* -------------------------------------------------------- actions */

  const pick = useCallback(
    (who: Member) => {
      setMember(who);
      try {
        localStorage.setItem('heartspace.who.locked', new Date().toISOString());
      } catch {
        /* private mode */
      }
      say(`${PEOPLE[who].name}`);
      go('/', true);
    },
    [setMember, go, say],
  );

  const createPost = useCallback(
    async (text: string, files: File[]) => {
      if (!member) return;
      try {
        const post = await api.createPost({ author: member, text, files });
        setState((prev) => (prev ? { ...prev, posts: [post, ...prev.posts] } : prev));
        toast(files.length ? 'post holo, media soho' : 'post holo');
        say('ki sundor likhla');
      } catch {
        toast('post holo na, abar chesta koro');
      }
    },
    [member, toast, say],
  );

  const react = useCallback(
    (id: string, kind: ReactionKind) => {
      if (!member) return;
      setState((prev) =>
        prev
          ? {
              ...prev,
              posts: prev.posts.map((p) => {
                if (p.id !== id) return p;
                const list = p.reactions[kind] ?? [];
                const next = list.includes(member) ? list.filter((m) => m !== member) : [...list, member];
                return { ...p, reactions: { ...p.reactions, [kind]: next } };
              }),
            }
          : prev,
      );
      api.react(id, member, kind).then(replacePost).catch(() => toast('reaction jay ni'));
    },
    [member, replacePost, toast],
  );

  const comment = useCallback(
    async (id: string, text: string) => {
      if (!member) return;
      try {
        replacePost(await api.comment(id, member, text));
      } catch {
        toast('comment jay ni');
      }
    },
    [member, replacePost, toast],
  );

  const deletePost = useCallback(
    (id: string) => {
      setState((prev) => (prev ? { ...prev, posts: prev.posts.filter((p) => p.id !== id) } : prev));
      api.removePost(id).then(() => toast('post mucha holo')).catch(() => toast('mucha holo na'));
    },
    [toast],
  );

  const addDiary = useCallback(
    async (input: { title: string; body: string; bodyHtml: string; date: string; mood: string }) => {
      if (!member) return;
      try {
        const diary = await api.createDiary({ author: member, ...input, files: [] });
        setState((prev) => {
          if (!prev) return prev;
          const diaries = [diary, ...prev.diaries].sort((a, b) => (a.date < b.date ? 1 : -1));
          return { ...prev, diaries };
        });
        toast('notun page lekha holo ♡');
        say('page ta thakbe');
        go(`/diary/${diary.id}`);
      } catch {
        toast('page rakha jay ni');
      }
    },
    [member, toast, say, go],
  );

  const deleteDiary = useCallback(
    (id: string) => {
      setState((prev) => (prev ? { ...prev, diaries: prev.diaries.filter((d) => d.id !== id) } : prev));
      api.removeDiary(id).catch(() => toast('mucha holo na'));
      go('/');
    },
    [toast, go],
  );

  const addDare = useCallback(
    async (text: string) => {
      if (!member) return;
      try {
        const dare = await api.createDare({ from: member, to: other(member), text });
        setState((prev) => (prev ? { ...prev, dares: [dare, ...prev.dares] } : prev));
        toast('dare pathano holo');
        say('ekta dare!');
      } catch {
        toast('dare jay ni');
      }
    },
    [member, toast, say],
  );

  const toggleDare = useCallback(
    (id: string, done: boolean) => {
      setState((prev) => (prev ? { ...prev, dares: prev.dares.map((d) => (d.id === id ? { ...d, done } : d)) } : prev));
      api.setDare(id, done).then((d: Dare) =>
        setState((prev) => (prev ? { ...prev, dares: prev.dares.map((x) => (x.id === d.id ? d : x)) } : prev)),
      );
      if (done) {
        toast('ekta dare sesh');
        say('hoye gese!');
      }
    },
    [toast, say],
  );

  const deleteDare = useCallback((id: string) => {
    setState((prev) => (prev ? { ...prev, dares: prev.dares.filter((d) => d.id !== id) } : prev));
    api.removeDare(id).catch(() => undefined);
  }, []);

  const upload = useCallback(async (files: File[]): Promise<Media[]> => api.upload(files), []);

  const saveProfile = useCallback(
    async (next: Profile) => {
      try {
        const saved = await api.saveProfile(next.member, next);
        setState((prev) => (prev ? { ...prev, profiles: { ...prev.profiles, [saved.member]: saved } } : prev));
        toast('porichoy save holo');
        say('tomar kotha mone rakhlam');
      } catch {
        toast('save holo na');
      }
    },
    [toast, say],
  );

  const backup = useCallback(() => {
    if (!state) return;
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ami-tumi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('backup download holo');
  }, [state, toast]);

  const onTab = useCallback(
    (next: NavItem) => {
      /* Previous is the story itself: it lives at the root of the same site */
      if (next === 'previous') {
        window.location.href = '/';
        return;
      }
      setTab(next);
      if (!member) return;
      /* on a phone the bar moves the whole deck, it never swaps one page for another */
      if (isMobile) {
        if (next === 'me') {
          go(`/u/${member}`);
          return;
        }
        if (route.name !== 'home') go('/');
        return;
      }
      if (next === 'me') {
        go(`/u/${member}`);
        return;
      }
      go('/');
      window.setTimeout(() => {
        if (next === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
        const target = next === 'diary' ? '.rail-right' : next === 'dares' ? '.rail-left' : null;
        if (target) document.querySelector(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    },
    [member, go, isMobile, route.name],
  );

  /* --------------------------------------------------------------- views */

  const posts = useMemo(() => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    if (!q) return state.posts;
    return state.posts.filter((p) => {
      const hay = `${p.text} ${p.comments.map((c) => c.text).join(' ')} ${PEOPLE[p.author].name}`;
      return hay.toLowerCase().includes(q);
    });
  }, [state, query]);

  const sortedDiaries = useMemo(
    () => [...(state?.diaries ?? [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [state],
  );

  const stats = useMemo(
    () => ({
      posts: state?.posts.length ?? 0,
      pages: state?.diaries.length ?? 0,
      dares: state?.dares.filter((d) => d.done).length ?? 0,
    }),
    [state],
  );

  /* the house is keyed: one word opens it */
  if (locked) {
    return (
      <>
        <Sky />
        <LockScreen onOpen={() => void loadState(true)} />
      </>
    );
  }

  /* first run: pick a person, once */
  if (!member) {
    return (
      <FacesProvider profiles={state?.profiles}>
        <Sky />
        <Onboarding profiles={state?.profiles ?? null} onPick={pick} />
      </FacesProvider>
    );
  }

  const me = member;
  const profiles = state?.profiles ?? null;
  const openProfile = (m: Member) => go(`/u/${m}`);
  const backHome = () => {
    if (tab === 'me') setTab('home');
    go('/');
  };

  /* ------------------------------------------------------- shared pieces
     one feed, one diary rail, one dare board: the desktop grid and the four
     rooms of the phone deck are built from exactly the same nodes. */

  const feedMain = (
<main className="feed">
  <section className="glass hero reveal">
    <div>
      <p className="hero-kicker">dujone mile · 17 chapter · ek ghor</p>
      <h1 className="hero-title">
        tumi <em>&amp;</em> ami,
        <br />
        ei ghore
      </h1>
      <p className="hero-note">Jeta mone rakhte chao, likhe rakho. Chhobi, kotha, voice, ar chhoto chhoto dare.</p>
    </div>
    <div className="hero-count">
      <b>{days}</b>
      <span>
        din
        <br />
        ek sathe
      </span>
    </div>
  </section>

  <Composer member={me} onSubmit={createPost} onToast={toast} />

  {!state && (
    <div className="glass skeleton">
      <div className="sk-line" style={{ width: '38%' }} />
      <div className="sk-line" style={{ width: '82%' }} />
      <div className="sk-line" style={{ width: '64%' }} />
    </div>
  )}

  {state && posts.length === 0 && (
    <div className="glass panel empty reveal">
      <b>{query ? 'khoje kichu pelam na' : 'ekhono kichu nei'}</b>
      {query ? 'onno shobdo diye dekho' : 'prothom post ta tomake likhte hobe'}
    </div>
  )}

  {posts.map((post, i) => (
    <PostCard
      key={post.id}
      post={post}
      me={me}
      query={query}
      index={i}
      onReact={react}
      onComment={comment}
      onDelete={deletePost}
      onOpenMedia={setLightbox}
    />
  ))}

  {state && posts.length > 3 && (
    <p className="feed-end">
      <IconHeart width={11} height={11} />
      ei porjonto · {posts.length} post
    </p>
  )}
</main>
  );

  const diaryRailNode = (
<DiaryRail
    diaries={sortedDiaries}
    query={query}
    onOpen={(d) => go(`/diary/${d.id}`)}
    onNew={() => setWriting(true)}
  />
  );

  const statsNode = (
<section className="glass panel reveal" style={{ transitionDelay: '150ms' }}>
    <div className="panel-head">
      <h2 className="panel-title" style={{ fontSize: 16 }}>
        Amader hisab
      </h2>
      <IconSpark width={13} height={13} style={{ color: 'var(--taupe)' }} />
    </div>
    <div className="stats">
      <div className="stat">
        <b>{stats.posts}</b>
        <span>posts</span>
      </div>
      <div className="stat">
        <b>{stats.pages}</b>
        <span>pages</span>
      </div>
      <div className="stat">
        <b>{stats.dares}</b>
        <span>dares</span>
      </div>
    </div>
  </section>
  );

  const daresNode = (
    <DareBoard dares={state?.dares ?? []} me={me} onAdd={addDare} onToggle={toggleDare} onDelete={deleteDare} />
  );

  const deckProfileMember: Member = route.name === 'profile' ? route.member : me;

  const profileNode = profiles ? (
    <ProfilePage
      profile={profiles[deckProfileMember]}
      viewer={me}
      onBack={backHome}
      onSave={saveProfile}
      onUpload={async (files) => {
        const media = await upload(files);
        return media[0]?.url ?? '';
      }}
      onOpenPhoto={(url) => setLightbox({ id: url, kind: 'image', url, name: 'profile' })}
    />
  ) : null;

  const deckSlides = [
    { id: 'home', label: 'Ghor', node: feedMain },
    { id: 'diary', label: 'Diary', node: <div className="rail deck-rail">{diaryRailNode}{statsNode}</div> },
    { id: 'dares', label: 'Dares', node: <div className="rail deck-rail">{daresNode}</div> },
    { id: 'me', label: 'Ami', node: profileNode },
  ];

  return (
    <FacesProvider profiles={state?.profiles}>
    <Sky />

      <div className={`app${deckOn ? ' is-deck' : ''}`}>
        <TopBar
          me={me}
          profiles={profiles}
          query={query}
          onQuery={setQuery}
          night={night}
          onNight={() => setNight(!night)}
          onBackup={backup}
          onProfile={openProfile}
          tight={tight}
        />

        <div className="page-slot" ref={pageRef}>
          <PageBoundary key={`${pageKey}-${epoch}`} onRecover={() => go('/')}>
            <motion.div
              key={pageKey}
              className="page-slot-body"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            >
                    {route.name === 'home' && (
            isMobile ? (
              <MobileDeck index={deckIndex} slides={deckSlides} />
            ) : (
              <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
                <div className="grid">
                  {daresNode}
                  {feedMain}
                  <div className="rail">
                    {diaryRailNode}
                    {statsNode}
                  </div>
                </div>
              </motion.div>
            )
          )}

{route.name === 'diary' && (
            <motion.div key={`d-${route.id}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <DiaryPage
                diary={sortedDiaries.find((d) => d.id === route.id) ?? null}
                prev={neighbour(sortedDiaries, route.id, -1)}
                next={neighbour(sortedDiaries, route.id, 1)}
                onBack={() => go('/')}
                onDelete={deleteDiary}
                onOpen={(d) => go(`/diary/${d.id}`)}
                onOpenMedia={setLightbox}
              />
            </motion.div>
          )}

          {route.name === 'profile' && profiles && (
            isMobile ? (
              <MobileDeck index={3} slides={deckSlides} />
            ) : (
            <motion.div key={`p-${route.member}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
              <ProfilePage
                profile={profiles[route.member]}
                viewer={me}
                onBack={() => go('/')}
                onSave={saveProfile}
                onUpload={async (files) => {
                  const media = await upload(files);
                  return media[0]?.url ?? '';
                }}
                onOpenPhoto={(url) => setLightbox({ id: url, kind: 'image', url, name: 'profile' })}
              />
            </motion.div>
            )
          )}

          {route.name === 'notfound' && (
            <motion.div key="nf" className="glass panel empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <b>ei page ta pelam na</b>
              <button className="btn-ghost" style={{ marginTop: 12 }} onClick={() => go('/')}>
                ghore firo
              </button>
            </motion.div>
          )}
            </motion.div>
          </PageBoundary>
        </div>
      </div>

      <Mascot note={note} night={night} />
      <BottomNav active={route.name === 'profile' && route.member === me ? 'me' : tab} onTab={onTab} />

      <DiaryComposer
        open={writing}
        member={me}
        onClose={() => setWriting(false)}
        onUpload={upload}
        onSubmit={addDiary}
      />

      <Lightbox media={lightbox} onClose={() => setLightbox(null)} />

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" key={t.id}>
            <IconHeart width={13} height={13} />
            {t.text}
          </div>
        ))}
      </div>

    </FacesProvider>
  );
}

function neighbour(list: Diary[], id: string, dir: number): Diary | null {
  const at = list.findIndex((d) => d.id === id);
  if (at === -1) return null;
  return list[at + dir] ?? null;
}

function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <span className="bloom bloom-a" />
      <span className="bloom bloom-b" />
      <span className="bloom bloom-c" />
    </div>
  );
}
