import type { Account, Answer, DailyResponse, FieldCueResponse, PastDaysResponse, Reveal } from "../shared/types.ts";

/** An error the server explained, so its message is safe to show. */
export class ApiError extends Error {}

/** For a reply without content, `T` is void. */
export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(body?.error ?? "Something went wrong");
  }
  return (response.status === 204 ? undefined : response.json()) as Promise<T>;
}

/** Without a date: today's photo. */
export const getDay = (date?: string) => request<DailyResponse>(date ? `/api/days/${date}` : "/api/daily");

export const getPastDays = () => request<PastDaysResponse>("/api/days");

export const getFieldCue = () => request<FieldCueResponse>("/api/field-cue");

/** Sends something to the server as JSON. */
export const post = <T>(path: string, body: unknown = {}) =>
  request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const sendAnswer = (answer: Answer) => post<Reveal>("/api/responses", answer);

export const sendFlag = (photoId: string) => post<void>("/api/flags", { photoId });

export const getAccount = () => request<Account>("/api/account");

export const signOut = () => post<Account>("/api/account/logout");

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Couldn't reach the server. Check your connection.";
}
