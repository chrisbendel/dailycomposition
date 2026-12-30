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
      "The curb, the wall and the lamps all run to the same spot at the end of the tunnel. That's where your eye goes first, no matter what's light or dark.",
  },
  {
    photo: readers,
    choices: ["framing", "negative-space", "pattern", "light"],
    answer: "light",
    also: "diagonals",
    explanation:
      "There's a dark dress leaning over a pale one. You notice those two shapes before you get to the faces or the book.",
  },
  {
    photo: chapel,
    choices: ["leading-lines", "framing", "diagonals", "light"],
    answer: "framing",
    also: "layering",
    explanation:
      "The big arch goes all the way around the carved wall, and there's a small doorway inside it. It's like looking through one window into another.",
  },
  {
    photo: cathedral,
    choices: ["leading-lines", "framing", "pattern", "light"],
    answer: "light",
    explanation:
      "The whole building is one dark shape on a pale sky. You can't see any of the details, and you still know what it is.",
  },
];

export function LightAndDark() {
  return (
    <Lesson
      title="Light and dark"
      intro={
        <>
          <p>
            Squint at a photo and the details go away. What's left is a few big shapes, some light and some dark. This
            lesson is about noticing those first.
          </p>
          <p>
            Seneca Ray Stoddard took both of these in the Adirondacks, around 1888. They're small on purpose. Lean back
            from your screen a bit. Which one can you still make out?
          </p>
        </>
      }
      photos={[lake, forest]}
      reading={
        <>
          <p>
            In the first one, two dark slopes come in from the sides, with pale sky and water in between. Pretty easy to
            read. In the second one, the pale trunks blend into the sky, and the ground is little bits of branch and water
            all over.
          </p>
          <p>
            The second one is still a good photo. It's a flooded forest, so of course it's a mess. You just have to come
            closer to see what's going on.
          </p>
        </>
      }
      idea={
        <>
          <p>
            When the light and dark parts make a few big shapes, you can tell what you're looking at even if the photo is
            tiny or on the other side of the room. The details can come later.
          </p>
          <p>
            This is an old trick. In 1869, the photographer Henry Peach Robinson{" "}
            <Source href={SOURCES.robinson}>wrote</Source> that little lights and darks scattered everywhere are annoying
            to look at, and big ones are nice. The art teacher Arthur Wesley Dow had his students take a great picture
            and <Source href={SOURCES.dow}>paint only the dark parts</Source>, as flat shapes.
          </p>
          <p>
            You don't need much detail to recognize a place, either. In <Source href={SOURCES.torralba}>one study</Source>
            , people looked at black and white photos of only 32 by 32 pixels, and they still picked the right kind of
            place out of 12 in 73% of cases. We couldn't find a study on whether practicing this makes your own photos
            better, so try it and see.
          </p>
        </>
      }
      tryIt={
        <>
          <p>
            What are the biggest shapes in this photo of a river? Say it in a few words, then move the slider all the way
            to the right.
          </p>
          <Simplify photo={river}>
            <p>
              Here's what we see: the bank, the trees and their reflections all turn into one dark shape, with light sky
              above it and light water below. The boats are just a few thin lines. You might see it differently.
            </p>
          </Simplify>
          <p>
            Snow is already one big light shape, but every twig in front of it is a little dark one. Which dark shapes
            would you keep here? Pick them first, then move the slider.
          </p>
          <Simplify photo={stream}>
            <p>
              Here's what we see: the snow stays almost in one piece, with a dark band on top and the dark stream coming
              in from the left. Only the thickest tree trunks are left.
            </p>
          </Simplify>
        </>
      }
      practice={PRACTICE}
      yourPhotos={
        <p>
            Scroll through the photos on your phone while they're still tiny, or get out some prints and hold them at arm's
            length. Which ones can you still make out? Pick one that works and one that turns to mush, and squint at both.
            What's different?
        </p>
      }
      nextTimeOut={
        <>
          <p>
            Leave the camera in your bag for now. Find something in front of a plain wall or the sky, like a friend or a
            tree, and squint at it. Is it a lot darker or lighter than what's behind it? If not, walk around until it is.
          </p>
          <p>
            Now take one photo, just one. Before you look at it, say which shapes you think will stand out. Then see if you
            were right. If you shoot film, write it down and check when it's developed.
          </p>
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
