import { useLayoutEffect, useState } from "react";
import styles from "./ColorSwitch.module.css";

const STORAGE_KEY = "color";

/**
 * Three lights in the corner that switch every photo between black and white and color.
 * It sets data-color on the page, and the CSS does the rest. The logo and the tab icon follow
 * along. Your browser remembers it.
 */
export function ColorSwitch() {
  const [inColor, setInColor] = useState(readChoice);

  // Before the browser paints, so a photo never flashes in the wrong version.
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-color", inColor);
    // CSS can't reach the icon in the browser tab, so that one is swapped here.
    const tabIcon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (tabIcon) tabIcon.href = inColor ? "/icon-color.svg" : "/icon-gray.svg";
  }, [inColor]);

  function handleClick() {
    setInColor(!inColor);
    saveChoice(!inColor);
  }

  return (
    <button
      className={styles.switch}
      onClick={handleClick}
      role="switch"
      aria-checked={inColor}
      aria-label="Photos in color"
      title={inColor ? "Show photos in black and white" : "Show photos in color"}
    >
      <svg className={styles.lights} viewBox="0 0 24 24" aria-hidden="true">
        <circle className={styles.red} cx="12" cy="12" r="5" />
        <circle className={styles.green} cx="12" cy="12" r="5" />
        <circle className={styles.blue} cx="12" cy="12" r="5" />
      </svg>
    </button>
  );
}

// Some browsers block storage. Then the switch still works, but only until you reload.
function readChoice(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

function saveChoice(inColor: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, inColor ? "on" : "off");
  } catch {
    // Nothing to do, see above.
  }
}
