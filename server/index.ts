import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { flush, isBlankDatabase, load, mutate, persist, ready } from './db.js';
import { closePool, getMedia, initSchema, mediaCount, putMedia, usingDb } from './store.js';
import { loadEnvFile } from './env.js';
import type { Dare, Diary, Media, Member, Post, Profile, ReactionKind } from '../shared/types.js';

/* .env first: a laptop can keep DATABASE_URL out of the shell */
loadEnvFile();

const ROOT = resolve(process.cwd());
/** bundled media, always in the repo */
const SEED_UPLOADS = join(ROOT, 'uploads');
/** where new media goes; point UPLOADS_DIR at the same volume as DATA_DIR */
const UPLOADS = usingDb()
  ? join(tmpdir(), 'heartspace-incoming')
  : process.env.UPLOADS_DIR
    ? resolve(process.env.UPLOADS_DIR)
    : SEED_UPLOADS;
const PORT = Number(process.env.PORT ?? 8787);

mkdirSync(UPLOADS, { recursive: true });

/* a fresh volume starts empty: bring the pictures from the repo with it */
if (UPLOADS !== SEED_UPLOADS && existsSync(SEED_UPLOADS)) {
  for (const file of readdirSync(SEED_UPLOADS)) {
    const to = join(UPLOADS, file);
    if (!existsSync(to)) {
      try {
        copyFileSync(join(SEED_UPLOADS, file), to);
      } catch {
        /* read only volume, or a file in use: never fatal */
      }
    }
  }
}

/* ------------------------------------------------------------------ uploads */

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS),
  filename: (_req, file, cb) => {
    const ext = extname(file.originalname || '') || mimeExt(file.mimetype);
    cb(null, `${Date.now()}-${randomUID()}${ext.toLowerCase()}`);
  },
});

function randomUID(): string {
  return randomUUID().slice(0, 8);
}

function mimeExt(mime: string): string {
  if (mime.includes('png')) return '.png';
  if (mime.includes('jpeg')) return '.jpg';
  if (mime.includes('webp')) return '.webp';
  if (mime.includes('gif')) return '.gif';
  if (mime.includes('quicktime')) return '.mov';
  if (mime.includes('mp4')) return '.mp4';
  if (mime.includes('webm')) return '.webm';
  if (mime.includes('mpeg')) return '.mp3';
  if (mime.includes('wav')) return '.wav';
  if (mime.includes('ogg')) return '.ogg';
  return '';
}

function kindOf(mime: string): Media['kind'] | null {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  return null;
}

const upload = multer({
  storage,
  limits: { fileSize: 80 * 1024 * 1024, files: 6 },
  fileFilter: (_req, file, cb) => cb(null, kindOf(file.mimetype) !== null),
});

function toMedia(files: Express.Multer.File[] | undefined): Omit<Media, 'id'>[] {
  return (files ?? []).map((f) => ({
    kind: kindOf(f.mimetype) ?? 'image',
    url: `/media/${f.filename}`,
    name: f.originalname || f.filename,
    size: f.size,
  })) as Omit<Media, 'id'>[];
}

/** with Postgres, a finished upload moves into the database and leaves no file */
async function stash(files: Express.Multer.File[] | undefined): Promise<void> {
  if (!usingDb() || !files?.length) return;
  for (const file of files) {
    try {
      await putMedia(file.filename, file.mimetype, readFileSync(file.path));
      unlinkSync(file.path);
    } catch (err) {
      console.error('media could not be stored:', (err as Error).message);
    }
  }
}

async function seedMedia(): Promise<void> {
  if (!usingDb()) return;
  if ((await mediaCount()) > 0) return;
  if (!existsSync(SEED_UPLOADS)) return;
  for (const file of readdirSync(SEED_UPLOADS)) {
    const path = join(SEED_UPLOADS, file);
    try {
      if (!statSync(path).isFile()) continue;
      await putMedia(file, mimeFor(file), readFileSync(path));
    } catch (err) {
      console.error('seed media failed:', (err as Error).message);
    }
  }
  console.log(`seeded ${readdirSync(SEED_UPLOADS).length} pictures into postgres`);
}

