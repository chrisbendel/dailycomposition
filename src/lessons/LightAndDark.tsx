import { useEffect, useRef, useState, type ReactNode } from "react";
import cathedral from "../../catalog/lesson-photos/lesson-007.json";
import chapel from "../../catalog/lesson-photos/lesson-006.json";
import field from "../../catalog/lesson-photos/lesson-002.json";
import river from "../../catalog/lesson-photos/lesson-003.json";
import readers from "../../catalog/lesson-photos/lesson-005.json";
import stream from "../../catalog/lesson-photos/lesson-001.json";
import tunnel from "../../catalog/lesson-photos/lesson-004.json";
import type { LessonPhoto } from "../../shared/types.ts";
import { Compare } from "./Compare.tsx";
import styles from "./LightAndDark.module.css";
import { Practice, type PracticePhoto } from "./Practice.tsx";
import { Simplify } from "./Simplify.tsx";

const SOURCES = {
  robinson: "https://archive.org/details/pictorialeffecti00robi",
  dow: "https://www.gutenberg.org/ebooks/45410",
  torralba: "https://doi.org/10.1017/S0952523808080930",
  post: "https://clevelandart.org/art/1993.28",
};

const PRACTICE: PracticePhoto[] = [
  {
    photo: tunnel,
    choices: ["leading-lines", "framing", "negative-space", "light"],
    answer: "leading-lines",
    also: "diagonals",
    explanation:
      "The curb, the wall and the lamps all run to the same spot at the end of the tunnel. Your eye goes there first, whatever is light or dark.",
  },
  {
    photo: readers,
    choices: ["framing", "negative-space", "pattern", "light"],
    answer: "light",
    also: "diagonals",
    explanation:
      "A dark dress leans over a pale one. You can see those two shapes before you see the faces or the book.",
  },
  {
    photo: chapel,
    choices: ["leading-lines", "framing", "diagonals", "light"],
    answer: "framing",
    also: "layering",
    explanation:
      "The big arch closes around the carved wall, and the small doorway sits inside it. You look through one frame at the next.",
  },
  {
    photo: cathedral,
    choices: ["leading-lines", "framing", "pattern", "light"],
    answer: "light",
    explanation: "The whole building is one dark shape on a pale sky. Its details are gone, and you still know what it is.",
  },
];

/** The first lesson: compare, read why, try it, practice, go outside. See issue #23 for why in this order. */
export function LightAndDark() {
  const [picked, setPicked] = useState<LessonPhoto | null>(null);
  const changedRef = useRef<HTMLHeadingElement>(null);

  // The button you pressed is gone, so keyboards and screen readers go on from here.
  useEffect(() => {
    if (picked) changedRef.current?.focus({ preventScroll: true });
  }, [picked]);

  return (
    <main className={styles.lesson}>
      <h1>Light and dark</h1>
      <p>
        Under every photo of a tree or a face is a simpler picture: a few big shapes of light and dark. This lesson
        is about seeing that one first.
      </p>
      <p>
        Here are two winter fields from around 1900, small on purpose. Lean back from your screen. Which one can you
        still make out?
      </p>
      <Compare photos={[stream, field]} picked={picked} onPick={setPicked} />

      {/* The idea comes after the choice, so you've looked for yourself first. */}
      {picked && (
        <>
          <h2 ref={changedRef} tabIndex={-1}>
            Now with three tones
          </h2>
          <p>
            You picked the {picked === stream ? "first" : "second"}. Below each photo is the same one with only dark,
            middle and light left. In the first, most of the snow stays one pale shape, with dark above it and the
            dark stream cutting in from the left. In the second, light and dark break into smaller pieces.
          </p>
          <p>
            That doesn't make the second one a mistake. The museum that owns it{" "}
            <Source href={SOURCES.post}>points to the fences</Source>, which lead your eye to the mountains. We'd say
            lines hold it together, more than light and dark.
          </p>

          <h2>A few big shapes</h2>
          <p>
            When light and dark form a few big shapes, a photo is easy to take in, even when it's tiny or far away. The
            details can wait.
          </p>
          <p>
            Artists have worked this way for a long time. In 1869, the photographer Henry Peach Robinson{" "}
            <Source href={SOURCES.robinson}>wrote</Source> that scattered lights and darks irritate the eye, and that
            broad ones please it. Arthur Wesley Dow, who taught art in New York, used the Japanese word <i>notan</i>:
            dark, light. He had students take a great picture and{" "}
            <Source href={SOURCES.dow}>paint only its darks</Source>, in flat shapes.
          </p>
          <p>
            Does it work? We know that little detail is enough to recognize a place. In{" "}
            <Source href={SOURCES.torralba}>one study</Source>, people saw black and white photos made of only 32 by 32
            pixels. Out of 12 kinds of places, like a street or a kitchen, they picked the right one 73% of the time.
            But we found no study that tests whether this exercise makes your own photos better. That part is
            experience, not proof.
          </p>

          <h2>Try it</h2>
          <p>
            Look at this river, and name its biggest shapes in a few words. Then move the slider all the way to the
            right.
          </p>
          <Simplify photo={river}>
            <p>
              Our reading: the bank, the trees and their reflections grow together into one dark shape, with light sky
              above it and light water below. The boats are almost gone. Your reading can be different.
            </p>
          </Simplify>

          <h2>Practice</h2>
          <p>
            In some of these four photos, light and dark does the most work. In others, something else does. What holds
            each one together?
          </p>
          <div className={styles.practice}>
            {PRACTICE.map((item) => (
              <Practice key={item.photo.id} {...item} />
            ))}
          </div>

          <h2>Go outside</h2>
          <p>
            When you see someone in front of a plain wall or the sky, take a photo where they're much darker or much
            lighter than what's behind them. Then move until they're about as light as the background, and take it
            again.
          </p>
          <p>Look at both as small as your phone can show them. Which one can you still make out?</p>

          <h2>Sources</h2>
          <ul className={styles.sources}>
            <li>
              <Source href={SOURCES.robinson}>Pictorial Effect in Photography</Source>, Henry Peach Robinson, 1869,
              chapter 28. A photographer's opinion.
            </li>
            <li>
              <Source href={SOURCES.dow}>Composition</Source>, Arthur Wesley Dow, 1914 edition, the chapters on notan. A
              teacher's method.
            </li>
            <li>
              <Source href={SOURCES.torralba}>How many pixels make an image?</Source>, Antonio Torralba, 2009. A study.
              In the part we use, 14 people saw the photos in black and white.
            </li>
            <li>
              <Source href={SOURCES.post}>Untitled (Winter Landscape)</Source>, Cleveland Museum of Art. The museum's
              text about the photo.
            </li>
          </ul>
        </>
      )}
    </main>
  );
}

function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}
