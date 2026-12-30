# Daily Composition

A small site that trains the owner to recognize photo composition. Read
`README.md` first: it explains the folders and how an answer gets saved.

## Rules
- Claude handles git: branches, commits, pushes and opening pull requests. Chris
  tests locally and decides what gets merged.
- Every pull request gets a preview with its own database and bucket. After opening one, give
  Chris the preview's link.
- Merging to `main` deploys the site (`.github/workflows/deploy.yml`), so Chris's merge is the
  go-ahead. Never deploy or change the live database or bucket any other way without asking.
  One exception, chosen by Chris: the nightly photo search adds its photo to `main` by itself.
- Chris is learning: clear, boring code over clever code. Explain new dependencies.
- After each piece of work, say in a few sentences what was built and which 1-2 files to read.
- Out of scope for v1: submissions, comments, AI grading. Don't block them either.

## Must cost nothing
Cloudflare Workers Free plan only. Limits (check the docs again before relying on
them): 100,000 Worker requests/day, 10 ms CPU, D1 5M rows read and 100k written/day.

AI runs in two places. In Claude Code, on Chris's Claude plan, when Chris asks. And every night on
Cloudflare Workers AI, to find one new photo (`scripts/find-photo.ts`), within its free 10,000
neurons a day: on the free plan it fails after that instead of billing. No other scheduled AI and
no other API keys without asking first.
After running agents, say how
many ran, on which model, and how many tokens they used.

## Writing
`WRITING.md` says how the site talks. Follow it for every word people read on the site, and add Chris's
examples to it. When the voice changes, check that all lessons still match.

@WRITING.md

## Look and feel
The photo is everything. Quiet page, as few controls and words as possible.
Inspired by *Framed Ink* (Marcos Mateu-Mestre): see an image as a few simple
shapes of light and dark before you see the subject. Never copy its art or text.
- Photos are in black and white (`--photo-filter`) until someone turns on color with the three small
  lights in the bottom right corner (`ColorSwitch.tsx`). It's for every page, lessons too, and
  remembered in the browser. The logo and the tab icon follow it. It's an experiment (#10).
