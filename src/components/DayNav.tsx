import { useEffect, useState } from "react";
import type { PastDay } from "../../shared/types.ts";
import { getPastDays } from "../api.ts";
import { shortDate } from "../dates.ts";
import { followLink, navigate } from "../router.ts";
import styles from "./DayNav.module.css";

/** Which past day you're on, with an arrow to the day before and after. The arrow keys work too. */
export function DayNav({ date }: { date: string }) {
  const [days, setDays] = useState<PastDay[]>([]);

  // Without the list there are just no arrows. The page itself shows any connection problem.
  useEffect(() => {
    getPastDays()
      .then((result) => setDays(result.days))
      .catch(() => {});
  }, []);

  // The list starts with the newest day.
  const index = days.findIndex((day) => day.date === date);
  const older = index === -1 ? undefined : days[index + 1]?.date;
  const newer = days[index - 1]?.date;

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      if (event.key === "ArrowLeft" && older) navigate(`/past/${older}`);
      if (event.key === "ArrowRight" && newer) navigate(`/past/${newer}`);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [older, newer]);

  return (
    <nav className={styles.nav} aria-label="Past days">
      <Arrow date={older} label="Day before">
        ←
      </Arrow>
      <span className={styles.date}>{shortDate(date)}</span>
      <Arrow date={newer} label="Day after">
        →
      </Arrow>
    </nav>
  );
}

/** Without a date it's an empty space, so the other arrow never moves under your finger. */
function Arrow({ date, label, children }: { date?: string; label: string; children: string }) {
  if (!date) return <span className={styles.arrow} />;
  return (
    <a className={styles.arrow} href={`/past/${date}`} onClick={followLink} aria-label={label}>
      {children}
    </a>
  );
}