function mimeFor(name: string): string {
  const ext = extname(name).toLowerCase();
  const map: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.mp4': 'video/mp4',
    '.webm': 'video/webm',
    '.mov': 'video/quicktime',
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.ogg': 'audio/ogg',
  };
  return map[ext] ?? 'application/octet-stream';
}

function asMember(value: unknown, fallback: Member = 'saad'): Member {
  return value === 'mimi' || value === 'saad' ? value : fallback;
}

/* --------------------------------------------------------------------- seed */

function rich(paragraphs: string[]): string {
  return paragraphs.map((t) => `<p>${t}</p>`).join('');
}

function seedIfEmpty(): void {
  if (!isBlankDatabase()) return;
  const state = load();
  const blank =
    state.posts.length === 0 &&
    state.diaries.length === 0 &&
    state.dares.length === 0 &&
    state.profiles.mimi.sections.length === 0;

  const now = Date.now();
  const ago = (mins: number) => new Date(now - mins * 60_000).toISOString();

  mutate((s) => {
    if (blank) {
      const memories: Media[] = [
        { id: randomUUID(), kind: 'image', url: '/media/seed-rose.jpg', name: 'gulab.jpg' },
        { id: randomUUID(), kind: 'image', url: '/media/seed-garden.jpg', name: 'bagan.jpg' },
      ];

      const p1: Post = {
        id: randomUUID(),
        author: 'mimi',
        text: 'Aj shoka theke mone hocche, ei bagan ta amar jonno banaisilo ke? Aajkal mukh ta dekhe mone hoy sob thik ache.',
        media: memories,
        createdAt: ago(48),
        reactions: { love: ['saad'], hug: [], wow: [], haha: [] },
        comments: [
          {
            id: randomUUID(),
            author: 'saad',
            text: 'Ami banaisi. Tomar jonno. Proti bar.',
            createdAt: ago(40),
          },
        ],
      };

      const p2: Post = {
        id: randomUUID(),
        author: 'saad',
        text: 'Nijeke code korechi tomar jonno. 20,000 character, ekta mukh, ar ek jora chokh je tomake dekhe.',
        media: [],
        createdAt: ago(180),
        reactions: { love: ['mimi'], hug: ['mimi'], wow: [], haha: [] },
        comments: [],
      };

      s.posts = [p1, p2];

      const d1Body = [
        'Amra chhate boste giyechilam. Tumi chaa anle, ami tomar kaan e matha rakhlam.',
        'Brishti ta jodi thamto na, ami mone hoy khushi hotam. Ei din ta ami kabhu bhulbo na, karon tumi haschile, ar ami chup chap tomake dekhchilam.',
      ];
      const d2Body = [
        'Bhalobasha mane onek kichu, kintu sob theke beshi: tomake niye chinta kora.',
        'Tumi jokhon asustho hou, amar raat ta lomba hoye jay. Tumi jokhon hasso, amar din ta thik hoye jay.',
      ];
      const d3Body = ['Kichu din boro kichu hoy na. Tumi amar haath dhore thako, ei jinis tai boro.'];

      s.diaries = [
        {
          id: randomUUID(),
          author: 'mimi',
          title: 'The day it rained on the tin roof',
          body: d1Body.join('\n\n'),
          bodyHtml: rich(d1Body),
          date: dayISO(-12),
          mood: 'soft',
          media: [{ id: randomUUID(), kind: 'image', url: '/media/seed-garden.jpg', name: 'brishti.jpg' }],
          createdAt: ago(60 * 24 * 12),
        },
        {
          id: randomUUID(),
          author: 'saad',
          title: 'Bhalobasha mane ki',
          body: d2Body.join('\n\n'),
          bodyHtml: rich(d2Body),
          date: dayISO(-6),
          mood: 'grateful',
          media: [],
          createdAt: ago(60 * 24 * 6),
        },
        {
          id: randomUUID(),
          author: 'mimi',
          title: 'Chhotto ekta din',
          body: d3Body.join('\n\n'),
          bodyHtml: rich(d3Body),
          date: dayISO(-2),
          mood: 'in love',
          media: [],
          createdAt: ago(60 * 24 * 2),
        },
      ];

      s.dares = [
        {
          id: randomUUID(),
          from: 'saad',
          to: 'mimi',
          text: 'Kal pohor bela uthe ekta chhobi pathao, bed hair, no filter.',
          done: false,
          createdAt: ago(300),
        },
        {
          id: randomUUID(),
          from: 'mimi',
          to: 'saad',
          text: 'Ekta gaan likho amar jonno. Chhotto hok, kintu tomar voice e hok.',
          done: false,
          createdAt: ago(1200),
        },
        {
          id: randomUUID(),
          from: 'saad',
          to: 'mimi',
          text: 'Phone rakho 10 minute. Sudhu amar kotha bhalobasha shono.',
          done: true,
          createdAt: ago(4000),
          doneAt: ago(3500),
        },
      ];
    }

    if (s.profiles.mimi.sections.length === 0) {
      s.profiles.mimi = {
        member: 'mimi',
        displayName: 'Mariya Akter Mim',
        tagline: 'MIMI · amar sobcheye pochonder manush',
        photo: '/media/mimi.jpg',
        avatar: '/media/avatar-mimi.jpg',
        sections: [
          {
            id: 'identity',
            title: 'Who she is',
            kicker: 'porichoy',
            icon: 'spark',
            fields: [
              { id: 'name', label: 'Name', value: 'Mariya Akter Mim (MIMI)', kind: 'text' },
              { id: 'age', label: 'Age', value: '15 years (ongoing)', kind: 'text' },
              { id: 'birth', label: 'Birth', value: '13th October, 2011', kind: 'text' },
            ],
          },
          {
            id: 'contact',
            title: 'Where to find her',
            kicker: 'jogajog',
            icon: 'phone',
            fields: [
              { id: 'insta', label: 'Insta', value: 'slow_sundown', kind: 'text' },
              { id: 'number', label: 'Number', value: '+880 1314-888582', kind: 'text' },
              { id: 'address', label: 'Address', value: 'Kholifapara', kind: 'text' },
            ],
          },
          {
            id: 'loves',
            title: 'What she loves',
            kicker: 'bhalolaga',
            icon: 'heart',
            fields: [
              {
                id: 'hobby',
                label: 'Hobby',
                value: 'Reads books (dark romance, thriller, detective), watches C-Drama',
                kind: 'long',
              },
              { id: 'boyfriend', label: 'Boyfriend', value: 'No (no past history)', kind: 'text' },
              {
                id: 'heroes',
                label: 'Imaginary heroes',
                value: 'Got from books',
                kind: 'text',
              },
            ],
          },
          {
            id: 'shelf',
            title: 'On her shelf',
            kicker: 'pora boi',
            icon: 'book',
            fields: [
              {
                id: 'shown',
                label: 'Shown',
                value: 'আম আটির ভেঁপু\nআমার বন্ধু রাশেদ\nঅর্জুন সমগ্র\nচার কিশোর গোয়েন্দা\nঅলকানন্দার নির্বাসন',
                kind: 'list',
              },
            ],
          },
          {
            id: 'dates',
            title: 'Days that matter',
            kicker: 'tarikh',
            icon: 'calendar',
            fields: [
              { id: 'happy', label: 'Happy days', value: '11/11, 17/11', kind: 'text' },
              { id: 'angry', label: 'Angry on me', value: '10th November', kind: 'text' },
              {
                id: 'periods',
                label: 'Periods',
                value: '23 September, before 20th October, 25 November',
                kind: 'long',
              },
            ],
          },
        ],
        updatedAt: new Date().toISOString(),
      };
    }

    if (s.profiles.saad.sections.length === 0) {
      s.profiles.saad = {
        member: 'saad',
        displayName: 'Saad',
        tagline: 'the one who coded her, twice',
        photo: '/media/saad.jpg',
        avatar: '/media/avatar-saad.jpg',
        sections: [
          {
            id: 'identity',
            title: 'Who I am',
            kicker: 'porichoy',
            icon: 'spark',
            fields: [
              { id: 'name', label: 'Name', value: 'Saad', kind: 'text' },
              { id: 'age', label: 'Age', value: 'Likho', kind: 'text' },
              { id: 'birth', label: 'Birth', value: 'Likho', kind: 'text' },
            ],
          },
          {
            id: 'contact',
            title: 'Where to find me',
            kicker: 'jogajog',
            icon: 'phone',
            fields: [
              { id: 'insta', label: 'Insta', value: 'Likho', kind: 'text' },
              { id: 'number', label: 'Number', value: 'Likho', kind: 'text' },
              { id: 'address', label: 'Address', value: 'Rangpur', kind: 'text' },
            ],
          },
          {
            id: 'loves',
            title: 'What I love',
            kicker: 'bhalolaga',
            icon: 'heart',
            fields: [
              { id: 'hobby', label: 'Hobby', value: 'Coding late at night, writing for her', kind: 'long' },
              { id: 'girlfriend', label: 'Girlfriend', value: 'One. Mimi.', kind: 'text' },
            ],
          },
          {
            id: 'dates',
            title: 'Days that matter',
            kicker: 'tarikh',
            icon: 'calendar',
            fields: [
              { id: 'hello', label: 'First hello', value: '10 September', kind: 'text' },
              { id: 'made', label: 'Made this house', value: '29 November', kind: 'text' },
            ],
          },
        ],
        updatedAt: new Date().toISOString(),
      };
    }
  });
}

