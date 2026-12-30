import crowd from "../../catalog/lesson-photos/lesson-017.json";
import pot from "../../catalog/lesson-photos/lesson-018.json";
import horses from "../../catalog/lesson-photos/lesson-019.json";
import dance from "../../catalog/lesson-photos/lesson-020.json";
import market from "../../catalog/lesson-photos/lesson-021.json";
import handrail from "../../catalog/lesson-photos/lesson-022.json";
import beach from "../../catalog/lesson-photos/lesson-023.json";
import { Crop } from "./Crop.tsx";
import { Lesson, Source } from "./Lesson.tsx";
import type { PracticePhoto } from "./Practice.tsx";

const SOURCES = {
  poore: "https://www.gutenberg.org/ebooks/26638",
  abeln: "https://doi.org/10.3389/fnhum.2015.00704",
  kent: "https://fstoppers.com/education/composition-habit-fixes-cluttered-street-photos-904776",
};

const PRACTICE: PracticePhoto[] = [
  {
    photo: handrail,
    choices: ["symmetry", "framing", "diagonals", "layering"],
    answer: "diagonals",
    also: "light",
    explanation:
      "A bright handrail cuts across the photo from top to bottom at a slant. The dark coats around it stay in the background, so your eye slides down with it.",
  },
  {
    photo: dance,
    choices: ["leading-lines", "pattern", "negative-space", "symmetry"],
    answer: "pattern",
    also: "fill-the-frame",
    explanation: "Hat, head, hat, head: the same round shape comes back all over the photo. That makes a crowd feel like one thing.",
  },
  {
    photo: market,
    choices: ["light", "pattern", "symmetry", "fill-the-frame"],
    answer: "light",
    also: "layering",
    explanation:
      "The man and his hand truck are almost black, and the city behind them is pale. You see his outline first, with all those crates and buildings around him.",
  },
  {
    photo: beach,
    choices: ["framing", "layering", "leading-lines", "diagonals"],
    answer: "layering",
    also: "pattern",
    explanation:
      "Sunshades, beach, sea and sky lie behind each other like four strips. Hundreds of people fit into one of them, so the photo stays calm.",
  },
];

export function BusyScene() {
  return (
    <Lesson
      title="A busy scene"
      intro={
        <>
          <p>
            At a market or on a street corner, everything happens at once. This lesson is about finding one photo in
            there, and leaving out the rest.
          </p>
          <p>
            Howard Liberman took these two photos at the same auction in Washington, D.C., in June 1942. In which one do
            you know sooner where to look?
          </p>
        </>
      }
      photos={[crowd, pot]}
      reading={
        <>
          <p>
            In the first, there's a face, a hat or a lamp in every corner, and in dark and light the crowd runs together.
            In the second, an arm stands out against the dark and points at the pot. Almost everyone else stands around
            it.
          </p>
          <p>
            That doesn't make the first one a mistake. It feels like being in the crowd, with people in your way. The
            second one tells you what the crowd came for.
          </p>
        </>
      }
      idea={
        <>
          <p>
            You can't put order into a busy place, but you can choose how much of it you show. Pick one thing, and ask of
            everything else if it helps. If it doesn't, move the edge of the photo until it's gone.
          </p>
          <p>
            Artists have long practiced this. In 1903, the painter Henry Rankin Poore{" "}
            <Source href={SOURCES.poore}>recommended</Source> looking at a view through a small cardboard frame. He showed
            one wide photo with three complete pictures in it. The photographer Max Kent{" "}
            <Source href={SOURCES.kent}>looks for</Source> small moments and details, instead of fitting a whole street
            into one photo.
          </p>
          <p>
            There's no right answer to find. In <Source href={SOURCES.abeln}>experiments</Source>, people moved a frame
            over everyday photos, like you will in a moment. Photography students tried more different spots than others,
            but people didn't generally like their choices better. We found no study that tests whether this exercise
            makes your own photos better. That part is experience, not proof.
          </p>
        </>
      }
      tryIt={
        <>
          <p>
            Russell Lee took this photo at a horse auction in Texas in 1939. Find another photo inside it: move the frame,
            and make it larger or smaller. What do you leave out?
          </p>
          <Crop
            photo={horses}
            ours={[
              {
                frame: { left: 0, top: 0.12, size: 0.38 },
                alt: "A man with a pipe stands on a roof against the sky, next to a row of sitting men.",
                reading: "One man stands and everyone else sits. With the sky around him, he's easy to find.",
              },
              {
                frame: { left: 0.53, top: 0.51, size: 0.38 },
                alt: "A man leads two white horses past a dark crowd.",
                reading: "Two white horses in front of a dark crowd. Now the people are only the background.",
              },
              {
                frame: { left: 0.13, top: 0.42, size: 0.36 },
                alt: "Rows of people in hats, most of them looking to the right.",
                reading: "Only hats and faces, almost all turned the same way. You don't see the horses, so you wonder what they're looking at.",
              },
            ]}
          />
        </>
      }
      practice={PRACTICE}
      goOutside={
        <>
          <p>
            Go somewhere busy, like a market, a station or a busy park. Take one photo of everything. Then
            stay where you are, and find three smaller photos inside that view.
          </p>
          <p>
            Before you press the button, look once around the edges. Is there anything you could still leave out?
          </p>
        </>
      }
      sources={
        <>
          <li>
            <Source href={SOURCES.poore}>Pictorial Composition and the Critical Judgment of Pictures</Source>, Henry
            Rankin Poore, 1903, chapter 4. A painter's method.
          </li>
          <li>
            <Source href={SOURCES.kent}>The Composition Habit That Fixes Cluttered Street Photos</Source>, Alex Cooke,
            about a video by the photographer Max Kent. Opinion and experience.
          </li>
          <li>
            <Source href={SOURCES.abeln}>Preference for Well-Balanced Saliency in Details Cropped from Photographs</Source>
            , Jonas Abeln and others, 2016. A study that looks again at earlier experiments by Chris McManus and others,
            2011. We read those only as described here.
          </li>
        </>
      }
    />
  );
}
