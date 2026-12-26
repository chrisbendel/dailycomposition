import { useEffect, useState } from "react";
import type { DailyResponse } from "../../shared/types.ts";
import { errorMessage, getDay } from "../api.ts";
import { Header } from "../components/Header.tsx";
import { Message } from "../components/Message.tsx";
import { Round } from "../components/Round.tsx";
import { navigate } from "../router.ts";

/** One day's photo, the same for everyone. Without a date it's today's: the home page. */
export function DayPage({ date }: { date?: string }) {
  const [day, setDay] = useState<DailyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false; // true once we've left the page, so late replies are dropped
    setError(null);
    getDay(date)
      .then((result) => !ignore && setDay(result))
      .catch((reason) => !ignore && setError(errorMessage(reason)));
    return () => {
      ignore = true;
    };
  }, [date, attempt]);

  if (error) {
    return (
      <>
        <Header />
        <Message text={error} onRetry={() => setAttempt(attempt + 1)} />
      </>
    );
  }
  if (!day) return null;

  // While developing, every reload asks again, so you can keep trying the whole round.
  const savedReveal = import.meta.env.DEV ? null : day.reveal;

  return (
    <Round
      question={day.question}
      savedReveal={savedReveal}
      onNext={date ? () => navigate("/practice") : undefined}
    />
  );
}
