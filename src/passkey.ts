import {
  startAuthentication,
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
  type PublicKeyCredentialRequestOptionsJSON,
} from "@simplewebauthn/browser";
import type { Account } from "../shared/types.ts";
import { ApiError, errorMessage, post } from "./api.ts";

/*
 * Both work the same way: get a challenge from the server, let the device sign it (this is when
 * it asks for your face, finger or PIN), and send the result back.
 */

export async function createPasskey(): Promise<Account> {
  const optionsJSON = await post<PublicKeyCredentialCreationOptionsJSON>("/api/account/register/options");
  return post("/api/account/register", await startRegistration({ optionsJSON }));
}

export async function signIn(): Promise<Account> {
  const optionsJSON = await post<PublicKeyCredentialRequestOptionsJSON>("/api/account/login/options");
  return post("/api/account/login", await startAuthentication({ optionsJSON }));
}

/** What to tell someone when it fails. Null if they closed the window themselves. */
export function passkeyError(error: unknown): string | null {
  // fetch throws a TypeError when there's no connection.
  if (error instanceof ApiError || error instanceof TypeError) return errorMessage(error);
  if (error instanceof Error && error.name === "NotAllowedError") return null;
  return "That passkey didn't work. Try again.";
}
