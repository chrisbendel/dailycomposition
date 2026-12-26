import { Collapsible } from "@base-ui/react/collapsible";
import { ELEMENT_LABELS } from "../../shared/elements.ts";
import type { Reveal } from "../../shared/types.ts";
import styles from "./RevealPanel.module.css";
import { VoteBars } from "./VoteBars.tsx";

/** The reveal: why it works and what to try. Everything else waits behind "More". */
export function RevealPanel({ reveal }: { reveal: Reveal }) {
  const { credit, otherElements, votes } = reveal;

  return (
    <>
      <p>{reveal.explanation}</p>
      <p className={styles.quiet}>Try this outside: {reveal.fieldCue}</p>

      <Collapsible.Root className={styles.quiet}>
        <Collapsible.Trigger className={styles.more}>More</Collapsible.Trigger>
        <Collapsible.Panel className={styles.details}>
          {otherElements.length > 0 && (
            <p>Also here: {otherElements.map((element) => ELEMENT_LABELS[element].toLowerCase()).join(", ")}.</p>
          )}
          {votes && <VoteBars votes={votes} answer={reveal.primaryElement} />}
          <p>
            <a href={credit.sourceUrl} target="_blank" rel="noreferrer">
              {credit.title}
            </a>{" "}
            by {credit.creator} (
            <a href={credit.licenseUrl} target="_blank" rel="noreferrer">
              {credit.license}
            </a>
            ), shown in black and white.
          </p>
        </Collapsible.Panel>
      </Collapsible.Root>
    </>
  );
}
