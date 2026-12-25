import type { components } from "./api-types";

export type Health = components["schemas"]["HealthResponse"];
export type Setup = components["schemas"]["SetupResponse"];
type ErrorResponse = components["schemas"]["ErrorResponse"];

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const TIMEOUT_MS = 8000;

/** An error whose message is safe to show to the student. */
export class ApiError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

async function get<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError("offline", "KothaBolo could not reach the backend.");
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ErrorResponse | null;
    throw new ApiError(
      body?.error?.code ?? "request_failed",
      body?.error?.message ?? "The backend could not answer. Please try again.",
    );
  }
  return (await response.json()) as T;
}

export const getHealth = () => get<Health>("/health");
export const getSetup = () => get<Setup>("/setup");
