import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import type { Point } from "../../shared/types.ts";
import styles from "./TapTarget.module.css";

const CENTER: Point = [50, 50];
const BIG_STEP = 5;
const SMALL_STEP = 1;

const DIRECTIONS: Record<string, Point> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * An invisible button covering the photo. Click or tap anywhere on it, or move a
 * crosshair with the arrow keys (Shift for small steps) and press Enter.
 */
export function TapTarget({ onTap }: { onTap: (point: Point) => void }) {
  const [crosshair, setCrosshair] = useState<Point | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => buttonRef.current?.focus({ preventScroll: true }), []);

  function handleKeyDown(event: KeyboardEvent) {
    const direction = DIRECTIONS[event.key];
    if (!direction) return;
    event.preventDefault(); // don't scroll the page
    const step = event.shiftKey ? SMALL_STEP : BIG_STEP;
    const [x, y] = crosshair ?? CENTER;
    setCrosshair([clamp(x + direction[0] * step), clamp(y + direction[1] * step)]);
  }

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    // Pressing Enter or Space also fires "click", but with a click count of 0.
    if (event.detail === 0) return onTap(crosshair ?? CENTER);

    const box = event.currentTarget.getBoundingClientRect();
    onTap([
      clamp(((event.clientX - box.left) / box.width) * 100),
      clamp(((event.clientY - box.top) / box.height) * 100),
    ]);
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      className={styles.target}
      aria-label="Tap what your eye goes to first. Arrow keys move the marker, Enter confirms."
      onKeyDown={handleKeyDown}
      onClick={handleClick}
    >
      {crosshair && (
        <span className={styles.crosshair} style={{ left: `${crosshair[0]}%`, top: `${crosshair[1]}%` }} />
      )}
      <span className={styles.position} role="status">
        {crosshair && `${crosshair[0]}% from the left, ${crosshair[1]}% from the top`}
      </span>
    </button>
  );
}

/** Keeps a percentage between 0 and 100, with one decimal. */
function clamp(value: number): number {
  return Math.round(Math.min(100, Math.max(0, value)) * 10) / 10;
}
