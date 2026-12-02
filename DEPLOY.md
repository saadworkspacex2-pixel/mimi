# Deploying Heartspace

One deployment, both halves. The story is the front door, the house is behind it.

| Address | What it is |
|---|---|
| `/` | the story (mimi.html), the first thing anyone sees |
| `/story` | the same story, for links that already point there |
| `/app/` | the house: posts, diary, dares, profiles |
| `/api/*` | the data, shared between the two of you |
| `/media/*` | the photos |

Because both live on one origin, the story's `directly shesh page e jao` link works
with no configuration at all: it is the same server, so `/api/health` answers and
the link simply goes through. The `ei site e app ta nei` note only ever appears if
somebody hosts the story **alone**, which is not how this is meant to be deployed.

# Putting the house online

The app is a small Node server: it serves the pages, and keeps the diary and the
pictures in Postgres (or, without a database, in one JSON file and a folder).
That means the thing you upload is the **whole `heartspace` folder** (or
`ami-tumi-deploy.zip`, which is that folder without `node_modules`), not a single
HTML page.

The story is different: `mimi.html` is genuinely one file and needs nothing.

```
heartspace/
├── server/  shared/  src/  public/   the code
├── dist/            built pages (the host rebuilds these)
├── story/mimi.html  the 7.9 MB story, served at /story
├── uploads/         the pictures that ship with the app
├── Dockerfile       one image if you want it
├── render.yaml      one click on Render
├── railway.json     one click on Railway
└── Procfile         anything Heroku shaped
```

---

## 0. Where the data lives

Two options, one switch, `DATABASE_URL`.

**Postgres (recommended, and what this house now uses).** With `DATABASE_URL`
set, the whole house is in one Neon (or any Postgres) database:

| table | what is in it |
| --- | --- |
| `house_state` | one row, `id = 1`, the entire state as `jsonb`: posts, diary pages, dares, both profiles |
| `house_media` | one row per picture, video or voice note, `bytea` bytes plus its mime type |

That means no disk on the host, free tiers keep everything, and a redeploy
cannot lose the diary. The tables create themselves on first boot, and the seed
(two posts, three pages, three dares, both profiles, the bundled pictures) is
written once, into an empty database only.

**Files (the fallback).** With no `DATABASE_URL`, it behaves exactly as before:
`data/db.json` and the `uploads/` folder. Good for a laptop, and it needs a real
disk to survive on a host.

Two rules that come from the design:

1. **Run one instance.** The state is a single document; two copies running at
   once would each hold their own memory of it. There is a version guard that
   refuses a write when another copy has written more recently, so the worst
   case is a stale instance that stops saving (it logs `save skipped`) rather
   than one that eats the newer diary. Do not scale to two instances.
2. **Back up with `pg_dump`**, not by copying a folder:

```bash
pg_dump "postgresql://…" > ami-tumi-$(date +%F).sql
```

---

## 1. Pick the shared word first

One word (or a small phrase) opens the house on every device. Set it as
`HOUSE_KEY` on the host and nobody else can read the diary, the photos or the
story, even if they find the address.

```
HOUSE_KEY = tomar-chelebela-2011      # anything you both remember
```

Leave `HOUSE_KEY` empty and the house runs with no lock at all, which is how it
behaves on a laptop. On a public address, set it.

The first visitor sees a small card: *ei ghor ta tala diye rakha*, one field,
and after the right word the server leaves a cookie that lasts a year. Both of
you type it once per device.

---

## 2. Render (the shortest path)

1. Make a free account at render.com, and a free Neon database (neon.tech, one
   project, one branch, copy the **pooled** connection string).
2. **New → Blueprint** and point it at the repo, or **New → Web Service** and
   upload the zip.
3. Render reads `render.yaml` and fills everything in:
   - build `npm ci && npm run build`
   - start `npm start`
   - health check `/api/health`
   - a generated `HOUSE_KEY`, shown under **Environment**
   - `DATABASE_URL`, which it asks you to paste on the first deploy
4. Paste the Neon string into `DATABASE_URL`. **Create**. First build is about
   two minutes.
5. Open the address, copy the `HOUSE_KEY` from **Environment**, and unlock.

No disk, no paid plan, and the diary still survives every redeploy and every
sleep, because the state lives in Neon. Free Render services sleep after a
while; the first visit after that takes a few seconds to wake.

