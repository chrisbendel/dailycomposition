import { useId } from "react";
import styles from "./Slider.module.css";

type Props = {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** What screen readers say instead of the number. */
  valueText: string;
  onChange: (value: number) => void;
};

/** A slider with its label on the left. */
export function Slider({ label, min, max, step, value, valueText, onChange }: Props) {
  const id = useId();
  return (
    <div className={styles.control}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className={styles.slider}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </div>
  );
}
