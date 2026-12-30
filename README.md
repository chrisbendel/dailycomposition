# Daily Composition

Learn to see photos. One photo a day, and every past day to go back to, to
train your eye for composition.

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

## How a photo gets on the site

1. **Find:** you ask Claude for photos. It searches museums and Wikimedia Commons, and
   writes a file for each photo in `catalog/photos/`, with a link to the original image.
2. **Draft:** Claude writes the label, the text and the credit into that file.
   `npm run catalog:images` downloads the image once and makes the two sizes we use.
3. **Check:** `npm run catalog:check` looks for mistakes and repeats. No AI.
4. **Review:** three Claude agents play the photo blind. If they agree, it's approved.
5. **Merge:** you merge the pull request. It has the text, but no images.
6. **Deploy:** starts by itself after the merge. The images go into R2, Cloudflare's file
   storage. The text goes into D1, the database, with only the name of the image.

Images are never in Git. On your computer they're in `catalog/images/`, and
`npm run setup` gets any that are missing. If you lose the folder, it makes them again
from the original links.

### A new photo every night

GitHub also looks for photos by itself, every night around 03:17 UTC
(`.github/workflows/find-photos.yml`). Your computer isn't needed:

1. It takes the next 60 or so photos: modern ones from Unsplash, the best of Wikimedia Commons,
   America from 1935 to 1944, large format masters like Eugène Atget and Ansel Adams, and older ones from the Cleveland Museum of Art. All are free to use.
2. Clef, a small AI model on Cloudflare, says which element does the most work, how sure it is,
   and how strong the photo is. Only a clear winner in a strong photo goes on.
3. Another model, Gemma, plays the photo like a visitor. It has to pick the same.
4. A script checks for repeats and, for Unsplash photos, for proof of the license.
5. A third model, Qwen, writes the text, and Clef checks that it fits the photo.

Every night another source goes first, so old and new photos mix. The best one is added to `main`, which starts a normal deploy. At the next midnight UTC it
becomes the photo of the day. Some nights find nothing, and then an older photo that was never used
gets its turn. After a week without a new photo, the run fails on purpose, so GitHub sends an email.
If a source is down or blocks GitHub, the search tries the same page again the next
night. The rules a photo has to pass are at the top of
`scripts/judge.ts`. To take a photo off the site, set its `status` to `rejected` and merge that.

## Lessons

"Lessons" in the header opens a list of all lessons. Each lesson is one file with text and
exercises, like `src/lessons/WinterWoods.tsx`. `src/lessons/Lesson.tsx` puts the parts in the same
order in every lesson, and the list comes from `src/lessons/lessons.ts`. Nothing you do in a
lesson is saved. How the text should sound is in `WRITING.md`. Claude Code
gets it, and the steps in `.claude/skills/write-lesson/`, before its first edit (`scripts/writing-hook.ts`). The versions with only dark and light are made in the browser from the photo
itself (`src/lessons/tones.ts`), without AI.

The photos are in `catalog/lesson-photos/`, apart from the photos of the day, so a lesson never
spoils a coming day. `npm run catalog:check` makes sure that no photo is in both.

### Where AI is used, and what it costs

