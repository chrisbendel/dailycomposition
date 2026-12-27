import { useEffect, useRef, useState } from "react";
import { Choices } from "../components/Choices.tsx";
import { Credit } from "../components/Credit.tsx";
import { Photo } from "../components/Photo.tsx";
import { ELEMENT_LABELS, type Element } from "../../shared/elements.ts";
import type { LessonPhoto } from "../../shared/types.ts";
import styles from "./Practice.module.css";

export type PracticePhoto = {
  photo: LessonPhoto;
  choices: Element[];
  answer: Element;
  /** Also in the photo, but it does less. Never one of the choices. */
  also?: Element;
  explanation: string;
};

/** Like the photo of the day, but nothing is saved, so you can do it again any time. */
export function Practice({ photo, choices, answer, also, explanation }: PracticePhoto) {
  const [choice, setChoice] = useState<Element | null>(null);
  const answerRef = useRef<HTMLHeadingElement>(null);

  // The button you pressed is gone, so keyboards and screen readers go on from the answer.
  useEffect(() => {
    if (choice) answerRef.current?.focus({ preventScroll: true });
  }, [choice]);

  return (
    <div className={styles.practice}>
      <Photo question={photo} sizes="(min-width: 40rem) 40rem, 100vw" lazy />
      {!choice && <Choices choices={choices} onChoose={setChoice} />}
      {choice && (
        <div className={styles.answer}>
          <h3 ref={answerRef} tabIndex={-1}>
            {ELEMENT_LABELS[answer]}{" "}
            {choice !== answer && (
              <span className={styles.picked}>You picked {ELEMENT_LABELS[choice].toLowerCase()}</span>
            )}
          </h3>
          <p>{explanation}</p>
          <div className={styles.quiet}>
            {also && <p>Also here: {ELEMENT_LABELS[also].toLowerCase()}.</p>}
            <p>
              Photo: <Credit credit={photo} />
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
