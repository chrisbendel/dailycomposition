# Daily Composition

Learn to see photos. One photo a day to train your eye for composition, every past day to go back
to, and a few short lessons. It's live at https://dailycomposition.com.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer. You don't need a Cloudflare account, because
the database and the images are local too.

```bash
npm ci
npm run setup
npm run dev
```

Then open http://localhost:5173 in Chrome or Firefox. Safari doesn't keep the player cookie on
localhost. Two pages only exist here: `/design` shows every design token and component, and `/review`
is for deciding on photos yourself, but it shows you the answers.

| Command | What it does |
|---|---|
| `npm run setup` | Updates the local database, gets missing images and loads the photos, drafts included. Run it again after pulling. |
| `npm run dev` | Starts the site and the API |
| `npm test` | Runs all tests |
| `npm run typecheck` | Finds type mistakes |
| `npm run catalog:check` | Checks every photo file for mistakes and repeats |
| `npm run catalog:local` | Loads your changes to photo files into the local database |
| `npm run catalog:flagged` | Lists live photos that need another look, without the answers |

The other `catalog:` commands are steps in the `review-photos` skill.

## What each folder does

| Folder | What's inside |
|---|---|
| `src/` | The website (React). Design tokens are in `styles/tokens.css`. |
| `src/lessons/` | One file per lesson, listed in `lessons.ts` |
| `worker/` | The API (Hono), which runs on Cloudflare |
| `shared/` | What both sides use, like the list of elements |
| `migrations/` | The database tables, as plain SQL |
| `catalog/photos/` | One JSON file per photo of the day: answer, text, credit, link to the original |
| `catalog/lesson-photos/` | The same for photos in lessons, but only credit and image. No photo is in both. |
| `catalog/images/` | The images. Not in Git, `npm run setup` gets them. |
| `scripts/` | Tools for the catalog, the deploy and the nightly search |
| `test/` | Tests for the site and the API. Tests for scripts are next to the script. |
| `.claude/skills/` | Steps Claude follows, like writing a lesson or reviewing photos |

`WRITING.md` says how the site talks. `CLAUDE.md` has the rules and decisions.

## How a photo gets on the site

**Every night, by itself.** `.github/workflows/find-photos.yml` looks at about 60 free photos. Three
small AI models on Cloudflare judge them, play them blind and write the text. The best one goes
straight to `main`, but only if it's a clear example. The rules are at the top of `scripts/judge.ts`.
After a week without a new photo the run fails, so GitHub sends an email.

**When you ask Claude.** It adds photos as drafts, and three agents play them blind. If they agree,
the photo is approved, and it goes live when you merge the pull request.

At midnight UTC, `worker/daily.ts` picks the newest approved photo that was never used. If all were
used, it's the one from longest ago.

To take a photo off the site, set its `status` to `rejected` and merge that. "Not a good example?"
only saves a flag. Ask Claude to review the flagged photos now and then.

## From a tap to a saved answer

1. `src/pages/DayPage.tsx` asks the API for the photo and 4 choices. The answer isn't sent along.
2. `src/components/Round.tsx` runs the steps: load, choose, reveal.
3. A tap sends your choice to `POST /api/responses` in `worker/index.ts`.
4. `worker/player.ts` finds your player ID in a cookie, or makes one.
5. `worker/responses.ts` saves the answer, and replies with the explanation and, from 10 votes, how
   others voted. Only your first answer to a photo counts in those votes.

Nobody needs an account. Signing in with a passkey (`worker/passkeys.ts`, `src/passkey.ts`) keeps your
answers on all your devices. We save no name or email, so a lost passkey can't be recovered.

## How the site goes live

`.github/workflows/deploy.yml` tests every pull request and puts a preview online, with the link in a
comment. Merging to `main` updates the live database, images and site. All previews share one
database and bucket, apart from the live ones, so two pull requests that change the same photo or
table can get in each other's way.

The Cloudflare settings are in `cloudflare.config.ts`. Only these are outside the repository:

- `CLOUDFLARE_API_TOKEN`, a GitHub secret, to deploy
- `CLOUDFLARE_AI_TOKEN`, a GitHub secret that can only use AI, for the nightly search
- `PUSH_KEY`, a GitHub secret that lets the nightly search add its photo to `main`
- "Always Use HTTPS", a setting of the domain in Cloudflare

## What it costs

Nothing. It runs on Cloudflare's free plan, and the nightly search stops itself at half of the free
AI allowance. The site never calls AI, so visitors can't cause AI costs. Claude Code counts toward
your Claude plan.
