import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { useEffect, useRef, useState } from "react";
import type { Account } from "../../shared/types.ts";
import { getAccount, signOut } from "../api.ts";
import { createPasskey, passkeyError, signIn } from "../passkey.ts";
import { Button } from "./Button.tsx";
import styles from "./SignIn.module.css";
import { TextButton } from "./TextButton.tsx";

// Another account has other answers, so every page has to load again.
const reload = () => window.location.reload();

/**
 * "Sign in" or "Sign out" in the header. Nobody has to: the site works without it.
 *
 * It always tries your passkey first. If none was used, we ask before we make one. Browsers don't
 * tell a site if you have no passkey or just closed the window, and a second passkey by accident
 * means a second, empty history.
 */
export function SignIn({ className }: { className: string }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);

  // If this fails, the link just isn't there. The photos matter more.
  useEffect(() => {
    getAccount().then(setAccount, () => {});
  }, []);

  async function run(action: () => Promise<Account>) {
    if (busy.current) return;
    busy.current = true;
    setError(null);
    try {
      await action();
      reload();
    } catch (reason) {
      setError(passkeyError(reason));
      if (!dialog.current?.open) dialog.current?.showModal();
    } finally {
      busy.current = false;
    }
  }

  if (!browserSupportsWebAuthn() && !account?.signedIn) return null;

  // Until we know which one it is, it's invisible but takes up space, so the links next to it don't move.
  if (!account) return <span className={`${className} ${styles.unknown}`}>Sign in</span>;

  if (account.signedIn) {
    return (
      <button className={className} onClick={() => signOut().then(reload, () => {})}>
        Sign out
      </button>
    );
  }

  return (
    <>
      <button className={className} onClick={() => run(signIn)}>
        Sign in
      </button>
      {/* A click on the dialog itself, not on something in it, is a click next to it. */}
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label="Create a passkey"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className={styles.content}>
          <p>First time? Create a passkey to see your history on all your devices. It opens with your face, finger or PIN.</p>
          <Button onClick={() => run(createPasskey)}>Create a passkey</Button>
          <p className={styles.quiet}>
            <TextButton onClick={() => run(signIn)}>I already have one</TextButton>
          </p>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
        </div>
      </dialog>
    </>
  );
}
