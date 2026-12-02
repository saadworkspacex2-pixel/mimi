/* Put the letter dressing into story/mimi.html itself. Running it again
   replaces the previous version instead of stacking another one. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasStoryLetters, stripStoryLetters, withStoryLetters } from './story-letters.mjs';

const file = join(process.cwd(), 'story', 'mimi.html');
const html = readFileSync(file, 'utf8');
const cleaned = stripStoryLetters(html);
const next = withStoryLetters(cleaned);
writeFileSync(file, next);
console.log(hasStoryLetters(html) ? 'letters re-dressed' : 'letters dressed');