function dayISO(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

seedIfEmpty();

/* ---------------------------------------------------------------------- api */

/* ------------------------------------------------------- rich text handling */

const ALLOWED_TAGS = new Set([
  'b', 'strong', 'i', 'em', 'u', 's', 'br', 'p', 'div', 'span', 'h2', 'h3',
  'blockquote', 'ul', 'ol', 'li', 'img', 'figure', 'figcaption', 'mark', 'small', 'hr',
]);

const ALLOWED_STYLE = new Set([
  'font-size', 'font-weight', 'font-style', 'text-align', 'text-decoration',
  'font-family', 'line-height', 'color', 'width', 'max-width',
]);

/** A small allow-list sanitiser: no scripts, no handlers, no javascript: urls. */
function sanitizeHtml(input: string): string {
  if (!input) return '';
  let html = String(input).slice(0, 200_000);

  html = html.replace(/<(script|style|iframe|object|embed|link|meta)[\s\S]*?<\/\1>/gi, '');
  html = html.replace(/<(script|style|iframe|object|embed|link|meta)[^>]*\/?>/gi, '');
  html = html.replace(/<!--[\s\S]*?-->/g, '');

  html = html.replace(/<([a-zA-Z0-9]+)((?:[^>"']|"[^"]*"|'[^']*')*)>/g, (whole, tag: string, attrs: string) => {
    const name = tag.toLowerCase();
    if (!ALLOWED_TAGS.has(name)) return '';
    if (name === 'br' || name === 'hr') return `<${name}>`;

    let kept = '';
    if (name === 'img') {
      const src = /src\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const alt = /alt\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
      const url = (src?.[2] ?? src?.[3] ?? '').trim();
      if (!/^\/(media|assets)\//.test(url) && !/^https:\/\//.test(url)) return '';
      kept += ` src="${url.replace(/"/g, '&quot;')}"`;
      if (alt) kept += ` alt="${(alt[2] ?? alt[3] ?? '').replace(/"/g, '&quot;')}"`;
      return `<img${kept} loading="lazy">`;
    }

    const style = /style\s*=\s*("([^"]*)"|'([^']*)')/i.exec(attrs);
    if (style) {
      const raw = style[2] ?? style[3] ?? '';
      const safe = raw
        .split(';')
        .map((decl) => decl.trim())
        .filter((decl) => {
          const prop = decl.split(':')[0]?.trim().toLowerCase() ?? '';
          return ALLOWED_STYLE.has(prop) && !/expression|javascript|url\(/i.test(decl);
        })
        .join('; ');
      if (safe) kept += ` style="${safe.replace(/"/g, '&quot;')}"`;
    }
    return `<${name}${kept}>`;
  });

  html = html.replace(/<\/([a-zA-Z0-9]+)>/g, (whole, tag: string) =>
    ALLOWED_TAGS.has(tag.toLowerCase()) ? `</${tag.toLowerCase()}>` : '',
  );
  return html;
}

function htmlToText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h2|h3|li|blockquote|figure)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const app = express();
app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '3mb' }));

