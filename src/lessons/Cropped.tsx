import type { LessonPhoto } from "../../shared/types.ts";
import styles from "./Cropped.module.css";
import type { Frame } from "./frame.ts";

type Props = {
  photo: LessonPhoto;
  frame: Frame;
  alt: string;
};

/** Only the part of a photo inside the frame, as large as the box it's in. */
export function Cropped({ photo, frame, alt }: Props) {
  return (
    <div className={styles.box}>
      <img
        className={styles.image}
        src={`/photos/${photo.file}-1600.webp`}
        alt={alt}
        draggable={false}
        style={{
          width: `${100 / frame.size}%`,
          left: `${(-100 * frame.left) / frame.size}%`,
          top: `${(-100 * frame.top) / frame.size}%`,
        }}
      />
    </div>
  );
}
