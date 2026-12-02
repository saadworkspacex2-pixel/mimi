# ami ♡ tumi, our little house

The second half of the gift: a small, private room for two people, in TypeScript
and React (TSX) on the front, Express on the back, and framer-motion for the
movement. One device, one person, one house.

The romantic story (`story/mimi.html`) ends on its finale, offers a door, and
walks the reader through it into this app. Everything can be replayed.

```
heartspace/
├── shared/types.ts        the contract shared by client and server
├── story/mimi.html        the whole 17-chapter story, bundled (single file)
├── server/
│   ├── index.ts           API, uploads, rich text sanitiser, static hosting
│   ├── store.ts           Postgres: one jsonb document, media as bytea
│   ├── db.ts              the in-memory state, saved to Postgres or to a file
│   └── env.ts             reads a .env on a laptop, nothing on a host
├── src/
│   ├── App.tsx            routes, state, actions
│   ├── lib/
│   │   ├── router.ts      tiny history router (/app, /app/diary/:id, /app/u/:id)
│   │   ├── api.ts         typed fetch layer
│   │   ├── hooks.ts       reveal, pointer-glass, sparks, storage
│   │   ├── format.ts      dates, time-ago, bytes
│   │   └── mic.ts         voice notes (MediaRecorder)
│   ├── components/
│   │   ├── Onboarding.tsx     choose a person, once
│   │   ├── Mascot.tsx         Bubu, drawn in SVG and moved in code
│   │   ├── ProfilePage.tsx    her page, in sections + editor
│   │   ├── DiaryPage.tsx      one page, one route, a typed date
│   │   ├── DiaryComposer.tsx  write a page
│   │   ├── RichEditor.tsx     bold, italic, size, faces, pictures anywhere
│   │   ├── BottomNav.tsx      the phone's four doors
│   │   └── TopBar · Composer · PostCard · MediaGrid · Lightbox
│   │       DiaryRail · DareBoard · Icons
│   └── styles/theme.css   white paper and liquid glass, five colours only
├── uploads/               media (served at /media)
└── data/db.json           everything that is written
```

## Run it

```bash
npm install
npm run dev          # API on :8787, web on :5173
```

Putting it online (a host, a volume, one shared word) is written out in
[DEPLOY.md](DEPLOY.md). The short version: upload this folder, set `HOUSE_KEY`,
`DATA_DIR` and `UPLOADS_DIR`, run `npm start`.

Production:

```bash
npm run build        # SPA -> dist/
npm start            # API + dist + the story, all on :8787
```

Environment: `PORT`, `HOUSE_KEY` (locks the whole house behind one shared word),
`DATABASE_URL` (Postgres: state in `house_state`, media in `house_media`),
`DATA_DIR` and `UPLOADS_DIR` (the file store, used when there is no database).

- `/app/` the room, `/story` the story, `/story?restart=1` the story from frame one

## One device, one person

The first screen asks **tumi ke?** and shows two cards with real faces. You pick
one, confirm once, and that is who this device is: the choice is written to local
storage and there is no switcher anywhere afterwards. Posts, comments, dares and
diary pages are signed with that name.

## Her page

Every profile is a set of ordered sections, each with its own icon, kicker and
title:

1. **Who she is** (porichoy): name, age, birth
2. **Where to find her** (jogajog): insta, number, address
3. **What she loves** (bhalolaga): hobby, boyfriend, imaginary heroes
4. **On her shelf** (pora boi): the books she has read, one line each
5. **Days that matter** (tarikh): happy days, angry on me, periods

Only the person themselves can edit their own page; the other one sees a lock and
reads. Editing adds or removes lines, changes any label, and swaps the photo. Her
data ships seeded exactly as given, ready to change.

## Diary pages

Writing a page happens on a full screen with a rich editor: **bold, italic,
underline, strike, heading, quote, list, alignment, three sizes, a serif face**,
and pictures dropped **anywhere inside the text** (drag them to the spot you want,
and they upload and land at the caret).

