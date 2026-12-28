import cathedral from "../../catalog/lesson-photos/lesson-007.json";
import chapel from "../../catalog/lesson-photos/lesson-006.json";
import forest from "../../catalog/lesson-photos/lesson-009.json";
import lake from "../../catalog/lesson-photos/lesson-008.json";
import river from "../../catalog/lesson-photos/lesson-003.json";
import readers from "../../catalog/lesson-photos/lesson-005.json";
import stream from "../../catalog/lesson-photos/lesson-001.json";
import tunnel from "../../catalog/lesson-photos/lesson-004.json";
import { Lesson, Source } from "./Lesson.tsx";
import type { PracticePhoto } from "./Practice.tsx";
import { Simplify } from "./Simplify.tsx";

const SOURCES = {
  robinson: "https://archive.org/details/pictorialeffecti00robi",
  dow: "https://www.gutenberg.org/ebooks/45410",
  torralba: "https://doi.org/10.1017/S0952523808080930",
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

export function LightAndDark() {
  return (
    <Lesson
      title="Light and dark"
      intro={
        <>
          <p>
            Under every photo of a tree or a face is a simpler picture: a few big shapes of light and dark. This lesson
            is about seeing that one first.
          </p>
          <p>
            Seneca Ray Stoddard took these two photos in the Adirondacks, around 1888. They're small on purpose. Lean
            back from your screen. Which one can you still make out?
          </p>
        </>
      }
      photos={[lake, forest]}
      reading={
        <>
          <p>
            In the first, two dark slopes close in on one pale shape of sky and water. In the second, the pale trunks
            disappear into the sky, and the ground breaks up into scraps of branch and water.
          </p>
          <p>
            That doesn't make the second one a mistake. It's a drowned forest, and we'd say the tangle is what it's
            about. You just need to come closer to see it.
          </p>
        </>
      }
      idea={
        <>
          <p>
            When light and dark form a few big shapes, a photo is easy to take in, even when it's tiny or far away. The
            details can wait.
          </p>
          <p>
            Artists have long worked this way. In 1869, the photographer Henry Peach Robinson{" "}
            <Source href={SOURCES.robinson}>wrote</Source> that scattered lights and darks irritate the eye, and that
            broad ones please it. The art teacher Arthur Wesley Dow had students take a great picture and{" "}
            <Source href={SOURCES.dow}>paint only its darks</Source>, in flat shapes.
          </p>
          <p>
            Little detail is enough to recognize a place. In <Source href={SOURCES.torralba}>one study</Source>, people
            saw black and white photos of only 32 by 32 pixels, and picked the right kind of place out of 12 in 73% of
            cases. We found no study that tests whether this exercise makes your own photos better. That part is
            experience, not proof.
          </p>
        </>
      }
      tryIt={
        <>
          <p>Name the biggest shapes in this river in a few words. Then move the slider all the way to the right.</p>
          <Simplify photo={river}>
            <p>
              Our reading: the bank, the trees and their reflections grow together into one dark shape, with light sky
              above it and light water below. The boats are only a few thin strokes. Your reading can be different.
            </p>
          </Simplify>
          <p>
            Snow is one big light shape already, but every twig in front of it is a small dark one. Which dark shapes
            would you keep here? Decide first, then move the slider.
          </p>
          <Simplify photo={stream}>
            <p>
              Our reading: the snow stays almost whole, with a dark band above it and the dark stream cutting in from
              the left. Of the trees, only the thickest trunks are left.
            </p>
          </Simplify>
        </>
      }
      practice={PRACTICE}
      goOutside={
        <>
          <p>
            When you see someone in front of a plain wall or the sky, take a photo where they're much darker or much
            lighter than what's behind them. Then move until they're about as light as the background, and take it
            again.
          </p>
          <p>Look at both as small as your phone can show them. Which one can you still make out?</p>
        </>
      }
      sources={
        <>
          <li>
            <Source href={SOURCES.robinson}>Pictorial Effect in Photography</Source>, Henry Peach Robinson, 1869,
            chapter 28. A photographer's opinion.
          </li>
          <li>
            <Source href={SOURCES.dow}>Composition</Source>, Arthur Wesley Dow, 1914 edition, the chapters on notan
            (Japanese for dark and light). A teacher's method.
          </li>
          <li>
            <Source href={SOURCES.torralba}>How many pixels make an image?</Source>, Antonio Torralba, 2009. A study. In
            the part we use, 14 people saw the photos in black and white.
          </li>
        </>
      }
    />
  );
}
