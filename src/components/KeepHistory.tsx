import { browserSupportsWebAuthn } from "@simplewebauthn/browser";
import { useEffect, useState } from "react";
import type { Account } from "../../shared/types.ts";
import { deleteHistory, getAccount, signOut } from "../api.ts";
import { createPasskey, passkeyError, signIn } from "../passkey.ts";
import styles from "./KeepHistory.module.css";
import { TextButton } from "./TextButton.tsx";

/** One line to keep your history on all your devices. Nobody has to: the site works without it. */
export function KeepHistory({ onChange }: { onChange: () => void }) {
  const [account, setAccount] = useState<Account | null>(null);
  const [step, setStep] = useState<"start" | "confirm" | "deleted">("start");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If this fails, the line just isn't there. The photos matter more.
  useEffect(() => {
    getAccount().then(setAccount, () => {});
  }, []);

  async function run(action: () => Promise<Account>, nextStep: "start" | "deleted" = "start") {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      setAccount(await action());
      setStep(nextStep);
      onChange();
    } catch (reason) {
      setError(passkeyError(reason));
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
            See your history on all your devices:{" "}
            <TextButton onClick={() => run(createPasskey)}>create a passkey</TextButton> or{" "}
            <TextButton onClick={() => run(signIn)}>sign in with yours</TextButton>.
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
