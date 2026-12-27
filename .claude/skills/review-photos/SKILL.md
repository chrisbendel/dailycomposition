---
name: review-photos
description: Reviews draft photos for Daily Composition with agents that play them blind, then approves or holds them, so Chris can still play every photo unspoiled. Use when Chris asks to review, check or approve photos or drafts, after new drafts were added, or when photos were flagged.
---

# Review photos

Chris uses this site to learn, so Chris must not find out the answers. In replies, commit
messages, issues and pull requests, never say which element a photo is about. Use photo IDs
and counts.

## 1. Check the facts

```bash
npm run catalog:check
```

- **Same photo:** reject the newer one.
- **Look a bit alike:** open both images and compare. The same scene from another angle is fine.
  The same picture, cropped or edited, is not: reject the newer one.
- **License:** confirm it on the photo's own source page. If that page doesn't settle it, look for
  proof (an archived page, the museum's record) and save the link in `licenseProof`.
  Still unclear? Put a short question in `reviewNote` and leave it a draft. Those show up for
  Chris on `/review` under "Questions for you".

Unsplash photos are only CC0 if they were on Unsplash before 5 June 2017.

## 2. Play them blind

```bash
npm run catalog:blind
```

Start 3 new agents (`general-purpose`, not a fork: a fork already knows the answers). Give each
the same prompt, with the absolute path of `catalog/cache/blind`:

> Open `<folder>/questions.txt`. For each photo listed there, open `<folder>/<id>.jpg` and decide
> which of its 4 choices does the most work in the composition: without it, the photo would fall
> apart. Judge only what you see. Read nothing outside this folder, and don't search the web.
> Reply with one line per photo: `<id> | choice | runner-up or none | clear or unclear | reason in
> under 12 words`. "Unclear" means a sensible person could defend another choice just as well.

## 3. Decide

| Result | What to do |
|---|---|
| All 3 pick the label, at most 1 says unclear | Approve |
| All 3 pick the same other element | The label is probably wrong. Relabel, rewrite the text, test again once |
| Anything else | Reject if it's weak. If a better `otherElements` list explains it, fix that and test again once |

Test again with new agents. Never change a label just to get a photo through.

Before approving, look at the photo and read its text yourself. The explanation describes only what
is visible, in two sentences. The alt text, title and file name don't hint at the answer.

```bash
npm run catalog:decide -- approved photo-006 photo-007
npm run catalog:check
```

Agents agreeing doesn't prove a label is right. Once a photo has votes, those count for more.

## Flagged photos

`npm run catalog:flagged` lists live photos that people flagged, or where most people picked something
else. Play those blind like in step 2, with `npm run catalog:blind -- photo-006`. People's answers count
for more than the agents', so when in doubt, reject.

- **Reject:** `npm run catalog:decide -- rejected photo-006`.
- **Keep:** set `"checkedOn"` in the photo's file to today, like `"2027-01-05"`. Older flags then
  no longer count.

Either way it needs a pull request, and changes the site when Chris merges it.

## 4. Report

How many were approved, rejected and held, and any questions for Chris. No answers.
Also say how many agents ran, on which model, and how many tokens they used.
