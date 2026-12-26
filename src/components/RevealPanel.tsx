import { ELEMENT_LABELS } from "../../shared/elements.ts";
import type { Reveal } from "../../shared/types.ts";
import styles from "./RevealPanel.module.css";

/** The reveal: why it works, what to try, what else is there, and who made the photo. */
export function RevealPanel({ reveal }: { reveal: Reveal }) {
  const { credit, otherElements, votes } = reveal;
  const agreed = votes?.counts.find((count) => count.element === reveal.primaryElement)?.votes ?? 0;

  return (
    <>
      <p>{reveal.explanation}</p>
      <div className={styles.quiet}>
        <p>Try this outside: {reveal.fieldCue}</p>
        {otherElements.length > 0 && (
          <p>Also here: {otherElements.map((element) => ELEMENT_LABELS[element].toLowerCase()).join(", ")}.</p>
        )}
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
          )
        </p>
      </div>
    </>
  );
}