/* --------------------------------------------------------------------- key */
/* no HOUSE_KEY means no lock, which is how it runs on a laptop.
   set it on the host and the whole house sits behind one shared word. */

const HOUSE_KEY = (process.env.HOUSE_KEY ?? '').trim();
const KEY_COOKIE = 'hs_key';
const keyHash = (key: string) => createHash('sha256').update(`heartspace:${key}`).digest('hex').slice(0, 40);
const OPEN = new Set(['/api/unlock', '/api/health']);

function cookie(req: express.Request, name: string): string | null {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

app.use((req, res, next) => {
  if (!HOUSE_KEY) return next();
  const path = req.path;
  const guarded = path.startsWith('/api') || path.startsWith('/media');
  if (!guarded || OPEN.has(path)) return next();
  if (cookie(req, KEY_COOKIE) === keyHash(HOUSE_KEY) || req.get('x-house-key') === HOUSE_KEY) return next();
  if (path.startsWith('/api')) return res.status(401).json({ error: 'locked' });
  if ((req.headers.accept ?? '').includes('text/html')) return res.redirect(302, '/app/?locked=1');
  return res.status(401).type('text').send('locked');
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, up: Math.round(process.uptime()), keyed: Boolean(HOUSE_KEY) });
});

app.post('/api/unlock', (req, res) => {
  if (!HOUSE_KEY) return res.json({ ok: true });
  const key = String((req.body as { key?: unknown })?.key ?? '').trim();
  if (key !== HOUSE_KEY) return res.status(403).json({ error: 'wrong key' });
  res.cookie(KEY_COOKIE, keyHash(HOUSE_KEY), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 365,
  });
  res.json({ ok: true });
});

