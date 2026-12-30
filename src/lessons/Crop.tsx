import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { Button } from "../components/Button.tsx";
import { Credit } from "../components/Credit.tsx";
import { Photo } from "../components/Photo.tsx";
import type { LessonPhoto } from "../../shared/types.ts";
import styles from "./Crop.module.css";
import { Cropped } from "./Cropped.tsx";
import { moveFrame, resizeFrame, SMALLEST, type Frame } from "./frame.ts";
import { Slider } from "./Slider.tsx";

type Props = {
  photo: LessonPhoto;
  /** Our own photos inside this one. Only shown once you've seen yours. */
  ours: { frame: Frame; alt: string; reading: string }[];
};

const START: Frame = { left: 0.2, top: 0.2, size: 0.6 };
const STEP = 0.02; // how far an arrow key moves the frame

const ARROWS: Record<string, [right: number, down: number]> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
};

/** A photo with a frame to move and resize, to find another photo inside it. */
export function Crop({ photo, ours }: Props) {
  const [frame, setFrame] = useState(START);
  const [showing, setShowing] = useState(false);
  const [finished, setFinished] = useState(false);

  function handleClick() {
    setShowing(!showing);
    setFinished(true);
  }

  return (
    <div className={styles.crop}>
      <Photo question={photo} sizes="(min-width: 40rem) 40rem, 100vw" lazy>
        {showing ? (
          <Cropped photo={photo} frame={frame} alt="The part of the photo inside your frame" />
        ) : (
          <MovableFrame frame={frame} onChange={setFrame} />
        )}
      </Photo>
      {!showing && (
        <Slider
          label="Size"
          min={SMALLEST * 100}
          max={100}
          step={1}
          value={Math.round(frame.size * 100)}
          valueText={`${Math.round(frame.size * 100)}% of the photo`}
          onChange={(percent) => setFrame(resizeFrame(frame, percent / 100))}
        />
      )}
      <Button onClick={handleClick}>{showing ? "Move the frame" : "See your photo"}</Button>
      <p className={styles.credit}>
        Photo: <Credit credit={photo} />
      </p>
      {finished && (
        <>
          <p>Here's what we found. Yours can be totally different.</p>
          {ours.map(({ frame, alt, reading }) => (
            <div key={alt} className={styles.ours}>
              <div
                className={styles.shape}
                style={{ "--width": photo.width, "--height": photo.height } as CSSProperties}
              >
                <Cropped photo={photo} frame={frame} alt={alt} />
              </div>
              <p>{reading}</p>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

/** Drag it, or use the arrow keys. What's outside the frame gets dark. */
function MovableFrame({ frame, onChange }: { frame: Frame; onChange: (frame: Frame) => void }) {
  const areaRef = useRef<HTMLDivElement>(null);
  /** Where the finger or mouse and the frame were when the drag began. */
  const dragRef = useRef<{ x: number; y: number; frame: Frame } | null>(null);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId); // keeps the drag going outside the frame
    dragRef.current = { x: event.clientX, y: event.clientY, frame };
  }

  function handlePointerMove(event: PointerEvent) {
    if (!dragRef.current || !areaRef.current) return;
    const { x, y, frame: start } = dragRef.current;
    const { width, height } = areaRef.current.getBoundingClientRect();
    onChange(moveFrame(start, (event.clientX - x) / width, (event.clientY - y) / height));
  }

  function handlePointerEnd() {
    dragRef.current = null;
  }

  function handleKeyDown(event: KeyboardEvent) {
    const arrow = ARROWS[event.key];
    if (!arrow) return;
    event.preventDefault(); // the page would scroll
    onChange(moveFrame(frame, ...arrow));
  }

  return (
    <div ref={areaRef} className={styles.area}>
      {/* "application" lets the arrow keys through when a screen reader is on. */}
      <div
        className={styles.frame}
        role="application"
        aria-label="Your frame. Move it with the arrow keys."
        tabIndex={0}
        style={{
          left: `${frame.left * 100}%`,
          top: `${frame.top * 100}%`,
          width: `${frame.size * 100}%`,
          height: `${frame.size * 100}%`,
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleKeyDown}
      />
    </div>
  );
}
