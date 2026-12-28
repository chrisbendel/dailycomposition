import type { ReactNode } from "react";
import styles from "./TextButton.module.css";

/** A button that looks like the text around it, for small things that shouldn't ask for attention. */
export function TextButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button className={styles.link} onClick={onClick}>
      {children}
    </button>
  );
}