app.get('/api/state', (_req, res) => {
  res.json(load());
});

app.get('/api/health', (_req, res) => res.json({ ok: true, at: new Date().toISOString() }));

/* posts ------------------------------------------------------------------- */

app.post('/api/posts', upload.array('files', 6), async (req, res) => {
  const text = String(req.body.text ?? '').trim();
  const media = toMedia(req.files as Express.Multer.File[]);
  if (!text && media.length === 0) {
    return res.status(400).json({ error: 'empty post' });
  }
  await stash(req.files as Express.Multer.File[]);
  const post = mutate((s) => {
    const p: Post = {
      id: randomUUID(),
      author: asMember(req.body.author),
      text,
      media: media.map((m) => ({ ...m, id: randomUUID() })),
      createdAt: new Date().toISOString(),
      reactions: { love: [], hug: [], wow: [], haha: [] },
      comments: [],
    };
    s.posts.unshift(p);
    return p;
  });
  res.status(201).json(post);
});

app.post('/api/posts/:id/react', (req, res) => {
  const { member, kind } = req.body as { member?: string; kind?: string };
  const who = asMember(member);
  const allowed: ReactionKind[] = ['love', 'hug', 'wow', 'haha'];
  if (!allowed.includes(kind as ReactionKind)) return res.status(400).json({ error: 'bad kind' });

  const updated = mutate((s) => {
    const post = s.posts.find((p) => p.id === req.params.id);
    if (!post) return null;
    const key = kind as ReactionKind;
    const list = post.reactions[key] ?? [];
    post.reactions[key] = list.includes(who) ? list.filter((m) => m !== who) : [...list, who];
    return post;
  });
  if (!updated) return res.status(404).json({ error: 'not found' });
  res.json(updated);
});

app.post('/api/posts/:id/comments', (req, res) => {
  const text = String(req.body.text ?? '').trim();
  if (!text) return res.status(400).json({ error: 'empty comment' });
  const updated = mutate((s) => {
    const post = s.posts.find((p) => p.id === req.params.id);
    if (!post) return null;
    post.comments.push({
      id: randomUUID(),
      author: asMember(req.body.author),
      text,
      createdAt: new Date().toISOString(),
    });
    return post;
  });
  if (!updated) return res.status(404).json({ error: 'not found' });
  res.json(updated);
});

