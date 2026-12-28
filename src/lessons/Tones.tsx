import { useEffect, useRef, useState } from "react";
import type { LessonPhoto } from "../../shared/types.ts";
import styles from "./Tones.module.css";
import { toGray, toTwoTones, type GrayPicture } from "./tones.ts";

type Props = {
  photo: LessonPhoto;
  /** For screen readers. Leave it out when the photo itself is right there. */
  label?: string;
};

/** Draws a photo as flat shapes of dark and light. It fills the box it's in. */
export function Tones({ photo, label }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [picture, setPicture] = useState<GrayPicture | null>(null);

  useEffect(() => {
    let ignore = false;
    loadGray(`/photos/${photo.file}-800.webp`)
      .then((gray) => !ignore && setPicture(toTwoTones(gray)))
      .catch(() => {}); // the photo next to it already says when it can't load
    return () => {
      ignore = true;
    };
  }, [photo.file]);

  useEffect(() => {
    if (picture && canvasRef.current) draw(canvasRef.current, picture);
  }, [picture]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.canvas}
      width={picture?.width}
      height={picture?.height}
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
