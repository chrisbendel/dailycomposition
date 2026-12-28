import { useEffect, useState } from "react";
import type { PastDay } from "../../shared/types.ts";
import { errorMessage, getPastDays } from "../api.ts";
import { ContactSheet } from "../components/ContactSheet.tsx";
import { KeepHistory } from "../components/KeepHistory.tsx";
import { Message } from "../components/Message.tsx";
import { longDate } from "../dates.ts";
import styles from "./PastPage.module.css";

/** Every earlier photo of the day. The ones you haven't answered yet stand out, like unread mail. */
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
      {error && <Message text={error} onRetry={() => setAttempt(attempt + 1)} />}
      {!error && days?.length === 0 && <Message text="Nothing here yet. Today's photo moves here tomorrow." />}
      {!error && days && days.length > 0 && (
        <main className={styles.page}>
          {/* The header already says it. */}
          <h1 className="visually-hidden">Past days</h1>
          <div className={styles.top}>
            <p>
              {days.filter((day) => day.answered).length} of {days.length} answered
            </p>
            {/* Another history has other answered days, so load the list again. */}
            <KeepHistory onChange={() => setAttempt((count) => count + 1)} />
          </div>
          <ContactSheet
            items={days.map((day) => ({
              ...day,
              href: `/past/${day.date}`,
              highlight: !day.answered,
              label: (
                <>
                  {longDate(day.date)}
                  {!day.answered && (
                    <>
                      <span aria-hidden="true"> •</span>
                      <span className="visually-hidden">, not answered yet</span>
                    </>
                  )}
                </>
              ),
            }))}
          />
        </main>
      )}
    </>
  );
}
