import { followLink, usePath } from "../router.ts";
import { LESSON_PATH } from "../lessons/path.ts";
import { DayNav } from "./DayNav.tsx";
import styles from "./Header.module.css";

/** Always there: the logo leads to today's photo, and on a past day you can step to its neighbors. */
export function Header() {
  const path = usePath();
  const pastDate = path.match(/^\/past\/(.+)$/)?.[1];

  return (
    <header className={styles.header}>
      <a className={styles.link} href="/" onClick={followLink} aria-current={path === "/" ? "page" : undefined}>
        <img src="/icon.svg" className={styles.logo} alt="Daily Composition: today's photo" />
      </a>
      {pastDate && <DayNav date={pastDate} />}
      <nav className={styles.pages} aria-label="Pages">
        <a
          className={styles.link}
          href={LESSON_PATH}
          onClick={followLink}
          aria-current={path === LESSON_PATH ? "page" : undefined}
        >
          Lessons
        </a>
        <a
          className={styles.link}
          href="/past"
          onClick={followLink}
          aria-current={path === "/past" ? "page" : undefined}
        >
          Past days
        </a>
      </nav>
    </header>
  );
}
