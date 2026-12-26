import { useEffect, useState } from "react";
import type { PastDay } from "../../shared/types.ts";
import { errorMessage, getPastDays } from "../api.ts";
import { Header } from "../components/Header.tsx";
import { Message } from "../components/Message.tsx";
import { followLink } from "../router.ts";
import styles from "./PastPage.module.css";

// Dates are UTC days, so they must be shown as UTC too, or some people see the day before.
const dateFormat = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Every earlier photo of the day, laid out like a photographer's contact sheet. */
export function PastPage() {
  const [days, setDays] = useState<PastDay[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    setError(null);
    getPastDays()
      .then((result) => !ignore && setDays(result.days))
      .catch((reason) => !ignore && setError(errorMessage(reason)));
    return () => {
      ignore = true;
    };
  }, [attempt]);

  return (
    <>
      <Header />
      {error && <Message text={error} onRetry={() => setAttempt(attempt + 1)} />}
      {!error && days?.length === 0 && <Message text="Nothing here yet. Today's photo moves here tomorrow." />}
      {!error && days && days.length > 0 && (
        <main className={styles.page}>
          <h1 className={styles.title}>Past days</h1>
          <ul className={styles.sheet}>
            {days.map((day) => (
              <li key={day.date}>
                <a className={styles.day} href={`/past/${day.date}`} onClick={followLink}>
                  <img
                    className={styles.image}
                    src={`/photos/${day.file}-800.webp`}
                    width={day.width}
                    height={day.height}
                    alt="" // the date names the link
                    loading="lazy"
                  />
                  <span>
                    {dateFormat.format(new Date(day.date))}
                    {day.answered && <span aria-label="answered"> ✓</span>}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </main>
      )}
    </>
  );
}
