const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:5000/api";

const TOKEN_KEY = "afteruni.token";
const USER_KEY = "afteruni.user";

/** Fired when the API rejects the stored token (401) so AuthProvider can drop the session. */
export const AUTH_SESSION_EXPIRED_EVENT = "auth:session-expired";

export type Role = "student" | "employer" | "admin";

export interface AuthUser {
  id: string;
  name: string;
  universityEmail: string;
  personalEmail: string;
  role: Role;
  universityEmailVerified: boolean;
  personalEmailVerified: boolean;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export class ApiError extends Error {
  status: number;
  payload: Record<string, unknown> | null;

  constructor(
    message: string,
    status: number,
    payload: Record<string, unknown> | null = null,
    cause?: unknown
  ) {
    super(message, cause === undefined ? undefined : { cause });
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

const ROLES: Role[] = ["student", "employer", "admin"];

function isRole(value: unknown): value is Role {
  return typeof value === "string" && ROLES.includes(value as Role);
}

function readToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getStoredSession(): AuthSession | null {
  try {
    const token = sessionStorage.getItem(TOKEN_KEY);
    const storedUser = sessionStorage.getItem(USER_KEY);

    if (!token || !storedUser) return null;

    const user = JSON.parse(storedUser) as Partial<AuthUser>;

    if (!user || typeof user.id !== "string" || !isRole(user.role)) {
      return null;
    }

    return { token, user: user as AuthUser };
  } catch {
    return null;
  }
}

export function storeSession(session: AuthSession): void {
  sessionStorage.setItem(TOKEN_KEY, session.token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(session.user));
}

export function clearSession(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

function handleSessionExpired(): void {
  clearSession();
  window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT));
}

function readMessage(data: unknown): string | undefined {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) return message;
  }
  return undefined;
}

function toPayload(data: unknown): Record<string, unknown> | null {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : null;
}

function statusMessage(status: number): string {
  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 403) return "You do not have permission to do that.";
  if (status === 404) return "We could not find what you were looking for.";
  if (status === 429) return "Too many requests. Please try again in a moment.";
  if (status >= 500) return "Something went wrong on our side. Please try again.";
  return "Request failed. Please try again.";
}

export interface ApiFetchOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  /** Attach the stored token (defaults to true). */
  auth?: boolean;
}

/**
 * Fetch wrapper: adds the Authorization header, parses JSON, converts
 * non-2xx responses into ApiError, and clears the session on 401.
 */
export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const token = auth ? readToken() : null;

  const headers: Record<string, string> = { Accept: "application/json" };
  let requestBody: string | undefined;

  if (body !== undefined) {
    requestBody = JSON.stringify(body);
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: requestBody,
    });
  } catch (error) {
    throw new ApiError(
      "Unable to connect to the server. Please check your connection and try again.",
      0,
      null,
      error
    );
  }

  const raw = await response.text().catch(() => "");

  let data: unknown = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && token) {
      handleSessionExpired();
    }

    throw new ApiError(
      readMessage(data) ?? statusMessage(response.status),
      response.status,
      toPayload(data)
    );
  }

  return data as T;
}
