import { useEffect, useState } from "react";
import { errorMessage, getFieldCue } from "../api.ts";
import { LESSONS } from "../lessons/lessons.ts";
import { followLink } from "../router.ts";
import styles from "./OutsidePage.module.css";

/** What to have on your phone when you're out with a camera. Short, so you can read it at a glance. */
export function OutsidePage() {
  return (
    <main className={styles.page}>
      {/* The header already says it. */}
      <h1 className="visually-hidden">Outside</h1>

      <section>
        <h2>One thing to try</h2>
        <FieldCue />
      </section>

      <section>
        <h2>Before the camera comes out</h2>
        <ol>
          <li>What do you want to take a photo of? Say it in a few words.</li>
          <li>Squint at it. What are the big shapes, and are they light or dark?</li>
          <li>Does it stand out from what's behind it?</li>
          <li>Look along the edges. Is anything cut off or in the way?</li>
          <li>Does it get better if you step to the side, or come closer?</li>
        </ol>
        <p>Still like it? Take one photo. If not, you can just walk on.</p>
      </section>

      <section>
        <h2>From the lessons</h2>
        <ul>
          {LESSONS.map(({ path, title, task }) => (
            <li key={path}>
              {task}{" "}
              <a className={styles.quiet} href={path} onClick={followLink}>
                {title}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

/** The thing to try from the last photo you answered. Without a connection, the rest of the page still works. */
function FieldCue() {
  const [cue, setCue] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false; // true once we've left the page, so late replies are dropped
    getFieldCue()
      .then(({ fieldCue }) => {
        if (ignore) return;
        setCue(fieldCue);
        if (!fieldCue) setMessage("Answer a photo first, and you'll find something to try here.");
      })
      .catch((reason) => !ignore && setMessage(errorMessage(reason)));
    return () => {
      ignore = true;
    };
  }, []);

  if (cue) return <p className={styles.cue}>{cue}</p>;
  return (
    <p role="status" className={styles.quiet}>
      {message}
    </p>
  );
}
