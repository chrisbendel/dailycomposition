import { ELEMENT_LABELS } from "../../shared/elements.ts";
import type { Reveal } from "../../shared/types.ts";
import { CC_BY } from "../../shared/validate-photo.ts";
import styles from "./RevealPanel.module.css";

/** The reveal: why it works, what to try, how others voted, and who made the photo. */
export function RevealPanel({ reveal }: { reveal: Reveal }) {
  const { credit, votes } = reveal;
  const agreed = votes?.counts.find((count) => count.element === reveal.primaryElement)?.votes ?? 0;

  return (
    <>
      <p>{reveal.explanation}</p>
      <div className={styles.quiet}>
        <p>Try this outside: {reveal.fieldCue}</p>
        {votes && (
          <p>
            {agreed} of {votes.total} people picked {ELEMENT_LABELS[reveal.primaryElement].toLowerCase()}.
          </p>
        )}
        <p>
          Photo:{" "}
          <a href={credit.sourceUrl} target="_blank" rel="noreferrer">
            {credit.title}
          </a>{" "}
          by {credit.creator} (
          <a href={credit.licenseUrl} target="_blank" rel="noreferrer">
            {credit.license}
          </a>
          {CC_BY.test(credit.licenseUrl) && ", shown in black and white"})
        </p>
      </div>
    </>
  );
}
