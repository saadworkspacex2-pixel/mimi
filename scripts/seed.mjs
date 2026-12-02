#!/usr/bin/env node
/**
 * seed.mjs, the one tool that puts real words into the house.
 *
 *   node scripts/seed.mjs posts dares            # starter feed + dares (only fills what is empty)
 *   node scripts/seed.mjs diary --src ../work/diary_source.md --force
 *
 * Diary source format, one page per block:
 *
 *   ## 2026-09-10 | mimi | Shironam
 *   mood: soft
 *   first paragraph
 *   second paragraph
 *
 * The date may be 2026-09-10, 10/09/2026 or 10-09. Bangla and Banglish stay
 * exactly as written: nothing here rewrites a single character of the body.
 */
import { readFileSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');

function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL.trim();
  const env = join(ROOT, '.env');
  if (existsSync(env)) {
    const line = readFileSync(env, 'utf8').match(/^\s*DATABASE_URL\s*=\s*(.+)$/m);
    if (line) return line[1].trim().replace(/^["']|["']$/g, '');
  }
  throw new Error('no DATABASE_URL, nothing to seed');
}

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name, fallback = '') => {
  const at = args.findIndex((a) => a === `--${name}`);
  return at >= 0 && args[at + 1] ? args[at + 1] : fallback;
};
const wanted = args.filter((a) => !a.startsWith('--') && !a.startsWith('/') && !/^\d{4}-/.test(a));

/* ------------------------------------------------------------------ helpers */

const now = Date.now();
const ago = (mins) => new Date(now - mins * 60_000).toISOString();

function dayISO(offset) {
  const d = new Date(now + offset * 86_400_000);
  return d.toISOString().slice(0, 10);
}

function rich(paragraphs) {
  return paragraphs.filter(Boolean).map((p) => `<p>${p.replace(/[<>]/g, '')}</p>`).join('');
}

const media = (names) =>
  names.map((name) => ({ id: randomUUID(), kind: 'image', url: `/media/${name}`, name }));

/* --------------------------------------------------------------- diary parse */

const MONTHS = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

function pad(n) {
  return String(n).padStart(2, '0');
}

/** understand the ways a date gets written in a hurry */
export function parseDate(raw, fallbackYear = 2026) {
  const text = String(raw).trim().toLowerCase();
  let m = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
  m = text.match(/^(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*[/.-]\s*(\d{2,4})$/);
  if (m) {
    const year = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${year}-${pad(m[2])}-${pad(m[1])}`;
  }
  m = text.match(/^(\d{1,2})\s*[/.-]\s*(\d{1,2})$/);
  if (m) return `${fallbackYear}-${pad(m[2])}-${pad(m[1])}`;
  m = text.match(/^(\d{1,2})\s+([a-z]+)\s*(\d{4})?$/);
  if (m && MONTHS[m[2].slice(0, 4)] !== undefined) {
    const month = MONTHS[m[2].slice(0, 4)] ?? MONTHS[m[2].slice(0, 3)];
    return `${m[3] ?? fallbackYear}-${pad(month)}-${pad(m[1])}`;
  }
  return null;
}

export function parseDiaries(source) {
  const blocks = source.split(/\n(?=##\s)/g);
  const out = [];
  for (const block of blocks) {
    const lines = block.split('\n');
    const head = lines.shift() ?? '';
    if (!head.startsWith('##')) continue;
    const parts = head.replace(/^##\s*/, '').split('|').map((p) => p.trim());
    const date = parseDate(parts[0] ?? '');
    const author = (parts[1] ?? 'mimi').toLowerCase() === 'saad' ? 'saad' : 'mimi';
    const title = parts[2] || 'ekta din';
    let mood = 'soft';
    const body = [];
    for (const line of lines) {
      const moodLine = line.match(/^mood:\s*(.+)$/i);
      if (moodLine) {
        mood = moodLine[1].trim();
        continue;
      }
      body.push(line);
    }
    const text = body.join('\n').trim();
    if (!text) continue;
    const paragraphs = text.split(/\n{2,}/).map((p) => p.replace(/\n/g, ' ').trim()).filter(Boolean);
    out.push({
      id: randomUUID(),
      author,
      title,
      body: paragraphs.join('\n\n'),
      bodyHtml: rich(paragraphs),
      date: date ?? dayISO(0),
      mood,
      media: [],
      createdAt: new Date(`${date ?? dayISO(0)}T19:30:00.000Z`).toISOString(),
    });
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/* ------------------------------------------------------------- starter words */

function starterPosts() {
  return [
    {
      id: randomUUID(),
      author: 'mimi',
      text: 'Aj shoka theke mone hocche, ei bagan ta amar jonno banaisilo ke? Aajkal mukh ta dekhe mone hoy sob thik ache.',
      media: media(['seed-rose.jpg', 'seed-garden.jpg']),
      createdAt: ago(48),
      reactions: { love: ['saad'], hug: [], wow: [], haha: [] },
      comments: [
        { id: randomUUID(), author: 'saad', text: 'Ami banaisi. Tomar jonno. Proti bar.', createdAt: ago(40) },
      ],
    },
    {
      id: randomUUID(),
      author: 'saad',
      text: 'Nijeke code korechi tomar jonno. 20,000 character, ekta mukh, ar ek jora chokh je tomake dekhe.',
      media: [],
      createdAt: ago(180),
      reactions: { love: ['mimi'], hug: ['mimi'], wow: [], haha: [] },
      comments: [],
    },
  ];
}

function starterDares() {
  return [
    {
      id: randomUUID(),
      from: 'saad',
      to: 'mimi',
      text: 'Kal pohor bela uthe ekta chhobi pathao, bed hair, no filter.',
      done: false,
      createdAt: ago(120),
    },
    {
      id: randomUUID(),
      from: 'mimi',
      to: 'saad',
      text: 'Aaj rat 12 tar age ghumao, ami khobor rakhbo.',
      done: false,
      createdAt: ago(300),
    },
    {
      id: randomUUID(),
      from: 'saad',
      to: 'mimi',
      text: 'Ekta kobita lekho, shudhu tin line, amar naam chara.',
      done: true,
      doneAt: ago(60),
      createdAt: ago(600),
    },
  ];
}

function starterDiaries() {
  const paragraphs = [
    ['Amra chhate boste giyechilam. Tumi chaa anle, ami tomar kaan e matha rakhlam.'],
    ['Bhalobasha mane onek kichu, kintu sob theke beshi: tomake niye chinta kora.'],
  ];
  return [
    {
      id: randomUUID(),
      author: 'mimi',
      title: 'Chhate brishti, tomay niye',
      body: paragraphs[0][0],
      bodyHtml: rich(paragraphs[0]),
      date: dayISO(-6),
      mood: 'soft',
      media: media(['seed-garden.jpg']),
      createdAt: ago(60 * 24 * 6),
    },
    {
      id: randomUUID(),
      author: 'saad',
      title: 'Bhalobasha mane ki',
      body: paragraphs[1][0],
      bodyHtml: rich(paragraphs[1]),
      date: dayISO(-3),
      mood: 'grateful',
      media: [],
      createdAt: ago(60 * 24 * 3),
    },
  ];
}

/* ------------------------------------------------------------------- runner */

async function main() {
  if (flag('dry')) {
    const src = value('src');
    if (!src) throw new Error('--dry needs --src');
    const parsed = parseDiaries(readFileSync(resolve(src), 'utf8'));
    console.log(`${parsed.length} pages, ${parsed[0]?.date} down to ${parsed[parsed.length - 1]?.date}`);
    for (const d of parsed) console.log(` ${d.date} ${d.author.padEnd(4)} ${d.mood.padEnd(10)} ${d.title} (${d.body.length} chars)`);
    return;
  }

  const client = new Client({ connectionString: databaseUrl(), ssl: { rejectUnauthorized: false } });
  await client.connect();
  const res = await client.query('select data from house_state where id = 1');
  const state = res.rows[0]?.data ?? { posts: [], diaries: [], dares: [], profiles: {} };
  state.posts ??= [];
  state.diaries ??= [];
  state.dares ??= [];

  const report = [];

  if (wanted.includes('posts') || wanted.includes('all')) {
    if (!state.posts.length || flag('force')) {
      state.posts = starterPosts();
      report.push(`posts: ${state.posts.length}`);
    } else report.push('posts: already there, left alone');
  }

  if (wanted.includes('dares') || wanted.includes('all')) {
    if (!state.dares.length || flag('force')) {
      state.dares = starterDares();
      report.push(`dares: ${state.dares.length}`);
    } else report.push('dares: already there, left alone');
  }

  const src = value('src');
  if (wanted.includes('diary') || src) {
    if (src && existsSync(resolve(src))) {
      const parsed = parseDiaries(readFileSync(resolve(src), 'utf8'));
      if (!parsed.length) throw new Error('no pages found in that file');
      state.diaries = parsed;
      report.push(`diaries: ${parsed.length} pages from ${src} (${parsed[0].date} down to ${parsed[parsed.length - 1].date})`);
    } else if (!state.diaries.length || flag('force')) {
      state.diaries = starterDiaries();
      report.push(`diaries: ${state.diaries.length} starter pages`);
    } else report.push('diaries: already there, left alone');
  }

  await client.query('update house_state set data = $1, version = version + 1, updated_at = now() where id = 1', [
    JSON.stringify(state),
  ]);
  const after = await client.query('select version, jsonb_array_length(data->\'posts\') as posts, jsonb_array_length(data->\'diaries\') as diaries from house_state where id = 1');
  await client.end();

  console.log(report.join('\n'));
  console.log('now in the house:', after.rows[0]);
  console.log('restart the API so it reads the new version.');
}

main().catch((err) => {
  console.error('seed failed:', err.message);
  process.exit(1);
});
