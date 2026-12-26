import { useEffect, useRef, useState } from "react";
import { ELEMENT_LABELS, type Element } from "../../shared/elements.ts";
import type { Point, Question, Reveal } from "../../shared/types.ts";
import { errorMessage, sendAnswer } from "../api.ts";
import { Button } from "./Button.tsx";
import { Choices } from "./Choices.tsx";
import { Header } from "./Header.tsx";
import { LookProgress } from "./LookProgress.tsx";
import { Overlay } from "./Overlay.tsx";
import { Photo } from "./Photo.tsx";
import { RevealPanel } from "./RevealPanel.tsx";
import styles from "./Round.module.css";
import { TapTarget } from "./TapTarget.tsx";

/** How long you only look. Keep in sync with --time-look in tokens.css. */
const LOOK_MS = 3000;

/**
 * One round is always these steps, in this order:
 *   loading -> look (3 seconds) -> tap -> choose -> reveal
 */
type Step = "loading" | "look" | "tap" | "choose" | "reveal";

type Props = {
  question: Question;
  /** Set when this photo was already answered today: skips straight to the reveal. */
  savedReveal: Reveal | null;
  onNext: () => void;
};

export function Round({ question, savedReveal, onNext }: Props) {
  const [step, setStep] = useState<Step>(savedReveal ? "reveal" : "loading");
  const [tap, setTap] = useState<Point | null>(null);
  const [reveal, setReveal] = useState<Reveal | null>(savedReveal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const chooseStartedAt = useRef(0);

  useEffect(() => {
    if (step !== "look") return;
    const timer = setTimeout(() => setStep("tap"), LOOK_MS);
    return () => clearTimeout(timer);
  }, [step]);

  // Move focus along with the steps, so keyboard and screen reader users
  // aren't left on a button that no longer exists. TapTarget focuses itself.
  useEffect(() => {
    if (step === "choose" || step === "reveal") headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  function handleTap(point: Point) {
    setTap(point);
    chooseStartedAt.current = performance.now();
    setStep("choose");
  }

  async function handleChoice(choice: Element) {
    if (!tap || saving) return;
    const elapsed = performance.now() - chooseStartedAt.current;
    setSaving(true);
    setError(null);
    try {
      const result = await sendAnswer({
        photoId: question.photoId,
        tapX: tap[0],
        tapY: tap[1],
        choice,
        responseMs: Math.min(Math.round(elapsed), 60 * 60 * 1000), // the API accepts up to an hour
      });
      setReveal(result);
      setStep("reveal");
    } catch (reason) {
      setError(`Your answer wasn't saved. ${errorMessage(reason)} Pick again to retry.`);
    } finally {
      setSaving(false);
    }
  }

  const onlyLooking = step === "loading" || step === "look";
  const marker: Point | null = reveal ? [reveal.tapX, reveal.tapY] : tap;

  return (
    <>
      <Header hidden={onlyLooking} />
      <main className={styles.round}>
        <Photo question={question} onLoad={() => setStep((now) => (now === "loading" ? "look" : now))}>
          {step === "tap" && <TapTarget onTap={handleTap} />}
          <Overlay shapes={step === "reveal" && reveal ? reveal.overlay : []} tap={marker} />
        </Photo>

        <div className={styles.panel}>
          {onlyLooking && <LookProgress running={step === "look"} />}

          {step === "tap" && (
            <>
              <h1 className={styles.heading}>Tap what your eye goes to first.</h1>
              <p className={styles.keyboardHint}>Or use the arrow keys, then Enter.</p>
            </>
          )}

          {step === "choose" && (
            <>
              <h1 className={styles.heading} ref={headingRef} tabIndex={-1}>
                What's doing the most work here?
              </h1>
              <Choices choices={question.choices} disabled={saving} onChoose={handleChoice} />
              <p role="alert" className={styles.error}>
                {error}
              </p>
            </>
          )}

          {step === "reveal" && reveal && (
            <>
              <h1 className={styles.heading} ref={headingRef} tabIndex={-1}>
                <span className={reveal.correct ? styles.correct : styles.incorrect}>
                  {reveal.correct ? "✓ Yes: " : "✗ Not quite. It's "}
                </span>
                {ELEMENT_LABELS[reveal.primaryElement].toLowerCase()}
              </h1>
              <RevealPanel reveal={reveal} />
              <div className={styles.next}>
                <Button variant="primary" onClick={onNext}>
                  Next
                </Button>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
