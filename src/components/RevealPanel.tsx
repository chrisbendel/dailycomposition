import { ELEMENT_LABELS } from "../../shared/elements.ts";
import type { Reveal } from "../../shared/types.ts";
import { Credit } from "./Credit.tsx";
import { FlagLink } from "./FlagLink.tsx";
import styles from "./RevealPanel.module.css";

type Props = {
  reveal: Reveal;
  /** Which photo a flag is about. Without it there is no flag link, like on the review page. */
  photoId?: string;
};

/** The reveal: why it works, what else is there, what to try, how others voted, and who made the photo. */
export function RevealPanel({ reveal, photoId }: Props) {
  const { alsoHere, credit, votes } = reveal;
  const agreed = votes?.counts.find((count) => count.element === reveal.primaryElement)?.votes ?? 0;

  return (
    <>
      <p>{reveal.explanation}</p>
      <div className={styles.quiet}>
        {alsoHere.length > 0 && (
          <p>You may also see: {alsoHere.map((element) => ELEMENT_LABELS[element].toLowerCase()).join(", ")}.</p>
        )}
        <p>Next time you're out: {reveal.fieldCue}</p>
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
