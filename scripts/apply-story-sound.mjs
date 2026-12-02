/* Put the sounds into story/mimi.html. Running it again replaces the old block. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasStorySound, withStorySound } from './story-sound.mjs';

const file = join(process.cwd(), 'story', 'mimi.html');
const html = readFileSync(file, 'utf8');
writeFileSync(file, withStorySound(html));
console.log(hasStorySound(html) ? 'sounds re-dressed' : 'sounds dressed');
