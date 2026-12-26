import { ELEMENT_LABELS } from "../../shared/elements.ts";
import type { Reveal } from "../../shared/types.ts";
import styles from "./RevealPanel.module.css";
import { VoteBars } from "./VoteBars.tsx";

/** Everything below the headline of the reveal. */
export function RevealPanel({ reveal }: { reveal: Reveal }) {
  const { credit, otherElements, votes } = reveal;

  return (
    <>
      {!reveal.correct && <p className={styles.quiet}>You picked {ELEMENT_LABELS[reveal.choice].toLowerCase()}.</p>}
      <p>{reveal.explanation}</p>
      <p className={styles.cue}>
        <strong>Try this outside:</strong> {reveal.fieldCue}
      </p>
      {votes && <VoteBars votes={votes} answer={reveal.primaryElement} />}
      <div className={styles.quiet}>
        <p>The white ring is your tap.</p>
        {otherElements.length > 0 && (
          <p>Also here: {otherElements.map((element) => ELEMENT_LABELS[element].toLowerCase()).join(", ")}.</p>
        )}
        <p>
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
