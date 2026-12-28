import { useEffect, useState } from "react";
import type { PastDay } from "../../shared/types.ts";
import { errorMessage, getPastDays } from "../api.ts";
import { ContactSheet } from "../components/ContactSheet.tsx";
import { Message } from "../components/Message.tsx";
import { longDate } from "../dates.ts";
import styles from "./PastPage.module.css";

/** Every earlier photo of the day: first the ones you haven't answered yet, then the others. */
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
          <Group title="to answer" days={days.filter((day) => !day.answered)} />
          <Group title="answered" days={days.filter((day) => day.answered)} />
        </main>
      )}
    </>
  );
}

/** An empty group isn't shown, so there's never a "0 answered". */
function Group({ title, days }: { title: string; days: PastDay[] }) {
  if (days.length === 0) return null;
  return (
    <section>
      <h2 className={styles.heading}>
        {days.length} {title}
      </h2>
      <ContactSheet items={days.map((day) => ({ ...day, href: `/past/${day.date}`, label: longDate(day.date) }))} />
    </section>
  );
}
