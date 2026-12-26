import { useState, type CSSProperties, type ReactNode } from "react";
import type { Question } from "../../shared/types.ts";
import { Button } from "./Button.tsx";
import styles from "./Photo.module.css";

type Props = {
  question: Pick<Question, "file" | "width" | "height" | "altText">;
  onLoad?: () => void;
  /** Drawn exactly on top of the photo (tap target, overlay). */
  children?: ReactNode;
};

export function Photo({ question, onLoad, children }: Props) {
  const [failed, setFailed] = useState(false);
  const { file, width, height, altText } = question;

  // The box gets the photo's shape right away, so nothing jumps when it loads,
  // and percentages inside the box are percentages of the photo.
  const shape = { "--width": width, "--height": height } as CSSProperties;

  // 800 and 1600 are the longest side, so a portrait photo is narrower than that.
  // srcSet needs the real widths to let the browser pick a sharp enough file.
  return (
    <div className={styles.stage}>
      <div className={styles.frame} style={shape}>
        {failed ? (
          <div className={styles.failed}>
            <p>The photo didn't load.</p>
            <Button onClick={() => setFailed(false)}>Try again</Button>
          </div>
        ) : (
          <img
            className={styles.image}
            src={`/photos/${file}-1600.webp`}
            srcSet={`/photos/${file}-800.webp ${Math.round(width / 2)}w, /photos/${file}-1600.webp ${width}w`}
            sizes="(min-width: 900px) calc(100vw - 26rem), 100vw"
            width={width}
            height={height}
            alt={altText}
            draggable={false}
            onLoad={onLoad}
            onError={() => setFailed(true)}
          />
        )}
        {children}
      </div>
    </div>
  );
}
