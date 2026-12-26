import type { ReactNode } from "react";
import { followLink } from "../router.ts";
import styles from "./ContactSheet.module.css";

type Item = { href: string; file: string; width: number; height: number; label: ReactNode };

/** Small photos in rows, like a photographer's contact sheet. The label names each link. */
export function ContactSheet({ items }: { items: Item[] }) {
  return (
    <ul className={styles.sheet}>
      {items.map((item) => (
        <li key={item.href}>
          <a className={styles.item} href={item.href} onClick={followLink}>
            <img
              className={styles.image}
              src={`/photos/${item.file}-800.webp`}
              width={item.width}
              height={item.height}
              alt=""
              loading="lazy"
            />
            <span>{item.label}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
