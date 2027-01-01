---
name: write-lesson
description: Steps and rules for a Daily Composition lesson. Use before writing a new lesson, or changing the text, photos or order of an existing one.
---

# Write a lesson

A hook (`scripts/writing-hook.ts`) also shows this the first time a conversation touches `src/lessons/`.

## Before writing

1. Read `WRITING.md`, mostly the examples and what Chris likes and doesn't like.
2. Read every lesson in `src/lessons/lessons.ts`. If the idea overlaps with one, add to that lesson instead.
3. Read the lesson's issue. All of them are listed in #46.
4. Open and read every source before citing it. Start from *Framed Ink*, then textbooks. Never copy its text or art.
5. Find the photos. They go in `catalog/lesson-photos/`, never in the daily queue, with the same license rules as
   the photo of the day. Two photos to compare have the same shape, so neither one looks more important.

## Writing

One idea per lesson, 1-3 short paragraphs per part. `Lesson.tsx` keeps the order and the headings the same:

1. **Compare.** Two photos, before any explanation.
2. **Read why.** Say what is evidence and what is opinion.
3. **Try it.** People try it themselves before they see our reading. Ours is one of several.
4. **Practice**, mixed with other elements.
5. **With your own photos.** Most people read this on the couch at night. So this is something to do right now, with
   photos they already have.
6. **Next time you're out.** For later, and always slow: look first without a camera, decide, then take one photo.
   Never "take a few and compare". It also has to work with film, where you can't check the result right away.

A new lesson is one file and a line in `lessons.ts`. Its `task` is part 6 in one or two short sentences, for the
"Outside" page.

## Before the pull request

1. Read the text out loud, next to `WRITING.md`. Rewrite what you wouldn't say to a friend.
2. Reread the other lessons. Link to one that explains something already, let older ones point to this one where it
   helps, and check the order in `lessons.ts`.
3. Let agents play the practice photos blind, like in the `review-photos` skill.
4. Run `npm run typecheck`, `npm test` and `npm run catalog:check`.
5. In the pull request, say which older lessons changed, or that none needed to.
