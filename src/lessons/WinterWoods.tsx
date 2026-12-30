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
      "It's the same upright trunk again and again, all the way across. There isn't one tree you're supposed to look at.",
  },
  {
    photo: rangers,
    choices: ["symmetry", "framing", "negative-space", "leading-lines"],
    answer: "negative-space",
    also: "light",
    explanation:
      "More than half of this photo is empty snow. There's nothing else to look at, so two tiny people are enough.",
  },
  {
    photo: railroad,
    choices: ["leading-lines", "fill-the-frame", "negative-space", "pattern"],
    answer: "leading-lines",
    also: "symmetry",
    explanation:
      "The rails start wide at your feet and meet way in the back. There's a ton of detail in this forest, and they take you straight through it.",
  },
  {
    photo: pond,
    choices: ["leading-lines", "symmetry", "rule-of-thirds", "fill-the-frame"],
    answer: "symmetry",
    also: "pattern",
    explanation:
      "The pond shows you the same trees again, upside down. The dark bank is like the fold in the middle.",
  },
];

export function WinterWoods() {
  return (
    <Lesson
      title="Winter woods"
      intro={
        <>
          <p>
            It's hard to take a good photo in the woods, because everything is in front of something else. Snow helps. It
            covers up the mess and gives you a clean background.
          </p>
          <p>
            Marion Post Wolcott took both of these in Vermont, around April 1940. A farmer's son is out gathering maple
            sap. In which one do you spot him faster?
          </p>
        </>
      }
      photos={[apart, merged]}
      reading={
        <>
          <p>
            In the first one, there's snow between his face and the tree, so you can follow his outline from his cap down
            to his knees. In the second one, his head and arms are right up against the dark bark, and he kind of becomes
            part of the tree.
          </p>
          <p>
            We like the second one too. He's taking a big step, so there's more going on, and there's someone else behind
            the tree. It just takes a moment longer to see all that.
          </p>
        </>
      }
      idea={
        <>
          <p>
            Try looking at the gaps instead of the trees. Something dark is easy to see when there's light all around it.
            When two dark things touch, they turn into one blob.
          </p>
          <p>
            The art teacher Arthur Wesley Dow <Source href={SOURCES.dow}>looked at landscapes</Source> this way. To him,
            the lines cut the picture into spaces, and the art was in placing those spaces well. And the photographer
            Henry Peach Robinson was already <Source href={SOURCES.robinson}>warning people</Source> in 1869 that branches
            turn into a confusing mess in photos. He said to wait for the right time of day.
          </p>
          <p>
            Or just move over a little. <Source href={SOURCES.cooke}>This article</Source> has a photo of the woods with a
            post right next to some branches, and a small step to the right would have left a clean gap. Fog is great too.
            It makes the trees in the back paler, so the close ones stand out.
          </p>
          <p>
            Your eyes work a bit like this as well. Things you'd recognize easily on their own{" "}
            <Source href={SOURCES.whitney}>look jumbled</Source> at the edge of your view when there's other stuff close
            by. We couldn't find a study that tried this with photos of the woods, though.
          </p>
        </>
      }
      tryIt={
        <>
          <p>
            Which of these trunks have snow on both sides? And where's the widest gap? Have a look first, then move the
            slider all the way to the right.
          </p>
          <Simplify photo={trunks}>
            <p>
              Here's what we see: four trunks in the middle stand on their own, like a little group of people, and the
              widest gaps are on both sides of them. Higher up, the branches fill the gaps and it gets messy again. You
              might see it differently.
            </p>
          </Simplify>
        </>
      }
      practice={PRACTICE}
      yourPhotos={
        <p>
            Find an old photo of yours with trees or a lot of people in it, and look only at the gaps. Is anything touching
            that shouldn't be? Think about which way you could have stepped to fix it.
        </p>
      }
      nextTimeOut={
        <>
          <p>
            Any woods will do, even a few trees in a park. Pick one trunk and walk around it slowly, without a camera.
            Watch how the gaps next to it open and close. Stop where there's clean snow or sky on both sides.
          </p>
          <p>
            That's your spot, so take one photo from there. Later, make it as small as you can. Does the trunk still stand
            on its own?
          </p>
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