app.delete('/api/posts/:id', (req, res) => {
  const ok = mutate((s) => {
    const before = s.posts.length;
    s.posts = s.posts.filter((p) => p.id !== req.params.id);
    return s.posts.length !== before;
  });
  res.json({ ok });
});

/* diaries ----------------------------------------------------------------- */

app.post('/api/diaries', upload.array('files', 6), async (req, res) => {
  const title = String(req.body.title ?? '').trim();
  const body = String(req.body.body ?? '').trim();
  const date = String(req.body.date ?? '').trim() || new Date().toISOString().slice(0, 10);
  const mood = String(req.body.mood ?? '').trim() || 'soft';
  const bodyHtml = sanitizeHtml(String(req.body.bodyHtml ?? ''));
  const plain = body || htmlToText(bodyHtml);
  const media = toMedia(req.files as Express.Multer.File[]);
  if (!title && !plain && !bodyHtml) return res.status(400).json({ error: 'empty diary' });
  await stash(req.files as Express.Multer.File[]);

  const diary = mutate((s) => {
    const d: Diary = {
      id: randomUUID(),
      author: asMember(req.body.author),
      title: title || 'Untitled page',
      body: plain,
      bodyHtml,
      date,
      mood,
      media: media.map((m) => ({ ...m, id: randomUUID() })),
      createdAt: new Date().toISOString(),
    };
    s.diaries.unshift(d);
    s.diaries.sort((a, b) => (a.date < b.date ? 1 : -1));
    return d;
  });
  res.status(201).json(diary);
});

app.delete('/api/diaries/:id', (req, res) => {
  const ok = mutate((s) => {
    const before = s.diaries.length;
    s.diaries = s.diaries.filter((d) => d.id !== req.params.id);
    return s.diaries.length !== before;
  });
  res.json({ ok });
});

/* dares ------------------------------------------------------------------- */

app.post('/api/dares', (req, res) => {
  const text = String(req.body.text ?? '').trim();
  if (!text) return res.status(400).json({ error: 'empty dare' });
  const dare = mutate((s) => {
    const d: Dare = {
      id: randomUUID(),
      from: asMember(req.body.from),
      to: asMember(req.body.to, 'mimi'),
      text,
      done: false,
      createdAt: new Date().toISOString(),
    };
    s.dares.unshift(d);
    return d;
  });
  res.status(201).json(dare);
});

app.patch('/api/dares/:id', (req, res) => {
  const updated = mutate((s) => {
    const dare = s.dares.find((d) => d.id === req.params.id);
    if (!dare) return null;
    dare.done = Boolean(req.body.done);
    dare.doneAt = dare.done ? new Date().toISOString() : undefined;
    return dare;
  });
  if (!updated) return res.status(404).json({ error: 'not found' });
  res.json(updated);
});

app.delete('/api/dares/:id', (req, res) => {
  const ok = mutate((s) => {
    const before = s.dares.length;
    s.dares = s.dares.filter((d) => d.id !== req.params.id);
    return s.dares.length !== before;
  });
  res.json({ ok });
});

/* uploads ------------------------------------------------------------------ */

app.post('/api/upload', upload.array('files', 6), async (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (!files.length) return res.status(400).json({ error: 'no files' });
  await stash(files);
  const media: Media[] = files.map((f) => ({
    id: randomUUID(),
    kind: kindOf(f.mimetype) ?? 'image',
    url: `/media/${f.filename}`,
    name: f.originalname || f.filename,
    size: f.size,
  }));
  res.status(201).json(media);
});

/* profiles ----------------------------------------------------------------- */