---

## 3. Railway

1. **New Project → Deploy from GitHub repo** (or `railway up` from this folder).
2. Railway reads `railway.json`: `npm ci && npm run build`, then `npm start`.
3. **Variables**: `HOUSE_KEY=…` and `DATABASE_URL=…` (the Neon string).
4. **Settings → Networking → Generate domain**.

No volume needed. If you would rather keep files on Railway than use Postgres,
add a volume at `/data` and set `DATA_DIR=/data`, `UPLOADS_DIR=/data/uploads`
instead of `DATABASE_URL`.

---

## 4. Your own server, Docker

```bash
docker build -t ami-tumi .
docker run -d --name ami-tumi \
  -p 8080:8080 \
  -e HOUSE_KEY=your-word \
  -e DATABASE_URL="postgresql://…" \
  --restart unless-stopped \
  ami-tumi
```

(add `-v ami-tumi-data:/data` only if you are using the file store instead of
Postgres.)

Then `http://your-server:8080/app/`. Put nginx or Caddy in front for HTTPS:

```
ami-tumi.example.com {
  reverse_proxy 127.0.0.1:8080
}
```

No Docker? Any Node 20+ box works:

```bash
npm ci && npm run build
HOUSE_KEY=your-word DATA_DIR=/var/lib/ami-tumi UPLOADS_DIR=/var/lib/ami-tumi/uploads npm start
```

with a systemd unit that restarts it, and `pm2` if you prefer that.

---

## 5. GitHub Pages, Netlify, Vercel (and the 404 you get there)

They serve static files only. There is no Node process, so there is no API, no
database, no uploads: the app will say *server er sathe jog hoye parlam na*, and
`/app/` itself 404s with the host's own page, because nothing rewrites that path
to the app shell. This is not a mistake in the zip, it is the wrong kind of host.

- **The story belongs there.** `story/mimi.html` is one file and runs perfectly on
  Netlify: rename it `index.html`, drop it in the publish folder, done. That is
  what `story-for-netlify.zip` is.
- **The app does not.** Put it on Render, Railway or a box of your own, all three
  are section 2 to 4 above.

If you want both on one domain later, keep the story on Netlify at `/story` and
the app on Render, and link them, or point a subdomain at each.

---

## What lives where

| Setting | Meaning | Value on a host |
| --- | --- | --- |
| `PORT` | the port the server listens on | set by the host |
| `HOUSE_KEY` | the shared word | your word |
| `DATABASE_URL` | Postgres, holds the state and the media | the Neon string |
| `DATA_DIR` | folder holding `db.json`, only without Postgres | `/data` |
| `UPLOADS_DIR` | folder holding media, only without Postgres | `DATA_DIR/uploads` |

On first boot with an empty volume the server writes the seed state (two posts,
three diary pages, three dares, both profiles) and copies the bundled pictures
from `uploads/` into the volume, so the house is furnished when it opens.

## Backups

Inside the app: the feather menu, **Sob kichu save koro**, gives you a `.json` of
the state (the pictures stay where they are). For a complete copy with Postgres:

```bash
pg_dump "postgresql://…" -Fc -f ami-tumi-$(date +%F).dump   # everything
pg_restore -d "postgresql://…" ami-tumi-2026-11-29.dump     # put it back
```

On the file store instead: the `data/` folder plus `uploads/` is the whole house,
so `tar czf backup.tgz data uploads` while the app is stopped.

## If something looks wrong

- **502 or "no healthy upstream"**: the build failed. Open the host's log, it is
  almost always `npm ci` and a lockfile out of date; run `npm install` locally and
  commit `package-lock.json`.
- **server er sathe jog hoye parlam na**: the pages loaded but the API did not
  answer. Check the health endpoint: `https://your-address/api/health` should
  return `{"ok":true,...}`.
- **Photos gone after a deploy**: on the file store there was no volume, or
  `UPLOADS_DIR` was outside it. With `DATABASE_URL` set this cannot happen, the
  bytes are in `house_media`.
- **`save skipped: another copy of the app wrote more recently`**: two instances
  are running against one database. Scale back to one; the guard is what stopped
  the older copy from overwriting the newer diary.
