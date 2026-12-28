/*
 * Turns a photo into flat shapes of dark and light. First every pixel becomes dark or light,
 * and then small specks take the tone of what's around them. In this order, edges stay where
 * they are in the photo. No AI, only arithmetic on the pixels.
 */

/** A black and white picture: one number per pixel, from 0 (black) to 255 (white). */
export type GrayPicture = { width: number; height: number; pixels: Uint8ClampedArray };

const DARK_TONE = 20;
const LIGHT_TONE = 235;
const SPECK = 1 / 200; // of the longest side

/** From the browser's red, green, blue and opacity to one gray value, the way CSS grayscale() does it. */
export function toGray({ width, height, data }: { width: number; height: number; data: Uint8ClampedArray }): GrayPicture {
  const pixels = new Uint8ClampedArray(width * height);
  for (let index = 0; index < pixels.length; index++) {
    pixels[index] = 0.2126 * data[index * 4] + 0.7152 * data[index * 4 + 1] + 0.0722 * data[index * 4 + 2];
  }
  return { width, height, pixels };
}

/** The photo with only dark and light left. */
export function toTwoTones(picture: GrayPicture): GrayPicture {
  const limit = findLimit(picture);
  const split = picture.pixels.map((value) => (value < limit ? 0 : 255));

  // The blur says how much light is around each pixel. More than half makes it light.
  const radius = Math.round(Math.max(picture.width, picture.height) * SPECK);
  const around = blur({ ...picture, pixels: split }, radius);
  return { ...around, pixels: around.pixels.map((value) => (value < 128 ? DARK_TONE : LIGHT_TONE)) };
}

/** Where dark ends and light begins. It fits the photo, so a dark photo isn't all dark and a pale one isn't all light. */
function findLimit({ pixels }: GrayPicture): number {
  const count = new Array<number>(256).fill(0);
  for (const value of pixels) count[value]++;
  const sum = count.reduce((total, amount, value) => total + amount * value, 0);

  // Try every limit, and keep the one where dark and light differ the most (Otsu's method).
  let best = 0;
  let limit = 128;
  let darkCount = 0;
  let darkSum = 0;
  for (let value = 0; value < 255; value++) {
    darkCount += count[value];
    darkSum += count[value] * value;
    const lightCount = pixels.length - darkCount;
    if (darkCount === 0 || lightCount === 0) continue;
    const difference = darkSum / darkCount - (sum - darkSum) / lightCount;
    const score = darkCount * lightCount * difference ** 2;
    if (score > best) {
      best = score;
      limit = value + 1;
    }
  }
  return limit;
}

/** Replaces every pixel by the average around it. Doing that three times gives a smooth blur. */
function blur(picture: GrayPicture, radius: number): GrayPicture {
  if (radius === 0) return picture;
  const { width, height } = picture;
  let pixels = picture.pixels;
  for (let round = 0; round < 3; round++) {
    pixels = blurLines(pixels, height, width, width, 1, radius); // every row
    pixels = blurLines(pixels, width, height, 1, width, radius); // every column
  }
  return { width, height, pixels };
}

/**
 * Blurs along lines of pixels. `nextLine` and `nextPixel` say how far apart they are in
 * the list, so the same code does rows and columns. It keeps a running total instead of
 * adding everything up again for each pixel, which is a lot faster.
 */
function blurLines(
  pixels: Uint8ClampedArray,
  lines: number,
  length: number,
  nextLine: number,
  nextPixel: number,
  radius: number,
): Uint8ClampedArray {
  const result = new Uint8ClampedArray(pixels.length);
  for (let line = 0; line < lines; line++) {
    // Past the edge of the photo, the last pixel counts again.
    const at = (index: number) => pixels[line * nextLine + Math.min(Math.max(index, 0), length - 1) * nextPixel];

    let total = 0;
    for (let index = -radius; index <= radius; index++) total += at(index);
    for (let index = 0; index < length; index++) {
      result[line * nextLine + index * nextPixel] = total / (2 * radius + 1);
      total += at(index + radius + 1) - at(index - radius);
    }
  }
  return result;
}
