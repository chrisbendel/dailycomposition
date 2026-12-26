import { Button as BaseButton } from "@base-ui/react/button";
import type { ReactNode } from "react";
import styles from "./Button.module.css";

type Props = {
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
};

/** A big, quiet target: a word in a thin outline, easy to hit with a thumb or a mouse. */
export function Button({ children, onClick, disabled }: Props) {
  return (
    <BaseButton
      className={styles.button}
      disabled={disabled}
      focusableWhenDisabled // keeps keyboard focus in place while an answer is saving
      onClick={onClick}
    >
      {children}
    </BaseButton>
  );
}
