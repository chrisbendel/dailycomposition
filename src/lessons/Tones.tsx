import { useEffect, useRef, useState } from "react";
import type { LessonPhoto } from "../../shared/types.ts";
import styles from "./Tones.module.css";
import { findLimits, simplify, toGray, type GrayPicture, type Limits } from "./tones.ts";

type Props = {
  photo: LessonPhoto;
  /** From 0, the photo, to 1, only three tones. */
  amount: number;
  /** For screen readers. Leave it out when the photo itself is right there. */
  label?: string;
};

/** Draws a photo with fewer tones and less detail. It fills the box it's in. */
export function Tones({ photo, amount, label }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState<{ picture: GrayPicture; limits: Limits } | null>(null);

  useEffect(() => {
    let ignore = false;
    loadGray(`/photos/${photo.file}-800.webp`)
      .then((picture) => !ignore && setLoaded({ picture, limits: findLimits(picture) }))
      .catch(() => {}); // the photo next to it already says when it can't load
    return () => {
      ignore = true;
    };
  }, [photo.file]);

  useEffect(() => {
    if (loaded && canvasRef.current) draw(canvasRef.current, simplify(loaded.picture, loaded.limits, amount));
  }, [loaded, amount]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      width={loaded?.picture.width}
      height={loaded?.picture.height}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}

async function loadGray(url: string): Promise<GrayPicture> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d")!;
  context.drawImage(image, 0, 0);
  return toGray(context.getImageData(0, 0, canvas.width, canvas.height));
}

function draw(canvas: HTMLCanvasElement, { width, height, pixels }: GrayPicture) {
  const image = new ImageData(width, height);
  for (let index = 0; index < pixels.length; index++) {
    image.data.fill(pixels[index], index * 4, index * 4 + 3); // red, green and blue
    image.data[index * 4 + 3] = 255; // not see-through
  }
  canvas.getContext("2d")!.putImageData(image, 0, 0);
}
