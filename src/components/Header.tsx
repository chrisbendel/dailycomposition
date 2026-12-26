import { followLink, usePath } from "../router.ts";
import styles from "./Header.module.css";

const LINKS = [
  { path: "/", label: "Today" },
  { path: "/past", label: "Past days" },
  { path: "/practice", label: "Practice" },
];

/** `hidden` keeps the space but removes everything clickable, for the looking step. */
export function Header({ hidden = false }: { hidden?: boolean }) {
  const path = usePath();

  return (
    <header className={`${styles.header} ${hidden ? styles.hidden : ""}`}>
      <span className={styles.name}>Daily Composition</span>
      <nav className={styles.links}>
        {LINKS.map((link) => (
          <a
            key={link.path}
            href={link.path}
            onClick={followLink}
            className={styles.link}
            aria-current={link.path === path ? "page" : undefined}
          >
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
