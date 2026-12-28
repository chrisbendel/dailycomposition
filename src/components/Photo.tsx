import { useState, type CSSProperties, type ReactNode } from "react";
import type { Question } from "../../shared/types.ts";
import { Button } from "./Button.tsx";
import styles from "./Photo.module.css";

type Props = {
  question: Pick<Question, "file" | "width" | "height" | "altText">;
  onLoad?: (image: HTMLImageElement) => void;
  /** Shows the photo as it was made, instead of in black and white. */
  inColor?: boolean;
  /** How wide the photo is on the page, so the browser can pick the right file. */
  sizes?: string;
  /** For photos further down a page: waits until you're almost there. */
  lazy?: boolean;
  /** Lies exactly on top of the photo. */
  children?: ReactNode;
};

export function Photo({ question, onLoad, inColor, sizes = "100vw", lazy, children }: Props) {
  const [failed, setFailed] = useState(false);
  const { file, width, height, altText } = question;

  // The box gets the photo's shape right away, so nothing jumps when it loads.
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
            className={inColor ? styles.imageInColor : styles.image}
            src={`/photos/${file}-1600.webp`}
            srcSet={`/photos/${file}-800.webp ${Math.round(width / 2)}w, /photos/${file}-1600.webp ${width}w`}
            sizes={sizes}
            loading={lazy ? "lazy" : undefined}
            width={width}
            height={height}
            alt={altText}
            draggable={false}
            onLoad={(event) => onLoad?.(event.currentTarget)}
            onError={() => setFailed(true)}
          />
        )}
        {!failed && children}
      </div>
    </div>
  );
}
