/* One call puts the bottom bar inside story/mimi.html itself, so `npm start`
   and Netlify both serve the same story. Safe to run twice. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasStoryNav, withStoryNav } from './story-nav.mjs';

const file = join(process.cwd(), 'story', 'mimi.html');
const html = readFileSync(file, 'utf8');
if (hasStoryNav(html)) {
  console.log('story already wears the bar');
} else {
  writeFileSync(file, withStoryNav(html));
  console.log('bottom bar written into story/mimi.html');
}
