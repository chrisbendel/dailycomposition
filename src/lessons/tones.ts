/*
 * Turns a photo into three flat tones: dark, middle and light. First it blurs the
 * photo, so small details disappear, and then every pixel becomes one of the three.
 * No AI, only arithmetic on the pixels.
 */

/** A black and white picture: one number per pixel, from 0 (black) to 255 (white). */
export type GrayPicture = { width: number; height: number; pixels: Uint8ClampedArray };

/** Pixels darker than `dark` are dark, pixels from `light` up are light, and the rest is in between. */
export type Limits = { dark: number; light: number };

const DARK_TONE = 20;
const MIDDLE_TONE = 125;
const LIGHT_TONE = 235;
const MOST_BLUR = 1 / 60; // of the longest side

/** From the browser's red, green, blue and opacity to one gray value, the way CSS grayscale() does it. */
export function toGray({ width, height, data }: { width: number; height: number; data: Uint8ClampedArray }): GrayPicture {
  const pixels = new Uint8ClampedArray(width * height);
  for (let index = 0; index < pixels.length; index++) {
    pixels[index] = 0.2126 * data[index * 4] + 0.7152 * data[index * 4 + 1] + 0.0722 * data[index * 4 + 2];
  }
  return { width, height, pixels };
}

/** The limits that fit this photo, so a dark photo isn't all dark and a pale one isn't all light. */
export function findLimits(picture: GrayPicture): Limits {
  const { pixels } = blur(picture, mostBlur(picture));

  // How many pixels are darker than each value, and what those add up to.
  const count = new Float64Array(257);
  const sum = new Float64Array(257);
  for (const value of pixels) count[value + 1]++;
  for (let value = 0; value < 256; value++) {
    sum[value + 1] = sum[value] + count[value + 1] * value;
    count[value + 1] += count[value];
  }

  // Try every pair of limits, and keep the one where the three groups differ the most (Otsu's method).
  const score = (from: number, to: number) => {
    const size = count[to] - count[from];
    return size === 0 ? 0 : (sum[to] - sum[from]) ** 2 / size;
  };
  let best = -1;
  let limits: Limits = { dark: 85, light: 170 };
  for (let dark = 1; dark < 255; dark++) {
    for (let light = dark + 1; light < 256; light++) {
      const total = score(0, dark) + score(dark, light) + score(light, 256);
      if (total > best) {
        best = total;
        limits = { dark, light };
      }
    }
  }
  return limits;
}

/** `amount` goes from 0, the photo, to 1, only three tones. */
export function simplify(picture: GrayPicture, limits: Limits, amount: number): GrayPicture {
  const blurred = blur(picture, Math.round(mostBlur(picture) * amount));
  const pixels = blurred.pixels.map((value) => {
    const tone = value < limits.dark ? DARK_TONE : value < limits.light ? MIDDLE_TONE : LIGHT_TONE;
    return value + (tone - value) * amount;
  });
  return { ...blurred, pixels };
}

const mostBlur = ({ width, height }: GrayPicture) => Math.round(Math.max(width, height) * MOST_BLUR);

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
 * adding everything up again for each pixel, which keeps the slider smooth.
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
