import { useEffect, useState } from "react";
import type { DailyResponse } from "../../shared/types.ts";
import { errorMessage, getDaily } from "../api.ts";
import { Header } from "../components/Header.tsx";
import { Message } from "../components/Message.tsx";
import { Round } from "../components/Round.tsx";
import { navigate } from "../router.ts";

/** The home page: one photo a day, the same for everyone. */
export function DailyPage() {
  const [daily, setDaily] = useState<DailyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false; // true once we've left the page, so late replies are dropped
    setError(null);
    getDaily()
      .then((result) => !ignore && setDaily(result))
      .catch((reason) => !ignore && setError(errorMessage(reason)));
    return () => {
      ignore = true;
    };
  }, [attempt]);

  if (error) {
    return (
      <>
        <Header />
        <Message text={error} onRetry={() => setAttempt(attempt + 1)} />
      </>
    );
  }
  if (!daily) return null;

  return (
    <Round
      question={daily.question}
      savedReveal={daily.reveal}
      onNext={() => navigate("/practice")}
    />
  );
}
