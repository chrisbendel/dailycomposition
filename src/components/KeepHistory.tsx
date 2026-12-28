import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { useEffect, useState } from "react";
import type { Account } from "../../shared/types.ts";
import { deleteHistory, getAccount, signOut } from "../api.ts";
import { createPasskey, passkeyError, signIn } from "../passkey.ts";
import styles from "./KeepHistory.module.css";
import { TextButton } from "./TextButton.tsx";

/**
 * "Sign in" always tries your passkey first. If none was used, we offer to make one. We can't do that
 * by ourselves: browsers don't tell a site if you have no passkey or just closed the window, and
 * a second passkey by accident means a second, empty history.
 */
type Step = "start" | "noPasskey" | "confirm" | "deleted";

/** One line to keep your history on all your devices. Nobody has to: the site works without it. */
export function KeepHistory({ onChange }: { onChange: () => void }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [step, setStep] = useState<Step>("start");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If this fails, the line just isn't there. The photos matter more.
  useEffect(() => {
    getAccount().then(setAccount, () => {});
  }, []);

  async function run(action: () => Promise<Account>, nextStep: Step = "start") {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      setAccount(await action());
      setStep(nextStep);
      onChange();
    } catch (reason) {
      setError(passkeyError(reason));
      if (action === signIn) setStep("noPasskey");
    } finally {
      setBusy(false);
    }
  }

  if (!account || (!account.signedIn && !browserSupportsWebAuthn())) return null;

  return (
    <div className={styles.line}>
      <p role="status">
        {step === "deleted" && "Your history is deleted. You can remove the passkey from your device too."}

        {step === "start" && !account.signedIn && (
          <>
            <TextButton onClick={() => run(signIn)}>Sign in</TextButton> to see your history on all your devices.
          </>
        )}

        {step === "noPasskey" && (
          <>
            First time? <TextButton onClick={() => run(createPasskey)}>Create a passkey</TextButton> to sign in with
            your face, finger or PIN. Otherwise, <TextButton onClick={() => run(signIn)}>try again</TextButton>.
          </>
        )}

        {step === "start" && account.signedIn && (
          <>
            You're signed in. <TextButton onClick={() => run(signOut)}>Sign out</TextButton> or{" "}
            <TextButton onClick={() => setStep("confirm")}>delete your history</TextButton>.
          </>
        )}

        {step === "confirm" && (
          <>
            This deletes all your answers and your sign-in, for good.{" "}
            <TextButton onClick={() => run(deleteHistory, "deleted")}>Delete</TextButton> or{" "}
            <TextButton onClick={() => setStep("start")}>keep them</TextButton>.
          </>
        )}
      </p>
      <p role="alert" className={styles.error}>
        {error}
      </p>
    </div>
  );
}
