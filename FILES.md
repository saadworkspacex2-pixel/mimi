# Which file is what

The house has **two** HTML files and a lot of TSX. Here is the whole map, and
what you upload.

## The short version

| you want | the file | upload where |
| --- | --- | --- |
| the story, alone, on anything | `story/mimi.html` (7.9 MB) | any host, any folder, a chat, a USB stick. It is one file and works offline. |
| the app, online, with posts and diary | **`ami-tumi-deploy.zip`** (6.3 MB) | Render, Railway, a VPS. The host compiles the TSX. |
| the app, on a host that does not build | **`ami-tumi-deploy-with-build.zip`** | the same, for a host with no build step. It already contains `dist/`. |

You never upload TSX one by one. TSX is source: the build turns it into three
files, and the host runs the app from those.

## The two HTML files

```
index.html                    1 KB, the app's shell: <div id="root"> and a script tag.
                              Vite fills it in and copies it to dist/index.html.
story/mimi.html               7.9 MB, the story, all 17 chapters, pictures inside.
                              Finished. Nothing compiles it. Served at /story.
```

There is no separate `.html` per page. The feed, a diary page, a profile, the
lock screen, the chooser: all of them are **drawn by TSX in the browser**, from
one shell. That is what a single page app is.

## The TSX, and which one is which page

```
src/main.tsx                  starts React, mounts into index.html
src/App.tsx                   the router and all the moving parts
                              /            home: feed, composer, dares, diary rail
                              /diary/:id   one diary page
                              /u/saad      his profile
                              /u/mimi      her profile
                              anything else  the 404 card
src/components/
  Onboarding.tsx              the first screen: pick one person
  LockScreen.tsx              the shared word, when HOUSE_KEY is set
  TopBar.tsx                  the header: logo, story link, search, faces, day night
  Composer.tsx                the box where a post is written: photo video voice
  PostCard.tsx                one post: text, media, four reactions, comments
  MediaGrid.tsx               the photo grid inside a post
  Lightbox.tsx                full screen photo viewer
  DiaryRail.tsx               the column of big faded dates
  DiaryPage.tsx               one diary: the typed date, the paper, the prose
  DiaryComposer.tsx           writing a new page: date, mood, picture
  RichEditor.tsx              bold italic size face align, pictures inside the text
  ProfilePage.tsx             her page, five sections, and the editor
  DareBoard.tsx               the dares column
  BottomNav.tsx               the phone's four doors
  Mascot.tsx                  Bubu, drawn in SVG
  Logo.tsx                    the mark: house with a heart cut out
  Avatar.tsx                  the faces, everywhere
  Icons.tsx                   every icon, one 24px grid
src/lib/
  router.ts                   history routing under /app
  api.ts                      the typed fetch layer
  hooks.ts                    reveal, pointer glass, sparks, storage
  format.ts  mic.ts           dates, bytes, voice notes
shared/types.ts               the shapes both sides agree on
```

## The server, which is why there are settings

```
server/index.ts               Express: API, uploads, rich text sanitiser, static files
server/db.ts                  the state in memory, saved to Postgres or a file
server/store.ts               Postgres: house_state (jsonb) and house_media (bytea)
server/env.ts                 reads .env on a laptop, inert on a host
```

## What is in the zip, and what is not

```
in      src/  shared/  server/  public/  story/  uploads/  dist/ (in the
        with-build zip)  index.html  package.json  package-lock.json
        vite.config.ts  tsconfig.json  Dockerfile  render.yaml  railway.json
        Procfile  DEPLOY.md  README.md  FILES.md  logo.svg  favicon files

out     node_modules/   the host installs it
        data/           the database seeds itself
        .env            your credentials, never shipped
        preview-*.png   screenshots, not part of the app
        dist/           left out of the main zip so the host builds its own
```

## Where do I change a thing

