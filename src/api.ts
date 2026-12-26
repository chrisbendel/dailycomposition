import type { Answer, DailyResponse, PastDaysResponse, PracticeResponse, Reveal } from "../shared/types.ts";

/** An error the server explained, so its message is safe to show. */
export class ApiError extends Error {}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init);
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new ApiError(body?.error ?? "Something went wrong");
  }
  return response.json() as Promise<T>;
}

/** Without a date: today's photo. */
export const getDay = (date?: string) => request<DailyResponse>(date ? `/api/days/${date}` : "/api/daily");

export const getPastDays = () => request<PastDaysResponse>("/api/days");

export const getPractice = () => request<PracticeResponse>("/api/practice");

export const sendAnswer = (answer: Answer) =>
  request<Reveal>("/api/responses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(answer),
  });

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Couldn't reach the server. Check your connection.";
}
