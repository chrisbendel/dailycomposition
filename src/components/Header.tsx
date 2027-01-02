import { followLink, usePath } from "../router.ts";
import { DayNav } from "./DayNav.tsx";
import styles from "./Header.module.css";
import { SignIn } from "./SignIn.tsx";

/** Always there: the logo leads to today's photo, and on a past day you can step to its neighbors. */
export function Header() {
  const path = usePath();
  const pastDate = path.match(/^\/past\/(.+)$/)?.[1];

  return (
    <header className={styles.header}>
      <a className={styles.link} href="/" onClick={followLink} aria-current={path === "/" ? "page" : undefined}>
        <span className={styles.logo}>
          <img src="/icon-gray.svg" alt="Daily Composition: today's photo" />
          <img src="/icon-color.svg" className={styles.colorLogo} alt="" />
        </span>
      </a>
      {pastDate && <DayNav date={pastDate} />}
      <nav className={styles.pages} aria-label="Pages">
        <a
          className={styles.link}
          href="/lessons"
          onClick={followLink}
          aria-current={path === "/lessons" ? "page" : path.startsWith("/lessons/") ? "true" : undefined}
        >
          Lessons
        </a>
        <a
          className={pastDate ? `${styles.link} ${styles.roomOnly}` : styles.link}
          href="/outside"
          onClick={followLink}
          aria-current={path === "/outside" ? "page" : undefined}
        >
          Outside
        </a>
        <a
          className={styles.link}
          href="/past"
          onClick={followLink}
          aria-current={path === "/past" ? "page" : undefined}
        >
          Past days
        </a>
        <SignIn className={styles.link} />
      </nav>
    </header>
  );
}