| I want to change | where |
| --- | --- |
| a post, a diary page, a dare, a profile line | **in the app**, not in code. They live in Postgres. |
| the seed that a brand new database starts with | `server/index.ts`, `seedIfEmpty()` |
| a word in the interface | the TSX file for that screen, above |
| the colours, type, glass, spacing | `src/styles/theme.css` |
| the logo | `src/components/Logo.tsx`, then `npm run build` |
| the story | `work/build.py` (it generates `mimi.html`), not by hand |

## If you edit code, then upload

```bash
npm install          # once
npm run build        # TSX -> dist/, about 2 seconds
npm start            # check it on http://localhost:8787/app/
```

then upload, or push to GitHub and let the host build. The host does the same
two commands you just ran.

## The coded selfie (story)

The first screen and the later dark section both draw Mimi's face as characters,
live in the browser. Nothing is a picture on screen: her photo is sampled into a
grid, each cell keeps its brightest speck, and every cell is then drawn as one
glyph in warm ink, on a black room, with a lamp that follows the pointer.

| Piece | Where it lives |
|---|---|
| The photo, downscaled and encoded once | `work/face_data.txt` (data URI, 59 KB) |
| The sampling and drawing engine | `work/build.py`, `live_face_engine()`, the `cf-*` block |
| Where it mounts | `[data-cf="face"]` (first screen) and `[data-cf="selfie"]` (dark section) |
| The old monochrome `<pre>` portrait | kept as a no canvas fallback, hidden by `html.cf-on` |

Rebuild the photo asset with `work/make_face.py` if her picture ever changes.

- `scripts/seed.mjs`: the seeder. `posts dares` fills an empty feed, `diary --src file.md --force` replaces the diary pages with real dated ones, `--dry` previews.
- `src/components/PageBoundary.tsx`: the safety net around the page slot. A page that throws shows a soft card with two ways out instead of a blank screen.
- `src/components/MobileDeck.tsx`: the phone is one horizontal row of four rooms. The bar below slides the row (Ghor, Diary, Dares, Ami) instead of swapping one page for another.
- `src/styles/theme.css`: the last block holds the slimmer topbar, the search that opens out of its own icon, the emphasised story menu, and the deck CSS.
- `scripts/story-nav.mjs`: the bottom bar that the story wears, plus `withStoryNav()`. `node scripts/apply-story-nav.mjs` writes it into `story/mimi.html` (safe to run twice), and the Netlify build applies it to the published `index.html` too.
- `scripts/repair-body.mjs`: rebuilds a page's plain preview text from its rich text, so a paste from Word stops showing css in the diary rail. `--dry` looks first.
- `src/lib/plain.ts`: `plainText()` and `cleanPastedHtml()`, used by the editor and the composer.

## Sound

- `public/house-sound.js` — the engine, v2. 19 original sounds, all synthesised (modal resonators for bells/wood/glass, shaped noise for paper/wax/cloth), tuned to F major pentatonic so taps ring in key. 19 names, several variants each, random pan, shared reverb.
  `tap toggle pop lift seal tear unfold stamp page write print chime sparkle heart success error door swoosh shutter`
- The engine renders itself offline too: `HouseSound.render('seal')` returns `{peak, rms}` — that is how the sounds were checked for audibility and clipping without ears.
- `scripts/story-sound.mjs` + `scripts/apply-story-sound.mjs` — inline the engine into `story/mimi.html` (`<!-- amitumi:sound-v1 -->`), turn `#backgroundTrack` into a facade over the generated music, rename the label to "Ghorer gaan · tomar jonno", add `#sfxToggle` to the story settings, and give the story's toasts a soft pop. Idempotent.
- App: `index.html` loads `%BASE_URL%house-sound.js`; every button, nav item, deck chip, reaction and composer in `/app/` has a sound.
- Music: generated live, 64 bpm, Fmaj7 · C · Dm7 · G, pad + arpeggio + bell. No music in the app on purpose (voice notes record there).
- Mute state: `localStorage['mimi.sound']`.