app.patch('/api/profiles/:member', (req, res) => {
  const member = asMember(req.params.member);
  const updated = mutate((s) => {
    const current = s.profiles[member];
    const body = req.body as Partial<Profile>;
    const next: Profile = {
      ...current,
      displayName: String(body.displayName ?? current.displayName).slice(0, 80),
      tagline: String(body.tagline ?? current.tagline).slice(0, 160),
      photo: typeof body.photo === 'string' ? body.photo.slice(0, 300) : current.photo,
      avatar:
        typeof body.avatar === 'string'
          ? body.avatar.slice(0, 300)
          : typeof body.photo === 'string'
            ? body.photo.slice(0, 300)
            : current.avatar || current.photo,
      sections: Array.isArray(body.sections) ? body.sections.slice(0, 12).map((sec) => ({
        id: String(sec.id ?? randomUUID()).slice(0, 40),
        title: String(sec.title ?? '').slice(0, 60),
        kicker: String(sec.kicker ?? '').slice(0, 60),
        icon: (['spark', 'wave', 'book', 'calendar', 'heart', 'phone'] as const).includes(sec.icon as never)
          ? sec.icon
          : 'spark',
        fields: (sec.fields ?? []).slice(0, 24).map((f) => ({
          id: String(f.id ?? randomUUID()).slice(0, 40),
          label: String(f.label ?? '').slice(0, 60),
          value: String(f.value ?? '').slice(0, 3000),
          kind: f.kind === 'long' || f.kind === 'list' ? f.kind : 'text',
        })),
      })) : current.sections,
      updatedAt: new Date().toISOString(),
    };
    s.profiles[member] = next;
    return next;
  });
  res.json(updated);
});

/* ------------------------------------------------------------------- static */

if (usingDb()) {
  app.get('/media/:name', async (req, res) => {
    try {
      const found = await getMedia(req.params.name);
      if (!found) return res.status(404).type('text').send('missing');
      res.set('Content-Type', found.mime);
      res.set('Cache-Control', 'public, max-age=604800, immutable');
      return res.send(found.bytes);
    } catch (err) {
      return res.status(500).type('text').send((err as Error).message);
    }
  });
}

app.use('/media', express.static(UPLOADS, { maxAge: '7d', fallthrough: true }));

/* the story travels with the app, but the loose copy beside it still works */
const STORY = [
  join(ROOT, 'story', 'mimi.html'),
  join(ROOT, '..', 'mimi.html'),
].find((p) => existsSync(p));

if (STORY) {
  /* one address, both halves: the story is the front door, the house is /app */
  app.get(['/', '/story'], (_req, res) => res.sendFile(STORY));
  console.log(`story served from ${STORY}`);
} else {
  console.warn('story not found, expected story/mimi.html');
}

const DIST = join(ROOT, 'dist');
if (existsSync(DIST)) {
  /* built with base /app/, so the house and its assets both live there and the
     same folder works here and on a serverless host */
  app.use('/app', express.static(DIST));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/media') || req.path.startsWith('/api')) return next();
    if (req.path.startsWith('/assets')) return res.sendFile(join(DIST, 'index.html'));
    return res.sendFile(join(DIST, 'index.html'));
  });
}

async function prepare(): Promise<string> {
  let storage = `files (${resolve(process.env.DATA_DIR ?? join(ROOT, 'data'))})`;
  if (usingDb()) {
    try {
      await initSchema();
      storage = 'postgres';
    } catch (err) {
      console.error('postgres unreachable, falling back to files:', (err as Error).message);
      process.env.DATABASE_URL = '';
    }
  }
  await ready();
  seedIfEmpty();
  await seedMedia();
  console.log(`house: ${load().posts.length} posts, ${load().diaries.length} pages, ${load().dares.length} dares`);
  return storage;
}

/** for the serverless entry: no port, just the storage ready */
let preparing: Promise<string> | null = null;
export function prepareOnce(): Promise<string> {
  if (!preparing) preparing = prepare();
  return preparing;
}

async function boot(): Promise<void> {
  const storage = await prepare();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`heartspace api on http://0.0.0.0:${PORT}`);
    console.log(`state ${storage}, media ${usingDb() ? 'postgres' : UPLOADS}, lock ${HOUSE_KEY ? 'on' : 'off'}`);
  });

  /* hosts stop the process with a signal: flush before going */
  let leaving = false;
  const bye = async () => {
    if (leaving) return;
    leaving = true;
    server.close();
    setTimeout(() => process.exit(0), 8000).unref?.();
    try {
      await flush();
    } catch {
      /* nothing left to do */
    }
    await closePool();
    process.exit(0);
  };
  for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => void bye());
}

/* a serverless host imports this file for `app` and calls prepareOnce()
   itself: it must not open a port. everywhere else, boot as usual. */
export { app };

if (!process.env.HEARTSPACE_FUNCTION) {
  void boot();
}
