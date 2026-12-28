import type { CSSProperties, ReactNode } from "react";
import { followLink } from "../router.ts";
import styles from "./ContactSheet.module.css";

type Item = { href: string; file: string; width: number; height: number; label: ReactNode; highlight?: boolean };

/** Photos in rows of equal height, each in its own shape, like a gallery wall. The label names each link, and is brighter with `highlight`. */
export function ContactSheet({ items }: { items: Item[] }) {
  return (
    <ul className={styles.sheet}>
      {items.map((item) => (
        <li key={item.href} className={styles.cell} style={{ "--ratio": item.width / item.height } as CSSProperties}>
          <a className={styles.item} href={item.href} onClick={followLink}>
            <img
              className={styles.image}
              src={`/photos/${item.file}-800.webp`}
              width={item.width}
              height={item.height}
              alt=""
              loading="lazy"
            />
            <span className={item.highlight ? styles.highlight : undefined}>{item.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
