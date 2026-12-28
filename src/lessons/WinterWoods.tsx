import apart from "../../catalog/lesson-photos/lesson-010.json";
import merged from "../../catalog/lesson-photos/lesson-011.json";
import trunks from "../../catalog/lesson-photos/lesson-012.json";
import rangers from "../../catalog/lesson-photos/lesson-013.json";
import pines from "../../catalog/lesson-photos/lesson-014.json";
import railroad from "../../catalog/lesson-photos/lesson-015.json";
import pond from "../../catalog/lesson-photos/lesson-016.json";
import { Lesson, Source } from "./Lesson.tsx";
import type { PracticePhoto } from "./Practice.tsx";
import { Simplify } from "./Simplify.tsx";

const SOURCES = {
  dow: "https://www.gutenberg.org/ebooks/45410",
  robinson: "https://archive.org/details/pictorialeffecti00robi",
  cooke: "https://fstoppers.com/education/why-foggy-morning-worth-getting-out-bed-even-messy-wood-905552",
  whitney: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3070834/",
};

const PRACTICE: PracticePhoto[] = [
  {
    photo: pines,
    choices: ["framing", "pattern", "symmetry", "diagonals"],
    answer: "pattern",
    also: "layering",
    explanation:
      "The same upright trunk comes back again and again, all the way across. No single tree is the subject.",
  },
  {
    photo: rangers,
    choices: ["symmetry", "framing", "negative-space", "leading-lines"],
    answer: "negative-space",
    also: "light",
    explanation:
      "More than half of the photo is empty snow. With nothing else in it, two small people are enough to hold your eye.",
  },
  {
    photo: railroad,
    choices: ["leading-lines", "fill-the-frame", "negative-space", "pattern"],
    answer: "leading-lines",
    also: "symmetry",
    explanation:
      "The rails start wide at your feet and meet far away. They pull you straight through a forest full of detail.",
  },
  {
    photo: pond,
    choices: ["leading-lines", "symmetry", "rule-of-thirds", "fill-the-frame"],
    answer: "symmetry",
    also: "pattern",
    explanation:
      "The pond repeats the trees upside down. The dark bank is the fold between the two halves.",
  },
];

export function WinterWoods() {
  return (
    <Lesson
      title="Winter woods"
      intro={
        <>
          <p>
            In the woods, everything overlaps: branches, trunks and the people in between. Snow can give you a clean
            background. This lesson is about using it.
          </p>
          <p>
            Marion Post Wolcott took these two photos in Vermont, around April 1940, while a farmer's son gathered maple
            sap. In which one can you see the boy faster?
          </p>
        </>
      }
      photos={[apart, merged]}
      reading={
        <>
          <p>
            In the first, there's snow between his face and the tree, so you can follow his outline from his cap to his
            knees. In the second, his head and arms meet the dark bark, and he and the tree become one shape.
          </p>
          <p>
            That doesn't make the second one a mistake. His long step has more energy, and there's a second person
            behind the tree. It just takes longer to read.
          </p>
        </>
      }
      idea={
        <>
          <p>
            Look at the gaps, not only at the trees. A dark shape is easy to read when there's something light all around
            it. When two dark shapes touch, they turn into one.
          </p>
          <p>
            Artists have long worked this way. The art teacher Arthur Wesley Dow{" "}
            <Source href={SOURCES.dow}>saw a landscape</Source> as lines that cut a picture into spaces, and said the art
            is in placing those spaces well. In 1869, the photographer Henry Peach Robinson{" "}
            <Source href={SOURCES.robinson}>warned</Source> that in photos of trees, the branches seem to mingle into
            confusion. His advice was to pick the right time of day.
          </p>
          <p>
            You can also move. <Source href={SOURCES.cooke}>One article</Source> about photos of the woods points to a
            post right beside some branches: moving slightly to the right would have left a cleaner gap. Fog helps too. It
            makes far trees paler, so near ones stand out.
          </p>
          <p>
            Research on eyesight fits with this. At the edge of your view, things you'd easily recognize alone{" "}
            <Source href={SOURCES.whitney}>look jumbled</Source> when others are close by. We found no study that tests
            this with photos of the woods. That part is experience, not proof.
          </p>
        </>
      }
      tryIt={
        <>
          <p>
            Which trunks here stand free, with snow on both sides? And where is the widest gap? Decide first, then move
            the slider all the way to the right.
          </p>
          <Simplify photo={trunks}>
            <p>
              Our reading: four trunks in the middle stand free, like a small group of people. The widest gaps are on
              both sides of that group. Higher up, branches close the gaps, and it becomes a tangle. Your reading can be
              different.
            </p>
          </Simplify>
        </>
      }
      practice={PRACTICE}
      goOutside={
        <>
          <p>
            Any woods will do, even a few trees in a park. Pick one trunk, or bring a friend, and take a photo. Then step
            to the left or right until there's clean snow or sky on both sides, and take it again.
          </p>
          <p>Look at both as small as your phone can show them. Which one can you still make out?</p>
        </>
      }
      sources={
        <>
          <li>
            <Source href={SOURCES.dow}>Composition</Source>, Arthur Wesley Dow, 1914 edition, chapter 6. A teacher's
            method.
          </li>
          <li>
            <Source href={SOURCES.robinson}>Pictorial Effect in Photography</Source>, Henry Peach Robinson, 1869,
            chapter 28. A photographer's opinion.
          </li>
          <li>
            <Source href={SOURCES.cooke}>Why a Foggy Morning Is Worth Getting Out of Bed For</Source>, Alex Cooke, about
            a video by the photographer Nigel Danson. Opinion and experience.
          </li>
          <li>
            <Source href={SOURCES.whitney}>Visual Crowding</Source>, David Whitney and Dennis Levi, 2011. A review of many
            studies.
          </li>
        </>
      }
    />
  );
}
