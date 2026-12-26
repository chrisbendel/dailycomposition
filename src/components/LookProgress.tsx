import { Progress } from "@base-ui/react/progress";
import styles from "./LookProgress.module.css";

/** A thin line that fills up during the 3 seconds of just looking. */
export function LookProgress({ running }: { running: boolean }) {
  return (
    <Progress.Root
      value={running ? 100 : 0} // CSS makes it take 3 seconds to get from 0 to 100
      aria-label="Look at the photo"
      getAriaValueText={() => (running ? "Just look" : "Loading the photo")}
    >
      <Progress.Track className={styles.track}>
        <Progress.Indicator className={styles.indicator} />
      </Progress.Track>
    </Progress.Root>
  );
}
