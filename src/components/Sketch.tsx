import type { Point, Sketch as SketchData } from "../../shared/types.ts";
import styles from "./Sketch.module.css";

/**
 * The photo reduced to a few flat shapes, plus the lines that hold it together.
 * It covers the photo exactly, and fades in and out with `visible`.
 *
 * The drawing area is 100 x 100 and stretched to the photo's shape, so the
 * percentages in the catalog can be used as they are.
 */
export function Sketch({ sketch, visible }: { sketch: SketchData; visible: boolean }) {
  return (
    <svg
      className={`${styles.sketch} ${visible ? styles.visible : ""}`}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true" // the explanation says the same in words
    >
      <rect className={styles[sketch.base]} width="100" height="100" />
      {sketch.masses.map((mass, index) =>
        "points" in mass ? (
          <polygon key={index} className={styles[mass.tone]} points={toSvg(mass.points)} />
        ) : (
          <ellipse
            key={index}
            className={styles[mass.tone]}
            cx={mass.center[0]}
            cy={mass.center[1]}
            rx={mass.radius[0]}
            ry={mass.radius[1]}
          />
        ),
      )}
      {sketch.lines.map((points, index) => (
        <polyline key={index} className={styles.line} points={toSvg(points)} />
      ))}
    </svg>
  );
}

function toSvg(points: Point[]): string {
  return points.map((point) => point.join(",")).join(" ");
}
