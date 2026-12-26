import { Meter } from "@base-ui/react/meter";
import { ELEMENT_LABELS, type Element } from "../../shared/elements.ts";
import type { Votes } from "../../shared/types.ts";
import styles from "./VoteBars.module.css";

/** How others voted. The right answer's bar is highlighted. */
export function VoteBars({ votes, answer }: { votes: Votes; answer: Element }) {
  return (
    <section className={styles.votes} aria-label={`How ${votes.total} people voted`}>
      {votes.counts.map((count) => (
        <Meter.Root
          key={count.element}
          className={styles.row}
          value={Math.round((count.votes / votes.total) * 100)}
          getAriaValueText={(_text, value) => `${value}%`}
        >
          <Meter.Label>{ELEMENT_LABELS[count.element]}</Meter.Label>
          <Meter.Value>{(_text, value) => `${value}%`}</Meter.Value>
          <Meter.Track className={styles.track}>
            <Meter.Indicator className={count.element === answer ? styles.answer : styles.other} />
          </Meter.Track>
        </Meter.Root>
      ))}
      <p className={styles.total}>{votes.total} people voted</p>
    </section>
  );
}
