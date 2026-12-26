import { ELEMENT_LABELS, type Element } from "../../shared/elements.ts";
import { Button } from "./Button.tsx";
import styles from "./Choices.module.css";

type Props = {
  choices: Element[];
  disabled?: boolean;
  onChoose: (choice: Element) => void;
};

export function Choices({ choices, disabled, onChoose }: Props) {
  return (
    <div className={styles.choices}>
      {choices.map((choice) => (
        <Button key={choice} disabled={disabled} onClick={() => onChoose(choice)}>
          {ELEMENT_LABELS[choice]}
        </Button>
      ))}
    </div>
  );
}