- **`postgres unreachable, falling back to files`**: the connection string is
  wrong, or the database is asleep and did not answer within twelve seconds. The
  app starts anyway on the file store, so you can see the site and fix the
  variable.
- **Everyone asked for the key again**: the cookie lasts a year per device; a new
  address or a cleared browser asks once more.
- **Old page after a deploy**: hard refresh. The HTML is not cached, the assets
  are hashed.

## 6. Two addresses: the story somewhere, the app somewhere else

If the story lives on Netlify (or Vercel, or Pages) and the app lives on Render,
the story's way out has to know where the app is. Otherwise the link asks for
`/app/` on the story's own host, the story-only rewrite serves `index.html`
again, and the reader sees mimi.html reload over and over.

Two things handle it, both already in the file:

1. **The guard.** Before it navigates, the link asks the API if it is alive
   (`/api/health`). If the answer is no, it does not navigate at all, it says
   `ei site e app ta nei` and stays on the story.
2. **The pointer.** Put the app's address in the meta tag near the top of the
   story file:

   ```html
   <meta name="hs-app" content="https://your-app.onrender.com">
   ```

   With that set, the link goes straight to the app, on the app's own host, and
   the health check is skipped because a different origin cannot loop.

The Netlify zip also ships a `404.html` and `_redirects` that refuse `/app/*`
and `/api/*` instead of serving the story again, so even an old bookmark shows
a plain page saying the app is somewhere else, with a link back to the story.

The app deployment needs none of this: it serves the story at `/story` and the
API at `/api`, so the guard finds the API and the link works as it is.

## 7. Netlify, the merged way (functions)

Netlify can host both halves, but not with a drag and drop: a dropped folder is
only ever static files, and the house needs code that answers `/api`. Netlify
runs that code as a Function, and Functions are only deployed by a real build,
which means the Netlify CLI or a Git repo.

Everything for it is already in this folder:

| Piece | File |
|---|---|
| the story at `/`, the app at `/app/`, a real 404 | `scripts/netlify-build.mjs` |
| the API as one function | `netlify/functions/api.ts` |
| the rewrites for `/api/*`, `/media/*`, `/app/*` | `netlify.toml` |
| a local stand-in so it can be tested before deploy | `scripts/netlify-shim.mjs` |

From a computer with Node, in this folder:

```bash
npm ci
npx netlify login
npx netlify link            # pick the site you already made
npx netlify deploy --build --prod
```

Then, in the Netlify site: **Site configuration → Environment variables**, add
`DATABASE_URL` (the Neon string) and `HOUSE_KEY` (any word you two share). The
function reads them on its first call; redeploy once after adding them.

What you get on the one address:

```
/            the story
/story       the same story
/app/        the house
/api/*       the data, as a function
/media/*     the photos, as a function
```

Test it locally first with `npm run build:netlify && npx tsx scripts/netlify-shim.mjs`
and open `http://localhost:8890`.

## 8. Putting real words into the diary

The house ships with two starter pages. To put the real dated pages in, write them
in one markdown file and run the seeder. Nothing is paraphrased: every character of
the body is stored as written.

```
## 2026-09-10 | mimi | Shironam
mood: soft
first paragraph

second paragraph
```

```
node scripts/seed.mjs diary --src ../work/diary_source.md --force
```

Dates can be `2026-09-10`, `10/09/2026`, `10/09` or `10 Nov`. `mood:` is optional.
Who wrote the page is `mimi` or `saad`. Add `--dry` to preview without touching the
database. `node scripts/seed.mjs posts dares` fills the feed and the dare board only
when they are empty, and never overwrites pages that are already there.

Restart the API after seeding so it reads the new version, or reload the app.

## 9. The bar under the story, and what two devices do

The story carries the same five room bar as the app (`Previous` is the story
itself). `Previous` on the app bar opens `/`, and the other four come back in at
`/app/`, `/app/?room=diary`, `/app/?room=dares`, `/app/u/<who>`. The Ami link
follows whoever this device chose. If the story is ever rebuilt, run
`node scripts/apply-story-nav.mjs` so the bar goes back in.

Saves are merged, not last-write-wins: if the database moved on between our read
and our write, the app re-reads the newest house, replays the change on top of
it, and writes again. Two devices can write at the same time and both keep their
words. If it ever gives up, the server log says
`the house kept changing underneath`.
