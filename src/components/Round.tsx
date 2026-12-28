import { useEffect, useRef, useState } from "react";
import { ELEMENT_LABELS, type Element } from "../../shared/elements.ts";
import type { Answer, Question, Reveal } from "../../shared/types.ts";
import { errorMessage, sendAnswer } from "../api.ts";
import { Button } from "./Button.tsx";
import { Choices } from "./Choices.tsx";
import { hasColor } from "./color.ts";
import { Photo } from "./Photo.tsx";
import { RevealPanel } from "./RevealPanel.tsx";
import styles from "./Round.module.css";

const MAX_RESPONSE_MS = 60 * 60 * 1000; // the API accepts up to an hour

/**
 * One round is always these steps, in this order:
 *   loading -> choose -> reveal
 * The choices wait for the photo, so the words are never there first.
 */
type Step = "loading" | "choose" | "reveal";

type Props = {
  question: Question;
  /** Set when this photo was already answered today: skips straight to the reveal. */
  savedReveal: Reveal | null;
  /** Where the answer goes. The review page uses its own, so nothing is saved. */
  onAnswer?: (answer: Answer) => Promise<Reveal>;
  /** Adds a button to the reveal. Only the review page has one: on the site, the header is enough. */
  next?: { label: string; onClick: () => void };
};

export function Round({ question, savedReveal, onAnswer = sendAnswer, next }: Props) {
  const [step, setStep] = useState<Step>(savedReveal ? "reveal" : "loading");
  const [reveal, setReveal] = useState<Reveal | null>(savedReveal);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canSwitch, setCanSwitch] = useState(false);
  const [inColor, setInColor] = useState(false); // every photo starts in black and white
  const headingRef = useRef<HTMLHeadingElement>(null);
  const chooseStartedAt = useRef(0);

  function handlePhotoLoad(image: HTMLImageElement) {
    if (step === "loading") {
      chooseStartedAt.current = performance.now();
      setStep("choose");
    }
    setCanSwitch(hasColor(readPixels(image)));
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
      setReveal(await onAnswer({ photoId: question.photoId, choice, responseMs }));
      setStep("reveal");
    } catch (reason) {
      setError(`Your answer wasn't saved. ${errorMessage(reason)} Pick again to retry.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className={styles.round}>
      <div className={styles.photo}>
        <Photo question={question} onLoad={handlePhotoLoad} inColor={inColor} />
        {canSwitch && (
          <button className={styles.colorSwitch} onClick={() => setInColor(!inColor)}>
            {inColor ? "Show in black and white" : "Show in color"}
          </button>
        )}
      </div>

      <div className={styles.panel}>
        {step === "choose" && (
          <>
            {/* Not shown: four words under a photo explain themselves. Screen readers do read it. */}
            <h1 className="visually-hidden" ref={headingRef} tabIndex={-1}>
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
              {!reveal.correct && (
                <span className={styles.picked}>You picked {ELEMENT_LABELS[reveal.choice].toLowerCase()}</span>
              )}
            </h1>
            <RevealPanel reveal={reveal} photoId={onAnswer === sendAnswer ? question.photoId : undefined} />
            {next && (
              <div className={styles.actions}>
                <Button onClick={next.onClick}>{next.label}</Button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

/** A tiny copy of the photo is enough to see if it has color, and it averages out the grain. */
function readPixels(image: HTMLImageElement): Uint8ClampedArray {
  const size = 32;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, size, size);
  return context.getImageData(0, 0, size, size).data;
}
