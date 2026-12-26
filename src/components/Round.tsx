import { useEffect, useRef, useState } from "react";
import { ELEMENT_LABELS, type Element } from "../../shared/elements.ts";
import type { Question, Reveal } from "../../shared/types.ts";
import { errorMessage, sendAnswer } from "../api.ts";
import { Button } from "./Button.tsx";
import { Choices } from "./Choices.tsx";
import { Header } from "./Header.tsx";
import { LookProgress } from "./LookProgress.tsx";
import { Photo } from "./Photo.tsx";
import { RevealPanel } from "./RevealPanel.tsx";
import styles from "./Round.module.css";
import { Sketch } from "./Sketch.tsx";

/** How long the reveal shows the sketch before the photo comes back. */
const SKETCH_MS = 3500;
/** How long you only look. Keep in sync with --time-look in tokens.css. */
const LOOK_MS = 3000;
const MAX_RESPONSE_MS = 60 * 60 * 1000; // the API accepts up to an hour

/**
 * One round is always these steps, in this order:
 *   loading -> look (3 seconds) -> choose -> reveal
 */
type Step = "loading" | "look" | "choose" | "reveal";

type Props = {
  question: Question;
  /** Set when this photo was already answered today: skips straight to the reveal. */
  savedReveal: Reveal | null;
  onNext: () => void;
};

export function Round({ question, savedReveal, onNext }: Props) {
  const [step, setStep] = useState<Step>(savedReveal ? "reveal" : "loading");
  const [reveal, setReveal] = useState<Reveal | null>(savedReveal);
  const [showSketch, setShowSketch] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const chooseStartedAt = useRef(0);

  useEffect(() => {
    if (step !== "look") return;
    const timer = setTimeout(() => {
      chooseStartedAt.current = performance.now();
      setStep("choose");
    }, LOOK_MS);
    return () => clearTimeout(timer);
  }, [step]);

  // The reveal opens on the sketch, then the photo returns by itself. From then
  // on the button switches between them. Pressing it early cancels the timer.
  const sketchTimer = useRef(0);
  useEffect(() => {
    if (step !== "reveal") return;
    sketchTimer.current = window.setTimeout(() => setShowSketch(false), SKETCH_MS);
    return () => clearTimeout(sketchTimer.current);
  }, [step]);

  function toggleSketch() {
    clearTimeout(sketchTimer.current);
    setShowSketch(!showSketch);
  }

  // Move focus along with the steps, so screen readers read the new heading and
  // the Tab key continues from there.
  useEffect(() => {
    if (step === "choose" || step === "reveal") headingRef.current?.focus({ preventScroll: true });
  }, [step]);

  async function handleChoice(choice: Element) {
    if (saving) return;
    const elapsed = Math.round(performance.now() - chooseStartedAt.current);
    setSaving(true);
    setError(null);
    try {
      const responseMs = Math.min(elapsed, MAX_RESPONSE_MS);
      setReveal(await sendAnswer({ photoId: question.photoId, choice, responseMs }));
      setStep("reveal");
    } catch (reason) {
      setError(`Your answer wasn't saved. ${errorMessage(reason)} Pick again to retry.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Header hidden={step !== "reveal"} />
      <main className={styles.round}>
        <Photo question={question} onLoad={() => setStep((now) => (now === "loading" ? "look" : now))}>
          {reveal && <Sketch sketch={reveal.sketch} visible={step === "reveal" && showSketch} />}
        </Photo>

        <div className={styles.panel}>
          {(step === "loading" || step === "look") && <LookProgress running={step === "look"} />}

          {step === "choose" && (
            <>
              {/* Not shown: four words under a photo explain themselves. Screen readers do read it. */}
              <h1 className={styles.hiddenHeading} ref={headingRef} tabIndex={-1}>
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
                {ELEMENT_LABELS[reveal.primaryElement]}{" "}
                {reveal.correct ? (
                  <span className={styles.correct}>✓ yes</span>
                ) : (
                  <span className={styles.incorrect}>✗ not {ELEMENT_LABELS[reveal.choice].toLowerCase()}</span>
                )}
              </h1>
              <RevealPanel reveal={reveal} />
              <div className={styles.actions}>
                <Button onClick={toggleSketch}>{showSketch ? "See the photo" : "See the shapes"}</Button>
                <Button onClick={onNext}>Next</Button>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}
