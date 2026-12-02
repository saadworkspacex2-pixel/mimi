#!/usr/bin/env node
/**
 * repair-body.mjs
 *
 * Pages pasted in from Word used to keep the whole stylesheet in their plain
 * text field, so the diary rail previewed css instead of Bangla. This rebuilds
 * that plain text from the rich text, and only that: titles, dates, rich text
 * and pictures are left exactly as they are.
 *
 *   node scripts/repair-body.mjs --dry     look first
 *   node scripts/repair-body.mjs           then fix
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dry = process.argv.includes('--dry');

const BLOCK = /<(script|style|xml|meta|link|title|head)\b[^>]*>[\s\S]*?<\/\1>/gi;
const VOID = /<(script|style|xml|meta|link|title)\b[^>]*\/?>/gi;

function plainText(html) {
  return String(html ?? '')
    .replace(BLOCK, ' ')
    .replace(VOID, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL.trim();
  const env = join(ROOT, '.env');
  if (existsSync(env)) {
    const line = readFileSync(env, 'utf8').match(/^\s*DATABASE_URL\s*=\s*(.+)$/m);
    if (line) return line[1].trim().replace(/^["']|["']$/g, '');
  }
  throw new Error('no DATABASE_URL');
}

const client = new Client({ connectionString: databaseUrl(), ssl: { rejectUnauthorized: false } });
await client.connect();

for (let attempt = 0; attempt < 3; attempt += 1) {
  const row = (await client.query('select data, version from house_state where id = 1')).rows[0];
  if (!row) throw new Error('the house is empty');
  const state = row.data;
  let fixed = 0;

  for (const diary of state.diaries ?? []) {
    const clean = plainText(diary.bodyHtml) || plainText(diary.body);
    if (!clean || clean === diary.body) continue;
    console.log(` ${diary.date} ${diary.title}`);
    console.log(`   was: ${String(diary.body).slice(0, 70)}...`);
    console.log(`   now: ${clean.slice(0, 70)}...`);
    diary.body = clean;
    fixed += 1;
  }

  if (!fixed) {
    console.log('every page already reads clean');
    break;
  }
  if (dry) {
    console.log(`dry run: ${fixed} pages would be cleaned`);
    break;
  }

  const write = await client.query(
    'update house_state set data = $1, version = version + 1, updated_at = now() where id = 1 and version = $2::bigint returning version',
    [JSON.stringify(state), row.version],
  );
  if (write.rows[0]) {
    console.log(`cleaned ${fixed} pages, version is now ${write.rows[0].version}`);
    break;
  }
  console.log('somebody wrote in the meantime, reading it again');
}

await client.end();
