/** A frame on a photo, in parts of the photo from 0 to 1. It has the same shape as the photo, so one size is enough. */
export type Frame = { left: number; top: number; size: number };

/** A smaller frame would look soft, because our images are 1600 pixels at most. */
export const SMALLEST = 0.35;

export function moveFrame(frame: Frame, right: number, down: number): Frame {
  return keepInside({ ...frame, left: frame.left + right, top: frame.top + down });
}

/** Grows or shrinks around its own middle. */
export function resizeFrame(frame: Frame, size: number): Frame {
  const change = (frame.size - size) / 2;
  return keepInside({ left: frame.left + change, top: frame.top + change, size });
}

function keepInside({ left, top, size }: Frame): Frame {
  return { left: clamp(left, 1 - size), top: clamp(top, 1 - size), size };
}

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max);
}
