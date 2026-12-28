import { useState } from "react";
import { sendFlag } from "../api.ts";
import { TextButton } from "./TextButton.tsx";

/** A quiet way to say that a photo doesn't show its idea well. Someone looks at it later. */
export function FlagLink({ photoId }: { photoId: string }) {
  const [step, setStep] = useState<"ask" | "thanks" | "failed">("ask");

  async function flag() {
    try {
      await sendFlag(photoId);
      setStep("thanks");
    } catch {
      setStep("failed");
    }
  }

  return (
    <p role="status">
      {step === "thanks" ? (
        "Thanks, we'll take another look."
      ) : (
        <TextButton onClick={flag}>
          {step === "ask" ? "Not a good example?" : "That didn't work. Try again?"}
        </TextButton>
      )}
    </p>
  );
}
