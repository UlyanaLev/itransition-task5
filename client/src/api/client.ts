export const unauthorizedEvent = "task5:unauthorized";

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  publicEndpoint = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  if (options.body) headers.set("Content-Type", "application/json");

  const response = await fetch(path, { ...options, headers, credentials: "include" });
  // important: Every protected 401 invalidates the UI session, including after self-actions.
  if (response.status === 401 && !publicEndpoint && !options.signal?.aborted) {
    window.dispatchEvent(new Event(unauthorizedEvent));
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    if (response.ok) throw new Error("The server returned an invalid response.");
    throw new ApiError(response.status, `Request failed (${response.status}).`);
  }
  if (!response.ok) {
    const message = typeof body === "object" && body !== null && "message" in body &&
      typeof body.message === "string" ? body.message : `Request failed (${response.status}).`;
    throw new ApiError(response.status, message);
  }
  return body as T;
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Unable to complete the request. Please try again.";
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
