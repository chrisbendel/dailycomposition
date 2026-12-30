import { useEffect, useRef, useState, type ReactNode } from "react";
import type { LessonPhoto } from "../../shared/types.ts";
import { Compare } from "./Compare.tsx";
import styles from "./Lesson.module.css";
import { Practice, type PracticePhoto } from "./Practice.tsx";

type Props = {
  title: string;
  /** What the lesson is about, and a question about the two photos. */
  intro: ReactNode;
  /** Two photos of the same shape. */
  photos: [LessonPhoto, LessonPhoto];
  /** What we see in the two photos, now that you've picked one. */
  reading: ReactNode;
  idea: ReactNode;
  tryIt: ReactNode;
  practice: PracticePhoto[];
  /** Something to do right now, on the couch, with photos you already have. */
  yourPhotos: ReactNode;
  /** Something to take along for later. */
  nextTimeOut: ReactNode;
  /** One <li> per source. */
  sources: ReactNode;
};

/** The parts of every lesson, always in the same order. See issue #23 for why in this order. */
export function Lesson({ title, intro, photos, reading, idea, tryIt, practice, yourPhotos, nextTimeOut, sources }: Props) {
  const [picked, setPicked] = useState<LessonPhoto | null>(null);
  const changedRef = useRef<HTMLHeadingElement>(null);

  // The button you pressed is gone, so keyboards and screen readers go on from here.
  useEffect(() => {
    if (picked) changedRef.current?.focus({ preventScroll: true });
  }, [picked]);

  return (
    <main className={styles.lesson}>
      <h1>{title}</h1>
      {intro}
      <Compare photos={photos} picked={picked} onPick={setPicked} />

      {/* The idea comes after the choice, so you've looked for yourself first. */}
      {picked && (
        <>
          <h2 ref={changedRef} tabIndex={-1}>
            Now with only dark and light
          </h2>
          <p>You picked the {picked === photos[0] ? "first" : "second"}.</p>
          {reading}

          <h2>The idea</h2>
          {idea}

          <h2>Try it</h2>
          {tryIt}

          <h2>Practice</h2>
          <p>What's doing the most work in each photo? It isn't always the thing from this lesson.</p>
          <div className={styles.practice}>
            {practice.map((item) => (
              <Practice key={item.photo.id} {...item} />
            ))}
          </div>

          <h2>With your own photos</h2>
          {yourPhotos}

          <h2>Next time you're out</h2>
          {nextTimeOut}

          <h2>Sources</h2>
          <ul className={styles.sources}>{sources}</ul>
        </>
      )}
    </main>
  );
}

export function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}
