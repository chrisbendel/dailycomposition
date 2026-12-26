# Daily Composition

Learn to see photos. One photo a day, plus endless practice, to train your eye
for composition.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer. You don't need a
Cloudflare account: everything, including the database, runs locally.

```bash
npm ci
```

```bash
npm run setup
```

```bash
npm run dev
```

Then open http://localhost:5173. Every design token and component is at
http://localhost:5173/design (that page is not in the real build).

Use Chrome or Firefox locally. Your player cookie is HTTPS-only, and Safari
doesn't make an exception for localhost, so there it would forget you.

| Command | What it does |
|---|---|
| `npm run setup` | Creates the local database and loads the photos. Run it again after pulling changes. |
| `npm run dev` | Starts the site and the API, and reloads when you edit something |
| `npm test` | Tests the API, the daily photo and the distractor rule |
| `npm run typecheck` | Finds type mistakes |
| `npm run build` | Makes the version that would be deployed |
| `npm run catalog:check` | Checks every photo file for mistakes |
| `npm run catalog:local` | Loads the photos into the local database, **drafts included** |

`setup` and `catalog:local` include drafts so you can try them. The live site
will only ever get photos marked `"status": "approved"`.

## What each folder does

| Folder | What's inside |
|---|---|
| `src/` | The website (React): `pages/`, `components/`, and all design tokens in `styles/tokens.css` |
| `worker/` | The API (Hono), which runs on Cloudflare |
| `shared/` | Things both sides use: the list of elements, the shapes of the data |
| `migrations/` | The database tables, as plain SQL |
| `catalog/photos/` | One JSON file per photo: labels, explanation, overlay, credit |
| `catalog/drafts/` | Images of drafts. Never deployed. |
| `public/photos/` | Images of approved photos. Deployed. |
| `scripts/` | Small tools you run by hand |
| `test/` | Tests |

## From a tap to a saved answer

1. `src/pages/DailyPage.tsx` asks the API for today's photo. The reply has the
   photo and 4 choices, but not the answer.
2. `src/components/Round.tsx` runs the steps: load, look for 3 seconds, tap,
   choose, reveal.
3. `src/components/TapTarget.tsx` turns your tap into percentages of the photo,
   so it means the same on every screen size.
4. When you pick an element, `src/api.ts` sends the tap, the choice and the time
   it took to `POST /api/responses`.
5. `worker/index.ts` receives it. `worker/responses.ts` checks every value, and
   `worker/player.ts` finds your player ID, or makes one and sets the cookie.
6. `worker/responses.ts` saves one row in the `responses` table. It's marked
   `is_first` only if it's your first answer to this photo.
7. The API replies with the answer, the overlay, the explanation and, from 10
   votes, how others voted. `Round.tsx` moves to the reveal, and
   `Overlay.tsx` draws the lines.
