import type { Point, Shape } from "../../shared/types.ts";
import styles from "./Overlay.module.css";

type Props = {
  shapes: Shape[];
  /** Where the player tapped. */
  tap: Point | null;
};

/** Draws the composition on top of the photo. All positions are percentages. */
export function Overlay({ shapes, tap }: Props) {
  return (
    <svg className={styles.overlay} aria-hidden="true">
      {/* Everything is drawn twice: a dark halo first, then the bright line on it. */}
      <g className={styles.halo}>{shapes.map(drawShape)}</g>
      <g className={styles.lines}>{shapes.map(drawShape)}</g>
      {tap && (
        <g className={styles.tap}>
          <circle cx={`${tap[0]}%`} cy={`${tap[1]}%`} r="12" />
          <circle cx={`${tap[0]}%`} cy={`${tap[1]}%`} r="2" />
        </g>
      )}
    </svg>
  );
}

function drawShape(shape: Shape, key: number) {
  switch (shape.type) {
    case "thirds":
      return (
        <g key={key} className={styles.grid}>
          {drawPath([[33.33, 0], [33.33, 100]])}
          {drawPath([[66.67, 0], [66.67, 100]])}
          {drawPath([[0, 33.33], [100, 33.33]])}
          {drawPath([[0, 66.67], [100, 66.67]])}
        </g>
      );
    case "line":
      return <g key={key}>{drawPath(shape.points)}</g>;
    case "area":
      return <g key={key}>{drawPath([...shape.points, shape.points[0]])}</g>;
    case "ellipse":
      return (
        <ellipse
          key={key}
          cx={`${shape.center[0]}%`}
          cy={`${shape.center[1]}%`}
          rx={`${shape.radius[0]}%`}
          ry={`${shape.radius[1]}%`}
        />
      );
    case "point":
      return <circle key={key} className={styles.dot} cx={`${shape.at[0]}%`} cy={`${shape.at[1]}%`} r="5" />;
  }
}

/** Joins points with straight lines. SVG paths can't use percentages, but <line> can. */
function drawPath(points: Point[]) {
  return points.slice(1).map((end, index) => {
    const start = points[index];
    return <line key={index} x1={`${start[0]}%`} y1={`${start[1]}%`} x2={`${end[0]}%`} y2={`${end[1]}%`} />;
  });
}
