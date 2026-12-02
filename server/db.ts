import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { Profile, State } from '../shared/types.js';
import { readState, usingDb, writeState } from './store.js';

const ROOT = resolve(process.cwd());
/** where db.json lives; point DATA_DIR at a mounted volume when deployed */
const DATA_DIR = process.env.DATA_DIR ? resolve(process.env.DATA_DIR) : join(ROOT, 'data');
const DB_PATH = join(DATA_DIR, 'db.json');

let cache: State | null = null;
/** the row version this process last saw or wrote, for the guard in store.ts */
let stamp: string | null = null;
/** true only when the database had nothing in it at boot */
let blankAtBoot = false;
let writing = false;
let queued = false;
/** changes still waiting on the database, so a version clash can replay them */
let inflight: ((state: State) => void)[] = [];

function blankProfile(member: Profile['member']): Profile {
  return {
    member,
    displayName: member === 'mimi' ? 'Mimi' : 'Saad',
    tagline: '',
    photo: '',
    avatar: '',
    sections: [],
    updatedAt: new Date().toISOString(),
  };
}

function empty(): State {
  return {
    posts: [],
    diaries: [],
    dares: [],
    profiles: { saad: blankProfile('saad'), mimi: blankProfile('mimi') },
  };
}

/** older databases have no profiles; give them one rather than crash */
function normalise(state: State): State {
  if (!state.profiles) state.profiles = { saad: blankProfile('saad'), mimi: blankProfile('mimi') };
  state.diaries = state.diaries.map((d) => ({ ...d, bodyHtml: d.bodyHtml ?? '' }));
  for (const key of ['saad', 'mimi'] as const) {
    const prof = state.profiles[key];
    if (prof && typeof prof.avatar !== 'string') prof.avatar = prof.photo ?? '';
  }
  return state;
}

function fromFile(): State {
  if (existsSync(DB_PATH)) {
    try {
      return normalise(JSON.parse(readFileSync(DB_PATH, 'utf8')) as State);
    } catch {
      return empty();
    }
  }
  return empty();
}

/** load once, from Postgres when configured, from the file otherwise */
export async function ready(): Promise<State> {
  if (cache) return cache;
  if (usingDb()) {
    const stored = await readState<State>();
    blankAtBoot = !stored;
    cache = stored ? normalise(stored.data) : empty();
    stamp = stored?.version ?? null;
    console.log(
      `postgres ready: ${blankAtBoot ? 'empty database' : `${cache.posts.length} posts, ${cache.diaries.length} pages, version ${stamp}`}`,
    );
  } else {
    cache = fromFile();
  }
  return cache;
}

/** the diary only gets seeded into a database that has never held anything */
export function isBlankDatabase(): boolean {
  return usingDb() ? blankAtBoot : true;
}

export function load(): State {
  if (cache) return cache;
  cache = fromFile();
  return cache;
}

/** persist; coalesces concurrent writes, to Postgres or to the file */
export function persist(): void {
  if (!cache) return;
  if (usingDb()) {
    if (writing) {
      queued = true;
      return;
    }
    writing = true;
    const snapshot = JSON.parse(JSON.stringify(cache)) as State;
    writeState(snapshot, stamp)
      .then(async (next) => {
        if (next) {
          stamp = next;
          inflight = [];
          return;
        }
        await reconcile();
      })
      .catch((err: Error) => console.error('postgres save failed:', err.message))
      .finally(() => {
        writing = false;
        if (queued) {
          queued = false;
          persist();
        }
      });
    return;
  }
  if (writing) {
    queued = true;
    return;
  }
  writing = true;
  const data = JSON.stringify(cache, null, 2);
  mkdirSync(dirname(DB_PATH), { recursive: true });
  const tmp = `${DB_PATH}.tmp`;
  writeFileSync(tmp, data, 'utf8');
  renameSync(tmp, DB_PATH);
  writing = false;
  if (queued) {
    queued = false;
    persist();
  }
}

/** write right now and wait for it: used on shutdown */
export async function flush(): Promise<void> {
  if (!cache) return;
  const snapshot = JSON.parse(JSON.stringify(cache)) as State;
  if (usingDb()) {
    await writeState(snapshot, stamp)
      .then((next) => {
        if (next) stamp = next;
        else console.error('flush skipped: another copy of the app wrote more recently');
      })
      .catch((err: Error) => console.error('postgres save failed:', err.message));
    return;
  }
  try {
    mkdirSync(dirname(DB_PATH), { recursive: true });
    const tmp = `${DB_PATH}.tmp`;
    writeFileSync(tmp, JSON.stringify(snapshot, null, 2), 'utf8');
    renameSync(tmp, DB_PATH);
  } catch (err) {
    console.error('file save failed:', (err as Error).message);
  }
}

/**
 * Somebody else wrote first. Instead of dropping our change on the floor, take
 * their newer house, replay the changes still in our hands on top of it, and
 * write again. This is what keeps a phone and a laptop from eating each other's
 * words.
 */
async function reconcile(): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const newest = await readState<State>();
    if (!newest) return;
    cache = normalise(newest.data);
    stamp = newest.version;
    for (const apply of inflight) {
      try {
        apply(cache);
      } catch (err) {
        console.error('could not replay a change:', (err as Error).message);
      }
    }
    const next = await writeState(JSON.parse(JSON.stringify(cache)), stamp);
    if (next) {
      stamp = next;
      inflight = [];
      return;
    }
  }
  console.error('save skipped: the house kept changing underneath, try once more');
}

export function mutate<T>(fn: (state: State) => T): T {
  const state = load();
  const out = fn(state);
  if (usingDb()) {
    /* keep the change itself, not just its result, so it can be replayed onto
       whatever the newest version of the house turns out to be */
    inflight.push((next) => {
      fn(next);
    });
  }
  persist();
  return out;
}

export function dbPath(): string {
  return DB_PATH;
}
