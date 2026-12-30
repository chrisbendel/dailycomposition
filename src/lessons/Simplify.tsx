import { useState, type ReactNode } from "react";
import { Credit } from "../components/Credit.tsx";
import { Photo } from "../components/Photo.tsx";
import type { LessonPhoto } from "../../shared/types.ts";
import styles from "./Simplify.module.css";
import { Slider } from "./Slider.tsx";
import { Tones } from "./Tones.tsx";

type Props = {
  photo: LessonPhoto;
  /** Our own reading. Only shown once the slider was all the way to the right. */
  children: ReactNode;
};

/** A photo with a slider that fades it into flat shapes of dark and light. */
export function Simplify({ photo, children }: Props) {
  const [percent, setPercent] = useState(0);
  const [finished, setFinished] = useState(false);

  function handleChange(value: number) {
    setPercent(value);
    if (value === 100) setFinished(true);
  }

  return (
    <div className={styles.simplify}>
      <Photo question={photo} sizes="(min-width: 40rem) 40rem, 100vw" lazy>
        <div className={styles.tones} style={{ opacity: percent / 100 }}>
          <Tones photo={photo} />
        </div>
      </Photo>
      <Slider
        label="Simplify"
        min={0}
        max={100}
        step={5}
        value={percent}
        valueText={percent === 0 ? "The photo" : percent === 100 ? "Only dark and light" : `${percent}%`}
        onChange={handleChange}
      />
      <div role="status">{finished && children}</div>
      <p className={styles.credit}>
        Photo: <Credit credit={photo} />
      </p>
    </div>
  );
}
