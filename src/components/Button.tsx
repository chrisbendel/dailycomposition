import { Button as BaseButton } from "@base-ui/react/button";
import type { ReactNode } from "react";
import styles from "./Button.module.css";

type Props = {
  children: ReactNode;
  onClick: () => void;
  variant?: "primary" | "plain";
  disabled?: boolean;
};

export function Button({ children, onClick, variant = "plain", disabled }: Props) {
  return (
    <BaseButton
      className={`${styles.button} ${styles[variant]}`}
      disabled={disabled}
      focusableWhenDisabled // keeps keyboard focus in place while an answer is saving
      onClick={onClick}
    >
      {children}
    </BaseButton>
  );
}
