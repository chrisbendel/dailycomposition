/*
 * Tells a color photo from a black and white one, so only color photos get the color switch.
 * Old prints are rarely pure gray: the paper turned brown or yellow. But they have one tint all
 * over, and it's never blue. So a photo has color if part of it is bluish, or if it has several tints.
 *
 * The limits come from measuring the photos in the catalog in Chrome. A wrong guess is harmless:
 * the switch is missing, or it shows the tint of the paper.
 */
const BLUISH = 4; // how much more blue than red, out of 255
const MIN_BLUISH_SHARE = 0.03;
const MAX_STRAY = 3;

/** Takes red, green, blue and opacity for every pixel. */
export function hasColor(data: Uint8ClampedArray): boolean {
  // How far each pixel leans to red instead of green, and to green instead of blue. Gray is 0, 0.
  const pixels: { redGreen: number; greenBlue: number }[] = [];
  for (let index = 0; index < data.length; index += 4) {
    pixels.push({ redGreen: data[index] - data[index + 1], greenBlue: data[index + 1] - data[index + 2] });
  }

  const bluish = pixels.filter((pixel) => -(pixel.redGreen + pixel.greenBlue) > BLUISH);
  if (bluish.length / pixels.length > MIN_BLUISH_SHARE) return true;

  // The tint of the whole photo.
  const redGreen = average(pixels.map((pixel) => pixel.redGreen));
  const greenBlue = average(pixels.map((pixel) => pixel.greenBlue));
  const strength = Math.hypot(redGreen, greenBlue);

  // How far pixels are from that tint. Paler or stronger is fine, another color isn't.
  const stray = pixels.map((pixel) =>
    strength < 1
      ? Math.hypot(pixel.redGreen, pixel.greenBlue)
      : Math.abs(pixel.redGreen * greenBlue - pixel.greenBlue * redGreen) / strength,
  );
  return average(stray) > MAX_STRAY;
}

function average(values: number[]): number {
  return values.reduce((total, value) => total + value, 0) / values.length;
}