Each page is its own route, `/app/diary/:id`, with the same sky behind it and a
paper sheet in front: faint ruling, grain, a deckle-soft edge. The **date writes
itself in, letter by letter, centred and huge and bold**, then the title and the
text. Photos sit inside the prose; tap one to open it full screen. Prev and next
walk the shelf.

## Everything else

**Feed.** Text plus photos, video, or a voice note recorded in the browser, up to
six files, drag-and-drop, ⌘/Ctrl + Enter. Four reactions with real SVG icons that
burst into sparks, comments, and a lightbox.

**Dares.** A board between the two of you, ticked or deleted.

**Faces everywhere.** The photo a person puts on their own page is their face for
the whole app: the feed, the composer, every comment, the dare rows, the diary
rail and the top of every diary page. Each profile carries a `photo` (the full
portrait, used on the page and in the chooser) and an `avatar` (a tight square
crop that still reads at 15px). Change the photo in the editor and the crop
follows automatically; until then the seeded crops at
`uploads/avatar-mimi.jpg` and `uploads/avatar-saad.jpg` are used.

**Bubu.** The mascot is drawn entirely in SVG and animated in code: the eyes
follow your pointer, it blinks, waves when you tap it, hums when you post, and
dozes off with a little z when the house is quiet or the lights are off.

**Mobile.** Four-door bottom nav with a sliding pill, safe-area padding, one
column, nothing overflowing from 320px up.

**Also.** Search with highlighted matches, day and night grades, the *81 din ek
sathe* counter, a backup download, and the glass following the pointer.

## API

| method | path                        | body                                  |
| ------ | --------------------------- | ------------------------------------- |
| GET    | `/api/state`                | `{ posts, diaries, dares, profiles }` |
| POST   | `/api/posts`                | multipart: `author`, `text`, `files`  |
| POST   | `/api/posts/:id/react`      | `{ member, kind }`                    |
| POST   | `/api/posts/:id/comments`   | `{ author, text }`                    |
| DELETE | `/api/posts/:id`            |                                       |
| POST   | `/api/diaries`              | multipart: `author`, `title`, `body`, `bodyHtml`, `date`, `mood`, `files` |
| DELETE | `/api/diaries/:id`          |                                       |
| POST   | `/api/dares`                | `{ from, to, text }`                  |
| PATCH  | `/api/dares/:id`            | `{ done }`                            |
| DELETE | `/api/dares/:id`            |                                       |
| GET    | `/api/profiles/:member`     | (part of `/api/state`)                |
| PATCH  | `/api/profiles/:member`     | the whole profile                     |
| POST   | `/api/upload`               | multipart: `files`                    |
| GET    | `/media/:file`              | uploaded media                        |
| GET    | `/story`                    | the story (`story/mimi.html`)         |

`bodyHtml` is sanitised on the server against a tag and style allow list: no
scripts, no handlers, no javascript urls.

## The mark

A little home with a heart cut out of it: one silhouette, two shapes, drawn in
`src/components/Logo.tsx` and nowhere else.

- `LogoMark` the glyph alone, in cream, wine or forest, for the header disc
- `LogoBadge` the full app icon: the glyph inside the wine disc, for the chooser
  screen, `favicon.svg` and the two PNG icons
- `HeartSigil` the small heart that sits inside the wordmark, drawn rather than
  typed, so it matches the mark's curves

`logo.svg` in the project root is the standalone badge, `public/favicon.svg` and
`public/icon-180.png` / `icon-512.png` are the browser and home screen versions.
The header mark lifts and turns a degree on hover, the chooser screen lets it
breathe, and both respect `prefers-reduced-motion`.

## Design

White paper with rose, wine, taupe and forest light, the same five colours as the
story, graded warmer by day and deeper at night. Type is **SF Pro** where the
system has it, **Roboto** everywhere else, so it loads instantly and works
offline. Every surface is liquid glass: blur, saturation, a hard white rim on top,
a wine caustic underneath, and a specular pool that follows the cursor. Icons are
drawn by hand on one 24px grid at one stroke weight. No em dashes anywhere.
`prefers-reduced-motion` turns the movement off.
