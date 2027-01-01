import { ELEMENT_LABELS } from "../../shared/elements.ts";
import type { Reveal } from "../../shared/types.ts";
import { LESSONS } from "../lessons/lessons.ts";
import { followLink } from "../router.ts";
import { Credit } from "./Credit.tsx";
import { FlagLink } from "./FlagLink.tsx";
import styles from "./RevealPanel.module.css";

type Props = {
  reveal: Reveal;
  /** Which photo a flag is about. Without it there is no flag link, like on the review page. */
  photoId?: string;
};

/** The reveal: why it works, what to try, and then the small print. */
export function RevealPanel({ reveal, photoId }: Props) {
  const { alsoHere, credit, votes } = reveal;
  const lesson = LESSONS.find((item) => item.element === reveal.primaryElement);
  const agreed = votes?.counts.find((count) => count.element === reveal.primaryElement)?.votes ?? 0;

  return (
    <>
      <p>{reveal.explanation}</p>
      <p>Next time you're out: {reveal.fieldCue}</p>
      <div className={styles.quiet}>
        {lesson && (
          <p>
            There's a lesson about this:{" "}
            <a href={lesson.path} onClick={followLink}>
              {lesson.title}
            </a>
          </p>
        )}
        {alsoHere.length > 0 && (
          <p>You may also see: {alsoHere.map((element) => ELEMENT_LABELS[element].toLowerCase()).join(", ")}.</p>
        )}
        {votes && (
          <p>
            {agreed} of {votes.total} people picked {ELEMENT_LABELS[reveal.primaryElement].toLowerCase()}.
          </p>
        )}
        <p>
          Photo: <Credit credit={credit} />
        </p>
        {photoId && <FlagLink photoId={photoId} />}
      </div>
    </>
  );
}
