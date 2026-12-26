import { useEffect, useState } from "react";
import type { Question } from "../../shared/types.ts";
import { errorMessage, getPractice } from "../api.ts";
import { Header } from "../components/Header.tsx";
import { Message } from "../components/Message.tsx";
import { Round } from "../components/Round.tsx";

/** Where Next on a past day leads: one past photo after another, unanswered ones first. */
export function PracticePage() {
  const [round, setRound] = useState(0);
  const [question, setQuestion] = useState<Question | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    setQuestion(null);
    setError(null);
    getPractice()
      .then((result) => !ignore && setQuestion(result.question))
      .catch((reason) => !ignore && setError(errorMessage(reason)));
    return () => {
      ignore = true;
    };
  }, [round]);

  function next() {
    setRound(round + 1);
    window.scrollTo(0, 0);
  }

  if (error) {
    return (
      <>
        <Header />
        <Message text={error} onRetry={next} />
      </>
    );
  }
  if (!question) return null;

  // A new key makes React start a fresh Round instead of reusing the old one.
  return <Round key={round} question={question} savedReveal={null} onNext={next} />;
}
