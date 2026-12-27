import { useId, useState, type ReactNode } from "react";
import { Credit } from "../components/Credit.tsx";
import { Photo } from "../components/Photo.tsx";
import type { LessonPhoto } from "../../shared/types.ts";
import styles from "./Simplify.module.css";
import { Tones } from "./Tones.tsx";

type Props = {
  photo: LessonPhoto;
  /** Our own reading. Only shown once the slider was all the way to the right. */
  children: ReactNode;
};

/** A photo with a slider that takes the detail away until three tones are left. */
export function Simplify({ photo, children }: Props) {
  const id = useId();
  const [percent, setPercent] = useState(0);
  const [finished, setFinished] = useState(false);

  function handleChange(value: number) {
    setPercent(value);
    if (value === 100) setFinished(true);
  }

  return (
    <div className={styles.simplify}>
      <Photo question={photo} sizes="(min-width: 40rem) 40rem, 100vw" lazy>
        <div className={styles.tones} hidden={percent === 0}>
          <Tones photo={photo} amount={percent / 100} />
        </div>
      </Photo>
      <div className={styles.control}>
        <label htmlFor={id}>Simplify</label>
        <input
          id={id}
          className={styles.slider}
          type="range"
          min={0}
          max={100}
          step={5}
          value={percent}
          aria-valuetext={percent === 0 ? "The photo" : percent === 100 ? "Three tones" : `${percent}%`}
          onChange={(event) => handleChange(event.target.valueAsNumber)}
        />
      </div>
      <div role="status">{finished && children}</div>
      <p className={styles.credit}>
        Photo: <Credit credit={photo} />
      </p>
    </div>
  );
}
