# Daily Composition

A small site that trains the owner to recognize photo composition. Read
`README.md` first: it explains the folders and how an answer gets saved.

## Rules
- Claude handles git: branches, commits, pushes and opening pull requests. Chris
  tests locally and decides what gets merged.
- Never deploy without asking.
- Chris is learning: clear, boring code over clever code. Explain new dependencies.
- After each milestone, say in a few sentences what was built and which 1-2 files to read.
- Out of scope for v1: accounts, submissions, comments, AI grading. Don't block them either.

## Must cost nothing
Cloudflare Workers Free plan only. Limits (check the docs again before relying on
them): 100,000 Worker requests/day, 10 ms CPU, D1 5M rows read and 100k written/day.

## Look and feel
The photo is everything. Quiet page, as few controls and words as possible.
Inspired by *Framed Ink* (Marcos Mateu-Mestre): see an image as a few simple
shapes of light and dark before you see the subject. Never copy its art or text.
- Photos are always shown in black and white (`--photo-filter`). No color toggle.
- Photo on top, choices as plain words below. No tapping on the photo.
- The reveal is the lesson: the photo turns into a few flat shapes (`Sketch.tsx`), then
  comes back. One idea, two sentences, one thing to try. Nothing is drawn over the photo.
- Navigation stays hidden until the reveal. Credit and votes sit behind "More".
- Pick photos that still work without color.

## Decisions
- Cloudflare setup lives in `cloudflare.config.ts`. The current Vite plugin ignores
  `wrangler.jsonc`, and the command line tool is `cf`, not `wrangler`.
- `catalog/photos/*.json` is the source of truth for photos. Scripts load it into D1.
- Photos are downloaded once, resized to WebP, and served as static files. No live
  API calls or embeds. Move to R2 when there are several hundred.
- CC0 or public domain only. Verify on each photo's source page. Store credit.
- A new photo is `"status": "draft"`. Only Chris approves. Approving also moves the
  images from `catalog/drafts/` to `public/photos/`.
- Alt text, IDs and file names must not hint at the answer.
- Each photo has a hand-made `sketch`: 2-4 big masses in dark, mid or light, plus lines
  only if they matter. If a photo can't be reduced like that, don't use it.
- Elements that are also in the photo go in `otherElements`, so they're never distractors.
- The daily photo changes at midnight UTC and is saved per date in `daily_photos`.
- Public totals count first answers only. Progress will count every answer.
- Styles use tokens from `src/styles/tokens.css`, never one-off values.
- `/design` and `/review` exist only in development.

## Rate limits when finding photos
Openverse allows 10 anonymous searches a day. Wikimedia limits shared cloud
addresses heavily. Obey `Retry-After`, save results, never repeat a search.

## Milestones
1. Done: full loop, `/design`, API, tests, 5 draft photos.
2. Practice weighted toward missed elements, Progress page, rate limiting,
   accessibility check.
3. Openverse import script, local `/review` page, 30 photos (about 3 per element).
4. Finish the README (adding photos, deploying), then a deploy checklist.

Check work with `npm run typecheck`, `npm test` and `npm run catalog:check`.
