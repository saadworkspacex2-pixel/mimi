/**
 * Where the house actually lives.
 *
 * Two backends, one shape. With DATABASE_URL set, everything (the state as a
 * single jsonb document, and the photos as bytea rows) sits in Postgres, which
 * means a free host with no disk still keeps the diary. Without it, the old
 * file store in data/db.json and uploads/ is used, unchanged.
 */

import { Pool } from 'pg';

let pool: Pool | null = null;

export function databaseUrl(): string {
  return (process.env.DATABASE_URL ?? '').trim();
}

export function usingDb(): boolean {
  return databaseUrl().length > 0;
}

function cleanUrl(url: string): string {
  /* we set ssl ourselves, so drop the query flags that only confuse the driver */
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete('sslmode');
    parsed.searchParams.delete('channel_binding');
    parsed.searchParams.delete('uselibpqcompat');
    return parsed.toString();
  } catch {
    return url;
  }
}

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: cleanUrl(databaseUrl()),
      /* managed hosts hand out a certificate we do not carry */
      ssl: databaseUrl().includes('sslmode=disable') ? undefined : { rejectUnauthorized: false },
      application_name: 'ami-tumi',
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 12_000,
    });
    pool.on('error', (err) => console.error('postgres idle connection error:', err.message));
  }
  return pool;
}

export async function initSchema(): Promise<void> {
  const db = getPool();
  await db.query(
    `create table if not exists house_state (
       id int primary key,
       data jsonb not null,
       version bigint not null default 0,
       updated_at timestamptz not null default now(),
       constraint house_state_single check (id = 1)
     )`,
  );
  await db.query('alter table house_state add column if not exists version bigint not null default 0');
  await db.query(
    `create table if not exists house_media (
       name text primary key,
       mime text not null,
       bytes bytea not null,
       size int not null,
       created_at timestamptz not null default now()
     )`,
  );
}

/** the stored document plus the version it was read at */
export async function readState<T>(): Promise<{ data: T; version: string } | null> {
  const result = await getPool().query('select data, version from house_state where id = 1');
  const row = result.rows[0];
  if (!row) return null;
  return { data: row.data as T, version: String(row.version) };
}

/**
 * Writes with an expected stamp, so a second copy of the app cannot quietly
 * overwrite a newer diary with its own older memory. Returns the new stamp,
 * or null when somebody else wrote in the meantime.
 */
export async function writeState(data: unknown, expected?: string | null): Promise<string | null> {
  const db = getPool();
  const body = JSON.stringify(data);
  if (expected !== null && expected !== undefined) {
    const guarded = await db.query(
      `update house_state set data = $1, version = version + 1, updated_at = now()
       where id = 1 and version = $2::bigint
       returning version`,
      [body, expected],
    );
    const row = guarded.rows[0];
    return row ? String(row.version) : null;
  }
  const upsert = await db.query(
    `insert into house_state (id, data, version, updated_at) values (1, $1, 1, now())
     on conflict (id) do update set data = excluded.data, version = house_state.version + 1, updated_at = now()
     returning version`,
    [body],
  );
  return String(upsert.rows[0].version);
}

export async function putMedia(name: string, mime: string, bytes: Buffer): Promise<void> {
  await getPool().query(
    `insert into house_media (name, mime, bytes, size) values ($1, $2, $3, $4)
     on conflict (name) do nothing`,
    [name, mime || 'application/octet-stream', bytes, bytes.length],
  );
}

export async function getMedia(name: string): Promise<{ mime: string; bytes: Buffer } | null> {
  const result = await getPool().query('select mime, bytes from house_media where name = $1', [name]);
  const row = result.rows[0];
  return row ? { mime: row.mime as string, bytes: row.bytes as Buffer } : null;
}

export async function mediaCount(): Promise<number> {
  const result = await getPool().query('select count(*)::int as n from house_media');
  return (result.rows[0]?.n as number) ?? 0;
}

export async function closePool(): Promise<void> {
  if (!pool) return;
  const current = pool;
  pool = null;
  await current.end().catch(() => undefined);
}
