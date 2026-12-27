---
name: whats-next
description: Shows where Daily Composition stands and helps Chris pick the next task from open issues, unfinished work and possible cleanups. Use when Chris asks "what's next", "where are we", "pick the next task", or doesn't know what to work on.
---

# What's next

Chris should be able to choose in under a minute. Look first, then offer a few real options.
Change nothing until Chris picks.

## 1. Look

Run these together:

```bash
git fetch -q; git status -sb; git log --oneline -5; git branch -vv
gh pr list --json number,title,isDraft,reviewDecision,statusCheckRollup
gh issue list --limit 100 --json number,title,labels,body,updatedAt
npm run catalog:check
npm run catalog:flagged
npm run typecheck
npm test
```

`catalog:flagged` lists live photos that people think are unclear. If there are any, offer to review
them (the `review-photos` skill). `catalog:check` prints how many photos are approved. One is used per day, so that number is
also how many days the site could run without repeating a photo.

## 2. Sort

Work out what blocks what from the issue text ("depends on", "needs", "not part of the first
version"). Then rank:

1. Broken: failing checks, bugs.
2. Started but not finished: uncommitted work, open pull requests.
3. Whatever blocks the most other issues.
4. Small wins: under an hour, visible in the browser.
5. Everything else. Leave out issues marked as "later" unless what they wait for is done.

Also look for one thing to simplify or make sturdier. Read the code before suggesting it, and
name the file. If nothing is worth it, say so. Don't invent work.

## 3. Report

Keep it to one screen:

- **Where we are:** 2-3 lines. What works, whether checks pass, days of approved photos.
- **Unfinished:** open pull requests or uncommitted work. Skip if there is none.
- **In the way:** the one thing blocking the most, and who has to do it. Only Chris can
  approve photos, merge or deploy.

## 4. Ask

Use AskUserQuestion with one question and 2-4 options, the recommended one first. Mix the kinds:
something that moves the site forward, something small, something to simplify. Each option says:

- what will be different when it's done
- the issue number, if there is one
- who does the work, Chris or Claude

Estimate time only for Chris's part, and only when there is something to base it on.

## 5. Start

- Restate the issue's "Done when" in one line, then begin on a new branch.
- No issue for the pick? Use the `new-issue` skill first, unless it's tiny.
- If the pick is a "Decide" issue, give the recommendation and what it would change, and let
  Chris decide. Don't build it yet.
- If the pick is Chris's to do, give the exact page or command and stop.