- Photo on top, choices as plain words below. No tapping on the photo of the day.
- The reveal is a small lesson: one idea, two sentences, one thing to try. The first sentence says
  what in the photo does the work, the second what that makes you feel or where your eye goes. "It
  feels calm" is enough, don't force drama. Small gray text names at most two other elements that
  may be there too. The photo of the day stays untouched. Drawn shapes on top were tried and removed (#11).
- In a lesson, a photo can be changed or drawn on, but people try it themselves before they see
  our reading. Our reading is one of several, never the right answer.
- A round ends without a button. The header is enough to go somewhere else.
- No loading bar, countdown or delay. The choices appear together with the photo, in gray, so
  the photo stays the center of attention.
- The header is always there and always small: the logo (today's photo) on the left, "Lessons",
  "Past days" and "Sign in" (or "Sign out") as plain links on the right, no menu. On a past day its date is in between, with
  arrows to the days next to it. No answer needed to skip a day.
- No "correct" or "wrong", no ticks, no score colors. The heading is the answer. If you
  picked something else, small gray text says what.
- Votes are one line of text, no bars.
- "Past days" has two groups, "to answer" and "answered", each with a count. That's the only sign of
  progress: no ticks, dimmed photos or progress bar.
- "Not a good example?" is the last small line of the reveal. A flag never changes the site by
  itself: flagged photos wait for a review (`npm run catalog:flagged`).
- Credit is always visible after answering, never before: titles can give the answer away.
- Pick photos that still work without color.

## Decisions
- Cloudflare setup lives in `cloudflare.config.ts`. The current Vite plugin ignores
  `wrangler.jsonc`, and the command line tool is `cf`, not `wrangler`.
- `catalog/photos/*.json` is the source of truth for photos. Scripts load it into D1.
- Images live in R2 (Cloudflare's file storage), never in Git. Each photo file has the
  `imageUrl` of the original, and `npm run catalog:images` makes our two WebP sizes from it.
  The Worker serves them at `/photos/`. No live API calls or embeds.
- An image never changes once its photo is live, because browsers keep it for a year. A new
  version gets a new photo ID.
- CC0, public domain, "no known restrictions" or CC BY only. CC BY also needs a note that
  we changed the photo, which the credit line adds. Nothing with ND, NC or SA. Verify on
  each photo's own source page: a collection can hold exceptions. Store credit.
- No photo twice. `catalog:check` blocks the same source page and near-identical pixels, and
  lists pairs that look a bit alike, to compare by eye. A heavy crop can still slip through.
- Chris uses the site to learn, so never tell Chris the answer to a photo: not in replies,
  commits, issues or pull requests.
- The nightly search approves its own photos, so its rules are strict (top of `scripts/judge.ts`).
  When in doubt, no photo. Never loosen them just to get more photos.
- A photo that Claude adds is `"status": "draft"` first. Agents play it blind and approve it if they agree (the
  `review-photos` skill). Chris only gets questions, like an unclear license, and can still
  decide anything on `/review`. Rejected files stay, so they aren't suggested again. Put
  questions for Chris in `reviewNote`, without the answer.
- Alt text, IDs and file names must not hint at the answer.
- Every photo is a clear example of one element. If two could win, don't use it (maybe later, as a
  harder level).
- Pick photos you can reduce to 2-4 big masses of dark, mid and light in your head. If you
  can't, don't use it.
- Elements that are also in the photo go in `otherElements`, so they're never distractors.
- One daily photo is the heart of the site. Past days pile up in `/past`, a gallery
  where every photo keeps its own shape. No photo can be seen through the API before its day.
- The daily photo changes at midnight UTC (a cron trigger) and is saved per date in
  `daily_photos`. The newest unused photo goes first, so last night's find is today's photo. Older
  ones only fill the days without a new one. The search has to keep going without Chris.
- Lessons (`src/lessons/`) teach, the daily photo tests. The order is: compare, read why, try it,
  practice mixed with other elements, your own photos, next time you're out (#23 has the research). `Lesson.tsx` keeps
  that order the same in all of them. A new lesson is one file and a line in `lessons.ts`. No editor.
- Lesson text follows `WRITING.md`: one idea per lesson, 1-3 short paragraphs per part, and the same
  headings in every lesson. Start from *Framed Ink*, then textbooks.
- The site is for slow photography: one good photo out of 100, not one out of 10,000. Chris shoots large
  format. So "Next time you're out" is always: look first without a camera, decide, then take one photo.
  Never "take a few and compare". It has to work with film too, where you can't check the result right away.
- Most people read this on the couch at night. So everything in a lesson works right there, and "With your
  own photos" is something to do now with photos you already have. Only the last part is for later.
- The lessons belong together, like chapters. With every new lesson, reread the others: link to one that
  explains something already, let older ones point to the new one where it helps, and check the order in
  `lessons.ts`. If the idea overlaps with an existing lesson, add to that one instead of making a new one.
- Lesson photos are in `catalog/lesson-photos/` and never in the daily queue. They follow the
  same license rules. Two photos to compare have the same shape, so neither one looks more important.
- Open and read every source before a lesson cites it. Say what is evidence and what is opinion.
- Public totals count first answers only. Progress will count every answer.
- Accounts are optional and only a passkey (#14): no email, name or password. Playing never needs one.
  Signing in puts the account's player ID in the player cookie, so that ID is a secret: never send
  it to the browser any other way, and never log it.
- Styles use tokens from `src/styles/tokens.css`, never one-off values.
- `/design` and `/review` exist only in development.

## Where photos come from
Mix eras and sources, from the first photos to today, so a week doesn't look like one collection.
The nightly search gives every source a turn. It gets most photos through Wikimedia Commons, because
the Art Institute of Chicago's images and the Library of Congress's search don't answer GitHub (tested
Dec 2026). Counted Dec 2026:
- Wikimedia Commons, featured pictures: 2,280 CC0 or CC BY and big enough. Voted the best, mostly modern.
- Wikimedia Commons, large format masters: 2,932 by Atget, Ansel Adams (only his National Park Service
  photos), W. H. Jackson and O'Sullivan. Chris loves this kind of photography.
- Wikimedia Commons, FSA/OWI: 2,980 big scans with a link to their Library of Congress page.
- Library of Congress, FSA/OWI: 171,512 negatives, 1935-44. Listed as "no known
  restrictions", which is allowed.
- Art Institute of Chicago: 4,224 public domain photographs, but only 470 from 1900 on.
- Cleveland Museum of Art: 1,012 CC0 photographs.
- The Met: 39,625 objects in the photographs department, only some public domain.
- Wikimedia Commons and Openverse for recent CC0 and CC BY photos. Unsplash photos on
  Commons are only CC0 if they were on Unsplash before 5 June 2017.
- Not used yet: Smithsonian Open Access (needs a free API key) and the National Gallery of
  Art in Washington. Both offer CC0 images.

## Rate limits when finding photos
Openverse allows 10 anonymous searches a day. Wikimedia limits shared cloud
addresses heavily. Obey `Retry-After`, save results, never repeat a search.

## Plans and ideas
They live in GitHub issues, not here. Use the `new-issue` skill to add one.

Check work with `npm run typecheck`, `npm test` and `npm run catalog:check`.
