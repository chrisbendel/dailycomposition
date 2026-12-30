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
      "A bright handrail cuts across the photo at a slant, and almost everyone around it is in a dark coat. So your eye just slides down the rail.",
  },
  {
    photo: dance,
    choices: ["leading-lines", "pattern", "negative-space", "symmetry"],
    answer: "pattern",
    also: "fill-the-frame",
    explanation:
      "Hat, head, hat, head. It's the same round shape all over the photo, and it makes the whole crowd feel like one thing.",
  },
  {
    photo: market,
    choices: ["light", "pattern", "symmetry", "fill-the-frame"],
    answer: "light",
    also: "layering",
    explanation:
      "He and his hand truck are almost black, and the city behind him is pale. There are crates and buildings everywhere, and you still see him first.",
  },
  {
    photo: beach,
    choices: ["framing", "layering", "leading-lines", "diagonals"],
    answer: "layering",
    also: "pattern",
    explanation:
      "Sunshades, then the beach, then the sea, then the sky, one behind the other. There are hundreds of people in there, but they all fit in one strip, so it still feels calm.",
  },
];

export function BusyScene() {
  return (
    <Lesson
      title="A busy scene"
      intro={
        <>
          <p>
            There's so much going on at a market or on a busy street corner that it's hard to know what to take a photo
            of. This lesson is about picking one thing and leaving out the rest.
          </p>
          <p>
            Howard Liberman took both of these at the same auction in Washington, D.C., in June 1942. In which one do you
            know where to look sooner?
          </p>
        </>
      }
      photos={[crowd, pot]}
      reading={
        <>
          <p>
            In the first one, there's a face, a hat or a lamp everywhere you look, and in dark and light the crowd turns
            into one big blob. In the second one, you can see an arm pointing at a pot, and almost everyone is standing
            around it.
          </p>
          <p>
            The first one does feel like being there, with people's heads in your way. The second one shows you what they
            all came for.
          </p>
        </>
      }
      idea={
        <>
          <p>
            You can't tidy up a busy street. You can just show less of it. Pick one thing you like, then look at
            everything around it. If something doesn't help, move the edge of the photo until it's gone.
          </p>
          <p>
            Back in 1903, the painter Henry Rankin Poore <Source href={SOURCES.poore}>told people</Source> to look at a
            view through a little cardboard frame. He showed them one wide photo with three whole pictures in it. The
            photographer Max Kent <Source href={SOURCES.kent}>does something similar</Source> on the street: he looks for
            small moments and details, and doesn't try to get everything into one photo.
          </p>
          <p>
            There isn't one right answer here. In <Source href={SOURCES.abeln}>a few experiments</Source>, people moved a
            frame around on everyday photos, just like you're about to. Photography students tried more different spots
            than other people did, but on the whole, their versions weren't liked any better. We couldn't find a study on
            whether practicing this makes your own photos better.
          </p>
        </>
      }
      tryIt={
        <>
          <p>
            Russell Lee took this at a horse auction in Texas in 1939. There are lots of smaller photos hiding in it. Move
            the frame around, make it bigger or smaller, and find one you like.
          </p>
          <Crop
            photo={horses}
            ours={[
              {
                frame: { left: 0, top: 0.12, size: 0.38 },
                alt: "A man with a pipe stands on a roof against the sky, next to a row of sitting men.",
                reading: "Everyone's sitting except the guy with the pipe. He has the sky all to himself, so you see him right away.",
              },
              {
                frame: { left: 0.53, top: 0.51, size: 0.38 },
                alt: "A man leads two white horses past a dark crowd.",
                reading: "Two white horses in front of a dark crowd. You hardly notice the people anymore.",
              },
              {
                frame: { left: 0.13, top: 0.42, size: 0.36 },
                alt: "Rows of people in hats, most of them looking to the right.",
                reading: "Just hats and faces, almost all looking the same way. You can't see the horses, so you start to wonder what's over there.",
              },
            ]}
          />
        </>
      }
      practice={PRACTICE}
      yourPhotos={
        <p>
            Find the busiest photo you've ever taken. Crop it on your phone, or lay some strips of paper on a print, and see
            if there are three smaller photos in there. Which one would you go back for?
        </p>
      }
      nextTimeOut={
        <>
          <p>
            Cut a hole in a piece of cardboard, in the same shape as your photos. Take it somewhere busy, close one eye and
            look through it. Hold it close and you see a lot, hold it further away and you see less.
          </p>
          <p>
            Find three photos with it before you touch your camera. Check the edges of each one, too. Then pick the one you
            like best, and only take that one.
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
