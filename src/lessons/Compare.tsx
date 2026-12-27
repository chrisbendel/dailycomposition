import { Button } from "../components/Button.tsx";
import { Credit } from "../components/Credit.tsx";
import { Photo } from "../components/Photo.tsx";
import type { LessonPhoto } from "../../shared/types.ts";
import styles from "./Compare.module.css";
import { Tones } from "./Tones.tsx";

type Props = {
  photos: LessonPhoto[];
  /** The photo you picked, or null before that. */
  picked: LessonPhoto | null;
  onPick: (photo: LessonPhoto) => void;
};

/** Small photos next to each other to pick one from. After that, the same photos in three tones. */
export function Compare({ photos, picked, onPick }: Props) {
  return (
    <div className={styles.photos}>
      {photos.map((photo, index) => (
        <div key={photo.id} className={styles.photo}>
          <Photo question={photo} sizes="50vw" />
          {!picked && <Button onClick={() => onPick(photo)}>{index === 0 ? "The first" : "The second"}</Button>}
          {picked && (
            <>
              <Tones photo={photo} amount={1} label={`The ${index === 0 ? "first" : "second"} photo in three tones`} />
              <p className={styles.credit}>
                <Credit credit={photo} />
              </p>
            </>
          )}
        </div>
      ))}
    </div>
  );
}
