import {
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import type { Account } from "../shared/types.ts";
import { ApiError, errorMessage, post } from "./api.ts";

/*
 * They all work the same way: get a challenge from the server, let the device sign it (this is when
 * it asks for your face, finger or PIN), and send the result back.
 */

export async function createPasskey(): Promise<Account> {
  const optionsJSON = await post<PublicKeyCredentialCreationOptionsJSON>("/api/account/register/options");
  return post("/api/account/register", await startRegistration({ optionsJSON }));
}

/** Lets you use any passkey, also one on your phone or on a security key. */
export async function signIn(): Promise<Account> {
  const optionsJSON = await post<PublicKeyCredentialRequestOptionsJSON>("/api/account/login/options");
  return post("/api/account/login", await startAuthentication({ optionsJSON }));
}

/**
 * Only uses a passkey that's already on this device. If there is none, it fails right away and the
 * browser shows nothing, instead of asking for a security key or a phone.
 */
export async function quickSignIn(): Promise<Account> {
  const optionsJSON = await post<PublicKeyCredentialRequestOptionsJSON>("/api/account/login/options");
  const passkey = await startAuthentication({
    optionsJSON,
    // Too new for SimpleWebAuthn. The browser doesn't allow a signal (a way to cancel) with it.
    overrideGetOptions: ({ publicKey }) => ({ publicKey, uiMode: "immediate" }) as CredentialRequestOptions,
  });
  return post("/api/account/login", passkey);
}

/** Browsers that don't know "immediate" ignore it and ask for a security key anyway, so check first. */
export async function canQuickSignIn(): Promise<boolean> {
  // Older browsers don't have getClientCapabilities at all.
  const capabilities = await window.PublicKeyCredential?.getClientCapabilities?.().catch(() => null);
  return (capabilities as Record<string, boolean> | null | undefined)?.immediateGet === true;
}

/** What to tell someone when it fails. Null if they closed the window themselves. */
export function passkeyError(error: unknown): string | null {
  // fetch throws a TypeError when there's no connection.
  if (error instanceof ApiError || error instanceof TypeError) return errorMessage(error);
  if (error instanceof Error && error.name === "NotAllowedError") return null;
  return "That passkey didn't work. Try again.";
}