- **On Cloudflare**, for the nightly search. It can't cost money: the free plan has no billing for AI, it
  just stops at 10,000 neurons (Cloudflare's unit for AI work) a day. Our own limit in
  `scripts/judge.ts` stops at half of that, in case the plan ever changes. The key is a repository secret called
  `CLOUDFLARE_AI_TOKEN`, which can only use AI.
- **In Claude Code**, for steps 1, 2 and 4 above, only when you ask. It counts toward the limits of
  your Claude plan.

The site itself never calls AI, so visitors can't cause AI costs.

The first review, 3 agents and 18 photos, used about 170,000 tokens (57,000 per agent).

## When a photo isn't clear

After answering, anyone can tap "Not a good example?". It's saved in the `flags` table, once per
person, and nothing else happens by itself. So nobody can take a photo off the site with fake flags.

`npm run catalog:flagged` lists the photos to look at again: 3 or more flags, or at least 10 people
answered and most of them picked something else. Ask Claude to review the flagged photos. It has
them played blind again, and then either rejects a photo or keeps it.

## Review photos

Agents do this, so you can play every photo without knowing the answer: ask Claude to
review the drafts. Three of them play each photo blind, and it's approved if they agree with
the label. Questions only you can answer, like an unclear license, are at the top of
http://localhost:5173/review.

You can also decide yourself, but that shows you the answer. With `npm run dev` running,
open the review page and pick a waiting photo. You answer it first, like a visitor. If you
pick something else than the label, maybe the photo isn't clear enough. Then you can fix the
text, and approve or reject it. Both take you to the next waiting photo.

Your decisions are saved in `catalog/photos/`. To play with your edits on the local site, run
`npm run catalog:local`. Nothing goes live until the next deploy.

Locally, every reload lets you answer a day again. On the live site you see your saved
answer instead.

Use Chrome or Firefox locally. Your player cookie is HTTPS-only, and Safari
doesn't make an exception for localhost, so there it would forget you.

| Command | What it does |
|---|---|
| `npm run setup` | Creates the local database, gets the images and loads the photos. Run it again after pulling changes. |
| `npm run dev` | Starts the site and the API, and reloads when you edit something |
| `npm test` | Tests the API, the daily photo, the choices and saving a review |
| `npm run typecheck` | Finds type mistakes |
| `npm run build` | Makes the version that would be deployed |
| `npm run catalog:check` | Checks every photo file for mistakes, and drafts for repeats |
| `npm run catalog:images` | Downloads the images that are missing on your computer |
| `npm run catalog:blind` | Prepares the blind test for the drafts |
| `npm run catalog:decide` | Approves or rejects photos without opening the review page |
| `npm run catalog:flagged` | Lists live photos that need another look, without the answers |
| `npm run catalog:local` | Loads the photos into the local database, **drafts included** |

`setup` and `catalog:local` include drafts so you can try them. The live site
will only ever get photos marked `"status": "approved"`. They also fill in a few
pretend past days, so that page isn't empty.

## Keep your history on all your devices

Nobody needs an account. Your answers belong to a random player ID in a cookie, so they stay in one
browser. "Sign in" in the header uses your passkey: a key that your device keeps, and that you unlock
with your face, finger or PIN. If it finds none on your device, it asks if you want to create one or
already have one. Browsers that can't look for one quietly, ask that first. Sign in on another device,
and your answers are there too.

- We save only the public half of the key. No name, no email, no password.
- Answers you gave before signing in come along. If you answered a photo on both devices, the
  earliest answer counts.
- Apple and Google copy a passkey to your other devices with the same account. Anywhere else, choose
  to use a phone in the sign-in window, and scan the QR code.
- There's no email, so there's no way to recover a lost passkey. Phones and password managers
  usually keep a copy for you.
- A passkey belongs to one address. The live site, each preview and your computer all need their own.

`worker/passkeys.ts` is the server side and `src/passkey.ts` the browser side. Checking a passkey is easy
to get wrong, so [SimpleWebAuthn](https://simplewebauthn.dev) does that part.

## How the site goes live

Merging to `main` puts the site live. GitHub runs `.github/workflows/deploy.yml`:

1. Run the tests and build the site.
2. Update the database tables (`migrations/`).
3. Make and upload the images the live site doesn't have yet.
4. Load the texts of the approved photos.
5. Deploy the site to https://dailycomposition.com.

If a step fails, the ones after it don't run.

### Previews

A pull request only runs step 1, and then puts a copy of the site online to try it. A
comment on the pull request has the link, and every push updates the preview.

- All previews share their own database (`dailycomposition-preview`) and bucket
  (`dailycomposition-photos-preview`), apart from the live ones. A few pretend past days are
  in there too. What you answer there isn't saved on the live site.
- Two pull requests that change the same photo or the database tables can get in each other's
  way, because they share one database.
- Anyone with the address can open a preview, but search engines don't list it.
- Only branches in this repository get one, because it needs the Cloudflare key.
- They're part of the free plan. Above 100 previews, Cloudflare deletes the oldest.

The settings are in `cloudflare.config.ts`. Only these are outside the repository:

- The keys GitHub uses to reach Cloudflare: repository secrets called `CLOUDFLARE_API_TOKEN` (to
  deploy) and `CLOUDFLARE_AI_TOKEN` (to find photos).
- The key that lets the nightly search add its photo to `main`: a repository secret called
  `PUSH_KEY`. Everything else still needs a pull request.
- "Always Use HTTPS", a setting of the domain in Cloudflare. It sends `http://` to `https://`.

## What each folder does

| Folder | What's inside |
|---|---|
| `src/` | The website (React): `pages/`, `lessons/`, `components/`, and all design tokens in `styles/tokens.css` |
| `worker/` | The API (Hono), which runs on Cloudflare |
| `shared/` | Things both sides use: the list of elements, the shapes of the data |
| `migrations/` | The database tables, as plain SQL |
| `catalog/photos/` | One JSON file per photo of the day: labels, explanation, credit |
| `catalog/lesson-photos/` | One JSON file per photo in a lesson: only the credit and the image. The lesson has the text. |
| `catalog/images/` | The images. Not in Git, see above. |
| `scripts/` | Small tools you run by hand |
| `test/` | Tests |

## How the days add up

At midnight UTC, Cloudflare runs `scheduled` in `worker/index.ts`. It picks the
newest approved photo that was never used and saves it in the `daily_photos` table, even
if nobody visits. If all were used, the oldest one comes back. Once a day is over,
its photo shows up under Past days, never earlier. There, the arrows
in the header (or on your keyboard) take you to the day before or after.

The schedule doesn't run on your computer. There, the first visit of the day picks
the photo.

## From a tap to a saved answer

1. `src/pages/DayPage.tsx` asks the API for today's photo. The reply has the
   photo and 4 choices, but not the answer.
2. `src/components/Round.tsx` runs the steps: load, choose, reveal.
3. When you tap a word, `src/api.ts` sends the choice and the time it took to
   `POST /api/responses`.
4. `worker/index.ts` receives it. `worker/responses.ts` checks every value, and
   `worker/player.ts` finds your player ID, or makes one and sets the cookie.
5. `worker/responses.ts` saves one row in the `responses` table. It's marked
   `is_first` only if it's your first answer to this photo.
6. The API replies with the answer, the explanation and, from 10 votes, how
   others voted. `Round.tsx` moves to the reveal.
