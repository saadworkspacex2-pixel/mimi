/* Assemble the published folder: the story at the root, the app under /app.
   Run by `npm run build:netlify`, which Netlify calls during its build. */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withStoryNav } from './story-nav.mjs';
import { withStoryLetters } from './story-letters.mjs';
import { withStorySound } from './story-sound.mjs';

const root = process.cwd();
const out = join(root, 'netlify-build');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

/* 1. the app, built so its own assets live under /app/ */
const dist = join(root, 'dist');
if (!existsSync(dist)) {
  console.error('dist is missing: run `npm run build` first');
  process.exit(1);
}
cpSync(dist, join(out, 'app'), { recursive: true });

/* 2. the story, wearing the front page and the same bottom bar as the app */
const story = readFileSync(join(root, 'story', 'mimi.html'), 'utf8');
writeFileSync(join(out, 'index.html'), withStorySound(withStoryLetters(withStoryNav(story))));

/* 3. the redirects travel with the folder, so a manual CLI deploy works too */
writeFileSync(join(out, '_redirects'), [
  '/api/*    /.netlify/functions/api/api/:splat   200',
  '/media/*  /.netlify/functions/api/media/:splat  200',
  '/story    /index.html   200',
  '/app/*    /app/index.html   200',
  '/*        /index.html   200',
  '',
].join('\n'));

/* 4. a real 404 that still looks like the house */
const four = readFileSync(join(root, 'scripts', '404.html'), 'utf8');
writeFileSync(join(out, '404.html'), four);

console.log('netlify-build ready:', ['index.html', 'app/', '404.html', '_redirects'].join(', '));
