import { Button } from "./Button.tsx";
import styles from "./Message.module.css";

/** A short note in place of a photo, such as an error. */
export function Message({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <main className={styles.message}>
      <h1 className="visually-hidden">Daily Composition</h1>
      <p role="status">{text}</p>
      {onRetry && <Button onClick={onRetry}>Try again</Button>}
    </main>
  );
}
