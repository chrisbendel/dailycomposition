import { LESSONS } from "../lessons/lessons.ts";
import { followLink } from "../router.ts";
import styles from "./LessonsPage.module.css";

/** Every lesson, in order. */
export function LessonsPage() {
  return (
    <main className={styles.page}>
      {/* The header already says it. */}
      <h1 className="visually-hidden">Lessons</h1>
      <ul className={styles.list}>
        {LESSONS.map(({ path, title, summary, photo }) => (
          <li key={path}>
            <a className={styles.lesson} href={path} onClick={followLink}>
              <img
                className={styles.image}
                src={`/photos/${photo.file}-800.webp`}
                width={photo.width}
                height={photo.height}
                alt=""
              />
              <span className={styles.text}>
                <span className={styles.title}>{title}</span>
                <span>{summary}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
